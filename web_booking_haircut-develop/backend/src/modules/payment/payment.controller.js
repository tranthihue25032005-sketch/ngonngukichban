import crypto from "crypto";
import qs from "qs";
import moment from "moment";
import { Booking, Payment, Employee, User } from "../../../models/index.js";
import { findBookingDetailById } from "../booking/booking.repository.js";
import { sendDepositReceiptEmail, sendServiceCompletedEmailWithPDF } from "../mail/mail.service.js";

function sortObject(obj) {
    let sorted = {};
    let str = [];
    let key;
    for (key in obj){
        if (Object.prototype.hasOwnProperty.call(obj, key)) {
        str.push(encodeURIComponent(key));
        }
    }
    str.sort();
    for (key = 0; key < str.length; key++) {
        sorted[str[key]] = encodeURIComponent(obj[str[key]]).replace(/%20/g, "+");
    }
    return sorted;
}

async function sendZaloPayEmail(bookingId, isNewlyPaid, isNewlyDeposited) {
    console.log(`[ZaloPay] sendZaloPayEmail called for bookingId ${bookingId}, isNewlyPaid: ${isNewlyPaid}, isNewlyDeposited: ${isNewlyDeposited}`);
    if (!isNewlyPaid && !isNewlyDeposited) return;
    try {
        const detail = await findBookingDetailById(bookingId, null);
        if (detail && detail.customer && detail.customer.email) {
            const servicesStr = detail.bookingServices ? detail.bookingServices.map(bs => bs.service?.name).join(", ") : "";
            
            if (isNewlyPaid) {
                const servicesList = detail.bookingServices ? detail.bookingServices.filter(bs => bs.status !== 'CANCELLED').map(bs => ({
                  name: bs.service?.name || "Dịch vụ",
                  qty: 1,
                  price: bs.servicePrice
                })) : [];

                const summaryRows = [
                  { label: 'Tổng tiền dịch vụ', value: detail.invoice?.subtotal || 0 }
                ];
                if (detail.invoice?.discountAmount > 0) {
                  summaryRows.push({ label: 'Giảm giá Voucher', value: detail.invoice.discountAmount, isNegative: true });
                }
                const depositAmount = Number(detail.depositAmount) || 0;
                if (depositAmount > 0) {
                  summaryRows.push({ label: 'Tiền cọc', value: depositAmount, isNegative: true });
                }
                
                const finalAmountToPay = Math.max((detail.invoice?.totalAmount || detail.totalAmount) - depositAmount, 0);

                let receptionistName = 'System Admin';
                if (detail.invoice && detail.invoice.receptionistId) {
                    try {
                        const emp = await Employee.findByPk(detail.invoice.receptionistId, {
                            include: [{ model: User, as: "user", attributes: ["fullName"] }]
                        });
                        if (emp && emp.user) {
                            receptionistName = emp.user.fullName;
                        }
                    } catch (e) {
                        console.error('Error fetching receptionist for invoice:', e);
                    }
                }

                sendServiceCompletedEmailWithPDF(detail.customer.email, {
                  invoiceCode: detail.invoice ? detail.invoice.invoiceCode : `#${detail.id}`,
                  bookingCode: detail.bookingCode,
                  customerName: detail.customerName || detail.customer.fullName,
                  customerPhone: detail.customerPhone || detail.customer.phone || '',
                  paymentMethod: 'Chuyển khoản (ZaloPay)',
                  receptionistName,
                  barberName: detail.barber?.employee?.user?.fullName || "Thợ cắt tóc",
                  servicesList,
                  summaryRows,
                  totalAmount: finalAmountToPay
                });
            } else if (isNewlyDeposited) {
                sendDepositReceiptEmail(detail.customer.email, {
                    bookingId: detail.id,
                    booking_code: detail.bookingCode,
                    customerName: detail.customerName || detail.customer.fullName,
                    time: detail.startTime?.slice(0, 5),
                    date: detail.bookingDate,
                    barberName: detail.barber?.employee?.user?.fullName || detail.barberName,
                    services: servicesStr,
                    totalAmount: detail.totalAmount,
                    depositAmount: detail.depositAmount
                });
            }
        }
    } catch (mailErr) {
        console.error('Lỗi khi gửi email ZaloPay:', mailErr);
    }
}

export const createPaymentUrl = async (req, res) => {
    console.log("=> createPaymentUrl called with body:", req.body);
    try {
        process.env.TZ = 'Asia/Ho_Chi_Minh';
        let date = new Date();
        let createDate = moment(date).format('YYYYMMDDHHmmss');
        
        let ipAddr = req.headers['x-forwarded-for'] ||
            req.connection?.remoteAddress ||
            req.socket?.remoteAddress ||
            req.connection?.socket?.remoteAddress || '127.0.0.1';

        let tmnCode = process.env.VNP_TMN_CODE;
        let secretKey = process.env.VNP_HASH_SECRET;
        let vnpUrl = process.env.VNP_URL;
        let returnUrl = req.body.returnUrl || process.env.VNP_RETURN_URL;

        let bookingCode = req.body.bookingCode || moment(date).format('DDHHmmss');
        let amount = req.body.amount;
        let bankCode = req.body.bankCode || '';
        let locale = req.body.language || 'vn';

        let vnp_Params = {};
        vnp_Params['vnp_Version'] = '2.1.0';
        vnp_Params['vnp_Command'] = 'pay';
        vnp_Params['vnp_TmnCode'] = tmnCode;
        vnp_Params['vnp_Locale'] = locale;
        vnp_Params['vnp_CurrCode'] = 'VND';
        vnp_Params['vnp_TxnRef'] = bookingCode;
        vnp_Params['vnp_OrderInfo'] = 'Thanh toan don hang ' + bookingCode;
        vnp_Params['vnp_OrderType'] = 'other';
        vnp_Params['vnp_Amount'] = amount * 100;
        vnp_Params['vnp_ReturnUrl'] = returnUrl;
        vnp_Params['vnp_IpAddr'] = ipAddr;
        vnp_Params['vnp_CreateDate'] = createDate;
        
        if (bankCode !== null && bankCode !== '') {
            vnp_Params['vnp_BankCode'] = bankCode;
        }

        vnp_Params = sortObject(vnp_Params);

        let signData = qs.stringify(vnp_Params, { encode: false });
        let hmac = crypto.createHmac("sha512", secretKey);
        let signed = hmac.update(Buffer.from(signData, 'utf-8')).digest("hex"); 

        vnp_Params['vnp_SecureHash'] = signed;
        vnpUrl += '?' + qs.stringify(vnp_Params, { encode: false });

        res.status(200).json({ code: '00', data: vnpUrl });
    } catch (error) {
        console.error(error);
        res.status(500).json({ code: '99', message: 'Lỗi tạo URL thanh toán' });
    }
};

export const createZaloPayOrder = async (req, res) => {
    console.log("[ZaloPay] => createZaloPayOrder called with body:", req.body);
    try {
        const config = {
            app_id: process.env.ZALOPAY_APP_ID || "2554",
            key1: process.env.ZALOPAY_KEY1 || "sdngKKJmqEMzvh5QQcdD2A9XBSKUNaYn",
            key2: process.env.ZALOPAY_KEY2 || "trMrHtvjo6myautxDUiAcYsVtaeQ8nhf",
            endpoint: process.env.ZALOPAY_ENDPOINT || "https://sb-openapi.zalopay.vn/v2/create"
        };

        const bookingCode = req.body.bookingCode || moment().format('DDHHmmss');
        const amount = req.body.amount;
        let returnUrl = req.body.returnUrl || `${process.env.FRONTEND_URL}/payment-result`;
        if (!returnUrl.includes('booking_code=')) {
            returnUrl += (returnUrl.includes('?') ? '&' : '?') + `booking_code=${bookingCode}`;
        }

        const embed_data = {
            redirecturl: returnUrl
        };
        const items = [];
        const transID = Math.floor(Math.random() * 1000000);
        
        const order = {
            app_id: config.app_id,
            app_trans_id: `${moment().format('YYMMDD')}_${transID}`,
            app_user: "vintage_fade_barber",
            app_time: req.body.appTime ? Number(req.body.appTime) : Date.now(),
            item: JSON.stringify(items),
            embed_data: JSON.stringify(embed_data),
            amount: Math.round(Number(amount)),
            description: `Thanh toan don hang #${bookingCode}`
        };

        const data = config.app_id + "|" + order.app_trans_id + "|" + order.app_user + "|" + order.amount + "|" + order.app_time + "|" + order.embed_data + "|" + order.item;
        order.mac = crypto.createHmac("sha256", config.key1).update(data).digest("hex");

        const response = await fetch(config.endpoint, {
            method: "POST",
            headers: {
                "Content-Type": "application/x-www-form-urlencoded"
            },
            body: new URLSearchParams(order).toString()
        });

        const result = await response.json();
        
        if (result.return_code === 1) {
            res.status(200).json({ code: '00', data: result.order_url, app_trans_id: order.app_trans_id });
        } else {
            res.status(400).json({ code: '99', message: result.return_message });
        }
    } catch (error) {
        console.error("ZaloPay Error:", error);
        res.status(500).json({ code: '99', message: 'Lỗi tạo URL thanh toán ZaloPay' });
    }
};

// Cộng tiền nạp ví từ ZaloPay đúng 1 lần cho mỗi giao dịch (callback và check-status đều gọi vào đây)
async function creditZaloPayTopUp(userId, amount, appTransId) {
    const { Wallet, WalletTransaction, Notification } = await import('../../../models/index.js');
    const wallet = await Wallet.findOne({ where: { customerId: userId } });
    if (!wallet) return false;

    const description = `Nạp tiền vào ví qua ZaloPay (${appTransId})`;
    const [tx, created] = await WalletTransaction.findOrCreate({
        where: { walletId: wallet.id, description },
        defaults: {
            walletId: wallet.id,
            amount: amount,
            type: 'TOPUP',
            status: 'COMPLETED',
            description
        }
    });
    if (!created) return false; // giao dịch này đã được cộng tiền trước đó

    await wallet.update({ balance: parseFloat(wallet.balance) + parseFloat(amount) });

    if (Notification) {
        await Notification.create({
            userId: userId,
            title: "Nạp tiền thành công",
            content: `Bạn đã nạp thành công ${parseFloat(amount).toLocaleString('vi-VN')}đ vào Ví qua ZaloPay.`,
            notificationType: "SYSTEM",
            referenceId: tx.id
        });
    }
    return true;
}

export const zalopayCallback = async (req, res) => {
    console.log("[ZaloPay] => zalopayCallback called");
    let result = {};
    try {
        const config = {
            key2: process.env.ZALOPAY_KEY2 || "trMrHtvjo6myautxDUiAcYsVtaeQ8nhf"
        };
        let dataStr = req.body.data;
        let reqMac = req.body.mac;
        let mac = crypto.createHmac("sha256", config.key2).update(dataStr).digest("hex");

        if (reqMac !== mac) {
            result.return_code = -1;
            result.return_message = "mac not equal";
        } else {
            let dataJson = JSON.parse(dataStr, config.key2);
            let app_trans_id = dataJson["app_trans_id"];
            const description = dataJson["description"];
            const match = description.match(/#(\w+)/);
            if (match && match[1]) {
                const bookingCode = match[1];
                const amount = dataJson["amount"];

                if (bookingCode.startsWith('TU_')) {
                    // Xử lý nạp tiền vào ví
                    const parts = bookingCode.split('_');
                    if (parts.length >= 2) {
                        const userId = parseInt(parts[1], 10);
                        const { Wallet, WalletTransaction, Notification } = await import('../../../models/index.js');
                        await creditZaloPayTopUp(userId, amount, app_trans_id);
                    }
                } else if (Booking) {
                    const baseBookingCode = bookingCode.split('_PAY_')[0];
                    const isFinalPayment = bookingCode.includes('_PAY_');
                    
                    const booking = await Booking.findOne({ where: { bookingCode: baseBookingCode } });
                    const zpCode = dataJson["zp_trans_id"]?.toString() || app_trans_id;
                    const alreadyRecorded = booking && Payment ? await Payment.findOne({ where: { bookingId: booking.id, transactionCode: zpCode } }) : null;
                    if (booking && !alreadyRecorded) {
                        let isNewlyPaid = false;
                        let isNewlyDeposited = false;

                        if (Payment) {
                            await Payment.create({
                                bookingId: booking.id,
                                paymentMethod: "ZALOPAY",
                                amount: amount,
                                transactionCode: dataJson["zp_trans_id"]?.toString() || app_trans_id,
                                paymentStatus: "SUCCESS",
                                paidAt: new Date()
                            });
                        }

                        if (isFinalPayment && booking.paymentStatus !== 'PAID') {
                            const allPayments = await Payment.findAll({ where: { bookingId: booking.id, paymentStatus: "SUCCESS" } });
                            const totalPaid = allPayments.reduce((sum, p) => sum + Number(p.amount), 0);
                            const totalAmount = Number(booking.totalAmount) || 0;
                            
                            if (totalPaid >= totalAmount || totalAmount === 0) {
                                await booking.update({ paymentStatus: 'PAID' });
                                isNewlyPaid = true;
                            } else {
                                await booking.update({ paymentStatus: 'PARTIAL' });
                            }
                        } else if (!isFinalPayment && booking.paymentStatus !== 'DEPOSITED') {
                            await booking.update({ paymentStatus: 'DEPOSITED', status: 'CONFIRMED' });
                            isNewlyDeposited = true;
                        }

                        // Send emails
                        await sendZaloPayEmail(booking.id, isNewlyPaid, isNewlyDeposited);
                    }
                }
            }
            result.return_code = 1;
            result.return_message = "success";
        }
    } catch (ex) {
        result.return_code = 0;
        result.return_message = ex.message;
    }
    res.json(result);
};

export const zalopayCheckStatus = async (req, res) => {
    console.log("[ZaloPay] => zalopayCheckStatus called with body:", req.body);
    try {
        const app_trans_id = req.body.app_trans_id;
        const bookingCode = req.body.bookingCode;
        const config = {
            app_id: process.env.ZALOPAY_APP_ID || "2554",
            key1: process.env.ZALOPAY_KEY1 || "sdngKKJmqEMzvh5QQcdD2A9XBSKUNaYn",
            key2: process.env.ZALOPAY_KEY2 || "trMrHtvjo6myautxDUiAcYsVtaeQ8nhf",
            endpoint: "https://sb-openapi.zalopay.vn/v2/query"
        };
        const postData = {
            app_id: config.app_id,
            app_trans_id: app_trans_id
        };
        const data = postData.app_id + "|" + postData.app_trans_id + "|" + config.key1;
        postData.mac = crypto.createHmac('sha256', config.key1).update(data).digest('hex');

        const response = await fetch(config.endpoint, {
            method: "POST",
            headers: {
                "Content-Type": "application/x-www-form-urlencoded"
            },
            body: new URLSearchParams(postData).toString()
        });

        const result = await response.json();
        
        if (result.return_code === 1 && bookingCode) {
            // Thanh toán thành công, update DB
            const amount = result.amount;
            if (bookingCode.startsWith('TU_')) {
                // Xử lý nạp tiền vào ví
                const parts = bookingCode.split('_');
                if (parts.length >= 2) {
                    const userId = parseInt(parts[1], 10);
                    const { Wallet, WalletTransaction, Notification } = await import('../../../models/index.js');
                    await creditZaloPayTopUp(userId, amount, app_trans_id);
                }
            } else {
                const baseBookingCode = bookingCode.split('_PAY_')[0];
                const isFinalPayment = bookingCode.includes('_PAY_');
                
                const booking = await Booking.findOne({ where: { bookingCode: baseBookingCode } });
                const zpCode = result.zp_trans_id?.toString() || app_trans_id;
                const alreadyRecorded = booking && Payment ? await Payment.findOne({ where: { bookingId: booking.id, transactionCode: zpCode } }) : null;
                if (booking && booking.paymentStatus !== 'PAID' && !alreadyRecorded) {
                    let isNewlyPaid = false;
                    let isNewlyDeposited = false;
                    
                    if (Payment) {
                        // Always create a new payment record for this ZaloPay transaction
                        await Payment.create({
                            bookingId: booking.id,
                            paymentMethod: "ZALOPAY",
                            amount: amount,
                            transactionCode: result.zp_trans_id?.toString() || app_trans_id,
                            paymentStatus: "SUCCESS",
                            paidAt: new Date()
                        });
                    }

                    if (isFinalPayment) {
                        // Calculate total paid to determine correct status
                        const allPayments = await Payment.findAll({ where: { bookingId: booking.id, paymentStatus: "SUCCESS" } });
                        const totalPaid = allPayments.reduce((sum, p) => sum + Number(p.amount), 0);
                        const totalAmount = Number(booking.totalAmount) || 0;
                        
                        if (totalPaid >= totalAmount || totalAmount === 0) {
                            await booking.update({ paymentStatus: 'PAID' });
                            isNewlyPaid = true;
                        } else {
                            await booking.update({ paymentStatus: 'PARTIAL' });
                        }
                    } else if (booking.paymentStatus !== 'DEPOSITED') {
                        await booking.update({ paymentStatus: 'DEPOSITED', status: 'CONFIRMED' });
                        isNewlyDeposited = true;
                    }

                    // Send emails
                    await sendZaloPayEmail(booking.id, isNewlyPaid, isNewlyDeposited);
                }
            }
        }

        res.status(200).json({ code: result.return_code === 1 ? '00' : '99', data: result });
    } catch (error) {
        res.status(500).json({ code: '99', message: 'Lỗi kiểm tra ZaloPay' });
    }
};

export const vnpayReturn = async (req, res) => {
    try {
        let vnp_Params = req.query;

        let secureHash = vnp_Params['vnp_SecureHash'];
        delete vnp_Params['vnp_SecureHash'];
        delete vnp_Params['vnp_SecureHashType'];

        vnp_Params = sortObject(vnp_Params);
        let secretKey = process.env.VNP_HASH_SECRET;

        let signData = qs.stringify(vnp_Params, { encode: false });
        let hmac = crypto.createHmac("sha512", secretKey);
        let signed = hmac.update(Buffer.from(signData, 'utf-8')).digest("hex");     

        let bookingCode = vnp_Params['vnp_TxnRef'];
        let rspCode = vnp_Params['vnp_ResponseCode'];
        let amount = vnp_Params['vnp_Amount'] / 100;

        if (secureHash === signed) {
            if (rspCode === '00') {
                // Update DB: Update booking payment status
                try {
                    if (Booking) {
                        const baseBookingCode = bookingCode.split('_PAY_')[0];
                        const isFinalPayment = bookingCode.includes('_PAY_');
                        
                        const booking = await Booking.findOne({ where: { bookingCode: baseBookingCode } });
                        if (bookingCode.startsWith('TU_')) {
                            // Xử lý nạp tiền vào ví
                            const parts = bookingCode.split('_'); // TU_{userId}_{timestamp}
                            if (parts.length >= 2) {
                                const userId = parseInt(parts[1], 10);
                                const { Wallet, WalletTransaction, Notification } = await import('../../../models/index.js');
                                const wallet = await Wallet.findOne({ where: { customerId: userId } });
                                if (wallet) {
                                    // Tạo giao dịch
                                    const tx = await WalletTransaction.create({
                                        walletId: wallet.id,
                                        amount: amount,
                                        type: 'TOPUP',
                                        status: 'COMPLETED',
                                        description: 'Nạp tiền vào ví qua VNPAY'
                                    });
                                    // Cập nhật số dư
                                    await wallet.update({ balance: parseFloat(wallet.balance) + parseFloat(amount) });

                                    if (Notification) {
                                        await Notification.create({
                                            userId: userId,
                                            title: "Nạp tiền thành công",
                                            content: `Bạn đã nạp thành công ${parseFloat(amount).toLocaleString('vi-VN')}đ vào Ví qua VNPAY.`,
                                            notificationType: "SYSTEM",
                                            referenceId: tx.id
                                        });
                                    }
                                }
                            }
                        } else if (booking) {
                            if (isFinalPayment) {
                                // Thanh toán hóa đơn cuối cùng
                                await booking.update({ paymentStatus: 'PAID' });
                            } else {
                                // Thanh toán cọc
                                await booking.update({ paymentStatus: 'DEPOSITED', status: 'CONFIRMED' });
                            }
                            
                            if (Payment) {
                                const p = await Payment.findOne({ where: { bookingId: booking.id, paymentMethod: "VNPAY" } });
                                if (p) {
                                    await p.update({
                                        amount: amount,
                                        transactionCode: vnp_Params['vnp_TransactionNo'] || bookingCode,
                                        paymentStatus: "SUCCESS",
                                        paidAt: new Date()
                                    });
                                } else {
                                    await Payment.create({
                                        bookingId: booking.id,
                                        paymentMethod: "VNPAY",
                                        amount: amount,
                                        transactionCode: vnp_Params['vnp_TransactionNo'] || bookingCode,
                                        paymentStatus: "SUCCESS",
                                        paidAt: new Date()
                                    });
                                }
                            }

                            // Gửi email
                            try {
                                const detail = await findBookingDetailById(booking.id, null);
                                if (detail && detail.customer && detail.customer.email) {
                                    const services = detail.bookingServices ? detail.bookingServices.map(bs => bs.service?.name).join(", ") : "";
                                    
                                    if (isFinalPayment) {
                                        // Gửi hóa đơn thanh toán
                                        const servicesList = detail.bookingServices ? detail.bookingServices.filter(bs => bs.status !== 'CANCELLED').map(bs => ({
                                          name: bs.service?.name || "Dịch vụ",
                                          qty: 1,
                                          price: bs.servicePrice
                                        })) : [];

                                        const summaryRows = [
                                          { label: 'Tổng tiền dịch vụ', value: detail.invoice?.subtotal || 0 }
                                        ];
                                        if (detail.invoice?.discountAmount > 0) {
                                          summaryRows.push({ label: 'Giảm giá Voucher', value: detail.invoice.discountAmount, isNegative: true });
                                        }
                                        const depositAmount = Number(detail.depositAmount) || 0;
                                        if (depositAmount > 0) {
                                          summaryRows.push({ label: 'Tiền cọc', value: depositAmount, isNegative: true });
                                        }
                                        
                                        const finalAmountToPay = Math.max((detail.invoice?.totalAmount || detail.totalAmount) - depositAmount, 0);

                                        let receptionistName = 'System Admin';
                                        if (detail.invoice && detail.invoice.receptionistId) {
                                            try {
                                                const emp = await Employee.findByPk(detail.invoice.receptionistId, {
                                                    include: [{ model: User, as: "user", attributes: ["fullName"] }]
                                                });
                                                if (emp && emp.user) {
                                                    receptionistName = emp.user.fullName;
                                                }
                                            } catch (e) {
                                                console.error('Error fetching receptionist for invoice:', e);
                                            }
                                        }

                                        sendServiceCompletedEmailWithPDF(detail.customer.email, {
                                          invoiceCode: detail.invoice ? detail.invoice.invoiceCode : `#${detail.id}`,
                                          bookingCode: detail.bookingCode,
                                          customerName: detail.customerName || detail.customer.fullName,
                                          customerPhone: detail.customerPhone || detail.customer.phone || '',
                                          paymentMethod: 'Chuyển khoản',
                                          receptionistName,
                                          barberName: detail.barber?.employee?.user?.fullName || "Thợ cắt tóc",
                                          servicesList,
                                          summaryRows,
                                          totalAmount: finalAmountToPay
                                        });
                                    } else {
                                        // Gửi email xác nhận thanh toán cọc
                                        sendDepositReceiptEmail(detail.customer.email, {
                                            bookingId: detail.id,
                                            booking_code: detail.bookingCode,
                                            customerName: detail.customerName || detail.customer.fullName,
                                            time: detail.startTime?.slice(0, 5),
                                            date: detail.bookingDate,
                                            barberName: detail.barber?.employee?.user?.fullName || detail.barberName,
                                            services: services,
                                            totalAmount: detail.totalAmount,
                                            depositAmount: detail.depositAmount
                                        });
                                    }
                                }
                            } catch (mailErr) {
                                console.error('Lỗi khi gửi email xác nhận thanh toán VNPay:', mailErr);
                            }
                        }
                    }
                } catch (dbErr) {
                    console.error('Error updating DB on VNPay return:', dbErr);
                }
                res.status(200).json({ code: rspCode, message: 'Success', data: vnp_Params });
            } else {
                res.status(200).json({ code: rspCode, message: 'Failed', data: vnp_Params });
            }
        } else {
            res.status(200).json({ code: '97', message: 'Invalid signature', data: vnp_Params });
        }
    } catch (error) {
        console.error(error);
        res.status(500).json({ code: '99', message: 'Lỗi xử lý kết quả VNPay' });
    }
};
