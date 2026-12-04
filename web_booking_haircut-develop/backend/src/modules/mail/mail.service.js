import nodemailer from 'nodemailer';
import dotenv from 'dotenv';
import { generateInvoicePDFBuffer } from './pdf.service.js';
dotenv.config();

const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
    }
});

const formatCurrency = (amount) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);
};

// Common Layout Generator
const generateBeThemeEmail = ({
    bookingCode,
    customerName,
    message,
    stampText,
    timelineStart,
    timelineEnd,
    paymentMethod,
    servicesList, // Array of { name, qty, price }
    summaryRows,  // Array of { label, value, isNegative, isNotCurrency }
    totalAmount,
    noteText,
    actionButton
}) => {
    const today = new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'numeric', day: 'numeric' });
    
    // Stamp is now handled inside the Body structure below to ensure compatibility without absolute positioning.

    // Timeline
    const timelineHtml = timelineStart && timelineEnd ? `
        <div style="margin: 20px 0; padding-left: 20px; border-left: 2px dashed #ccc; position: relative;">
            <div style="position: absolute; left: -11px; top: 0; background: #000033; color: #fff; width: 20px; height: 20px; border-radius: 50%; text-align: center; line-height: 20px; font-size: 12px;">&#10003;</div>
            <div style="margin-bottom: 20px;">
                <strong>${timelineStart.time}</strong><br/>
                <strong style="color: #000033;">${timelineStart.title}</strong><br/>
                <span style="color: #666; font-size: 14px;">${timelineStart.desc}</span>
            </div>
            
            <div style="position: absolute; left: -11px; bottom: 0; background: #fbbc05; color: #000033; width: 20px; height: 20px; border-radius: 50%; text-align: center; line-height: 20px; font-size: 12px;">&#9679;</div>
            <div>
                <strong>${timelineEnd.time}</strong><br/>
                <strong style="color: #000033;">${timelineEnd.title}</strong><br/>
                <span style="color: #666; font-size: 14px;">${timelineEnd.desc}</span>
            </div>
        </div>
    ` : '';

    // Services
    let servicesListHtml = '';
    if (servicesList && servicesList.length > 0) {
        servicesListHtml = '<table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom: 10px; color: #000033; font-size: 15px;">' + 
            servicesList.map(s => `
            <tr>
                <td style="padding: 5px 0;">${s.name}</td>
                <td style="width: 40px; text-align: center; color: #666; padding: 5px 0;">x${s.qty || 1}</td>
                <td style="width: 100px; text-align: right; padding: 5px 0;">${formatCurrency(s.price)}</td>
            </tr>
        `).join('') + '</table>';
    }

    // Summary
    let summaryHtml = '';
    if (summaryRows && summaryRows.length > 0) {
        summaryHtml = '<table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom: 15px; color: #333; font-size: 14px;">' +
            summaryRows.map(r => `
            <tr>
                <td style="padding: 5px 0;">${r.label}</td>
                <td style="text-align: right; padding: 5px 0;">${r.isNegative ? '-' : ''}${r.isNotCurrency ? r.value : formatCurrency(r.value)}</td>
            </tr>
        `).join('') + '</table>';
    }

    const tableHtml = (servicesList && servicesList.length > 0) ? `
        <div style="background-color: #f9f9f9; padding: 20px; border-radius: 8px; margin-top: 20px;">
            <table width="100%" style="border-bottom: 1px solid #ddd; margin-bottom: 15px; padding-bottom: 10px;">
                <tr>
                    <td style="color: #555; font-size: 13px;">Dịch vụ<br/><strong style="color: #000033; font-size: 15px;">Vintage Fade Barber</strong></td>
                    <td style="text-align: right; color: #555; font-size: 13px;">Hình thức thanh toán<br/><strong style="color: #000033; font-size: 15px;">${paymentMethod || 'Tiền mặt'}</strong></td>
                </tr>
            </table>
            
            ${servicesListHtml}
            
            <div style="border-top: 1px solid #ddd; margin-top: 15px; padding-top: 15px;">
                ${summaryHtml}
                ${noteText ? `<div style="font-size: 12px; color: #ef4444; margin-bottom: 10px; font-style: italic;">${noteText}</div>` : ''}
                <table width="100%" cellpadding="0" cellspacing="0" style="font-weight: bold; font-size: 18px; margin-top: 15px; color: #000033;">
                    <tr>
                        <td>Tổng phí</td>
                        <td style="text-align: right;">${formatCurrency(totalAmount)}</td>
                    </tr>
                </table>
            </div>
        </div>
    ` : '';

    return `
        <div style="background-color: #f3f4f6; padding: 20px 0; width: 100%;">
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #fff; overflow: hidden; color: #333; border-radius: 8px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
                <!-- Header -->
                <table width="100%" style="background-color: #fbbc05; padding: 20px;">
                <tr>
                    <td>
                        <div style="font-size: 32px; font-weight: 900; color: #000033; letter-spacing: -1px; margin-bottom: 5px;">Vintage Fade</div>
                        <div style="color: #000033; font-size: 14px; font-weight: bold;">BARBERSHOP</div>
                    </td>
                    <td style="text-align: right; color: #000033; font-size: 14px;">
                        <div>${today}</div>
                        <div style="margin-top: 8px; font-weight: bold;">Mã đơn hàng: ${bookingCode}</div>
                    </td>
                </tr>
            </table>

            <!-- Ticket Perforation -->
            <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #fff;">
                <tr>
                    <td width="8" style="background-color: #f3f4f6;">
                        <div style="width: 8px; height: 16px; background-color: #f3f4f6; border-radius: 0 16px 16px 0;"></div>
                    </td>
                    <td style="background-color: #fff; vertical-align: middle;">
                        <div style="border-top: 2px dashed #cbd5e1; height: 0; width: 100%;"></div>
                    </td>
                    <td width="8" style="background-color: #f3f4f6;">
                        <div style="width: 8px; height: 16px; background-color: #f3f4f6; border-radius: 16px 0 0 16px;"></div>
                    </td>
                </tr>
            </table>

            <!-- Body -->
            <div style="padding: 20px; padding-bottom: 30px;">
                <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom: 10px;">
                    <tr>
                        <td valign="top">
                            <p style="margin-top: 0; font-size: 15px; line-height: 1.5;">Kính gửi khách hàng <strong>${customerName}</strong>,<br/>${message}</p>
                        </td>
                        ${stampText ? `
                        <td valign="top" style="text-align: right; padding-left: 10px; white-space: nowrap;">
                            <div style="display: inline-block; border: 3px solid #ef4444; color: #ef4444; font-weight: bold; font-size: 14px; padding: 6px 10px; border-radius: 5px; text-transform: uppercase; white-space: nowrap; transform: rotate(-5deg); opacity: 0.85;">
                                ${stampText}
                            </div>
                        </td>
                        ` : ''}
                    </tr>
                </table>
                
                ${timelineHtml}
                ${tableHtml}

                ${actionButton ? `
                <div style="text-align: center; margin-top: 30px;">
                    <a href="${actionButton.url}" style="display: inline-block; padding: 12px 24px; background-color: #000033; color: #fff; text-decoration: none; font-weight: bold; border-radius: 4px; font-size: 16px;">
                        ${actionButton.text}
                    </a>
                </div>
                ` : ''}
            </div>

            <!-- Jagged Edge (Scalloped teeth pointing down into Dark Blue Footer) -->
            <div style="height: 4px; background-image: url(&quot;data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='8' height='4'%3E%3Ccircle cx='4' cy='4' r='4' fill='%23000033'/%3E%3C/svg%3E&quot;); background-repeat: repeat-x; background-color: #fff;"></div>

            <!-- Footer -->
            <table width="100%" style="background-color: #000033; color: #fff; padding: 30px 20px;">
                <tr>
                    <td valign="top">
                        <a href="#" style="color: #fff; text-decoration: none; font-weight: bold; display: block; margin-bottom: 12px; font-size: 14px;">Câu hỏi thường gặp &rarr;</a>
                        <a href="#" style="color: #fff; text-decoration: none; font-weight: bold; display: block; font-size: 14px;">Chăm sóc khách hàng &rarr;</a>
                    </td>
                    <td valign="top" style="text-align: right;">
                        <div style="margin-bottom: 12px;">Đừng bỏ lỡ tin tức mới nhất!</div>
                        <div style="margin-bottom: 15px;">
                            <span style="display: inline-block; width: 32px; height: 32px; background: #fff; border-radius: 50%; color: #000033; text-align: center; line-height: 32px; margin-left: 8px; font-weight: bold; font-size: 16px;">f</span>
                            <span style="display: inline-block; width: 32px; height: 32px; background: #fff; border-radius: 50%; color: #000033; text-align: center; line-height: 32px; margin-left: 8px; font-weight: bold; font-size: 16px;">in</span>
                            <span style="display: inline-block; width: 32px; height: 32px; background: #fff; border-radius: 50%; color: #000033; text-align: center; line-height: 32px; margin-left: 8px; font-weight: bold; font-size: 16px;">ig</span>
                        </div>
                        <div style="font-size: 12px; color: #999;">&copy; Vintage Fade Barber 2024</div>
                    </td>
                </tr>
            </table>
        </div>
    </div>
    `;
};

export const sendBookingConfirmation = async (email, bookingDetails) => {
    try {
        const summaryRows = [];
        if (bookingDetails.totalDuration) {
            summaryRows.push({ label: 'Tổng thời gian', value: bookingDetails.totalDuration + ' phút', isNotCurrency: true });
        }
        if (bookingDetails.voucherId || bookingDetails.discountAmount > 0) {
            summaryRows.push({ label: 'Tổng tiền gốc', value: bookingDetails.originalAmount });
            summaryRows.push({ label: 'Voucher áp dụng', value: bookingDetails.discountAmount, isNegative: true });
        } else {
            summaryRows.push({ label: 'Tạm tính', value: bookingDetails.originalAmount || bookingDetails.totalAmount });
        }
        const noteText = (bookingDetails.depositAmount > 0) ? '* Yêu cầu đặt cọc 30% với tổng đơn từ 200.000đ trở lên được tính trên Tổng tiền gốc' : null;

        const mailOptions = {
            from: '"Vintage Fade Barber" <' + process.env.EMAIL_USER + '>',
            to: process.env.TEST_EMAIL_ONLY || email,
            bcc: process.env.TEST_EMAIL_ONLY ? undefined : (process.env.ADMIN_EMAIL || process.env.EMAIL_USER),
            subject: 'Xác nhận đặt lịch hẹn - Vintage Fade Barber (#' + bookingDetails.booking_code + ')',
            html: generateBeThemeEmail({
                bookingCode: bookingDetails.booking_code,
                customerName: bookingDetails.customerName,
                message: 'Cảm ơn bạn đã lựa chọn sử dụng dịch vụ tại Vintage Fade Barber!',
                timelineStart: {
                    time: bookingDetails.time,
                    title: 'Vintage Fade Barber',
                    desc: '125 đường Cầu Giấy, Hà Nội'
                },
                timelineEnd: {
                    time: bookingDetails.date,
                    title: bookingDetails.barberName,
                    desc: 'Thợ cắt tóc phụ trách'
                },
                paymentMethod: 'Tiền mặt',
                servicesList: [
                    { name: bookingDetails.services, price: bookingDetails.originalAmount || bookingDetails.totalAmount, qty: 1 }
                ],
                summaryRows: summaryRows,
                totalAmount: bookingDetails.totalAmount,
                noteText: noteText,
                actionButton: bookingDetails.bookingId ? {
                    text: 'Xem chi tiết lịch hẹn',
                    url: `${process.env.FRONTEND_URL}/user/history/${bookingDetails.bookingId}`
                } : undefined
            })
        };
        console.log(`[Mail Service] Đang gửi email tới: ${mailOptions.to}`);
        const info = await transporter.sendMail(mailOptions);
        return true;
    } catch (error) {
        console.error('Error:', error);
        return false;
    }
};

export const sendCancellationEmail = async (email, cancelDetails) => {
    try {
        const summaryRows = [];
        if (cancelDetails.refundAmount && cancelDetails.refundAmount > 0) {
            summaryRows.push({ label: 'Số tiền hoàn lại', value: cancelDetails.refundAmount, isNotCurrency: false });
        }

        const timelineStart = cancelDetails.time && cancelDetails.date ? {
            time: cancelDetails.time,
            title: 'Vintage Fade Barber',
            desc: '125 đường Cầu Giấy, Hà Nội'
        } : null;

        const timelineEnd = cancelDetails.time && cancelDetails.date ? {
            time: cancelDetails.date,
            title: cancelDetails.barberName || 'Thợ cắt tóc',
            desc: 'Thợ phụ trách'
        } : null;

        const servicesList = cancelDetails.services ? [
            { name: cancelDetails.services, price: cancelDetails.originalAmount || cancelDetails.totalAmount || 0, qty: 1 }
        ] : [];

        const mailOptions = {
            from: '"Vintage Fade Barber" <' + process.env.EMAIL_USER + '>',
            to: process.env.TEST_EMAIL_ONLY || email,
            bcc: process.env.TEST_EMAIL_ONLY ? undefined : (process.env.ADMIN_EMAIL || process.env.EMAIL_USER),
            subject: 'Xác nhận hủy lịch hẹn - Vintage Fade Barber (#' + cancelDetails.booking_code + ')',
            html: generateBeThemeEmail({
                bookingCode: cancelDetails.booking_code,
                customerName: cancelDetails.customerName,
                message: cancelDetails.message || 'Lịch hẹn của bạn đã được hủy thành công theo yêu cầu.',
                stampText: 'ĐÃ HỦY',
                timelineStart: timelineStart,
                timelineEnd: timelineEnd,
                servicesList: servicesList,
                summaryRows: summaryRows,
                totalAmount: cancelDetails.totalAmount || cancelDetails.refundAmount || 0,
                noteText: cancelDetails.refundAmount ? 'Tiền cọc đã được hoàn lại vào Ví tài khoản của bạn trên hệ thống.' : null,
                actionButton: cancelDetails.bookingId ? {
                    text: 'Xem chi tiết lịch hẹn',
                    url: `${process.env.FRONTEND_URL}/user/history/${cancelDetails.bookingId}`
                } : undefined
            })
        };
        console.log(`[Mail Service] Đang gửi email tới: ${mailOptions.to}`);
        const info = await transporter.sendMail(mailOptions);
        return true;
    } catch (error) {
        return false;
    }
};

export const sendDepositReceiptEmail = async (email, depositDetails) => {
    try {
        const summaryRows = [];
        if (depositDetails.totalAmount) {
            summaryRows.push({ label: 'Tổng tiền dịch vụ', value: depositDetails.totalAmount, isNotCurrency: false });
        }
        summaryRows.push({ label: 'Số tiền đã cọc', value: depositDetails.depositAmount, isNotCurrency: false });
        summaryRows.push({ label: 'Còn lại cần thanh toán', value: depositDetails.totalAmount - depositDetails.depositAmount, isNotCurrency: false });

        const mailOptions = {
            from: '"Vintage Fade Barber" <' + process.env.EMAIL_USER + '>',
            to: process.env.TEST_EMAIL_ONLY || email,
            bcc: process.env.TEST_EMAIL_ONLY ? undefined : (process.env.ADMIN_EMAIL || process.env.EMAIL_USER),
            subject: 'Xác nhận thanh toán tiền cọc thành công - Vintage Fade Barber (#' + depositDetails.booking_code + ')',
            html: generateBeThemeEmail({
                bookingCode: depositDetails.booking_code,
                customerName: depositDetails.customerName,
                message: 'Cảm ơn bạn đã đặt lịch và thanh toán tiền cọc thành công! Lịch hẹn của bạn đã được xác nhận. Vui lòng đến đúng giờ để được phục vụ tốt nhất!',
                stampText: 'ĐÃ ĐẶT CỌC',
                timelineStart: {
                    time: depositDetails.time,
                    title: 'Vintage Fade Barber',
                    desc: '125 đường Cầu Giấy, Hà Nội'
                },
                timelineEnd: {
                    time: depositDetails.date,
                    title: depositDetails.barberName || 'Cửa hàng',
                    desc: 'Thợ cắt tóc phụ trách'
                },
                paymentMethod: 'Chuyển khoản',
                servicesList: [
                    { name: depositDetails.services || 'Dịch vụ', price: depositDetails.totalAmount, qty: 1 }
                ],
                summaryRows: summaryRows,
                totalAmount: depositDetails.depositAmount, // Hiển thị số tiền thanh toán thực tế ở dưới cùng
                noteText: 'Số tiền cọc sẽ được trừ vào tổng hóa đơn khi bạn sử dụng dịch vụ tại cửa hàng.',
                actionButton: depositDetails.bookingId ? {
                    text: 'Xem chi tiết lịch hẹn',
                    url: `${process.env.FRONTEND_URL}/user/history/${depositDetails.bookingId}`
                } : undefined
            })
        };
        console.log(`[Mail Service] Đang gửi email tới: ${mailOptions.to}`);
        const info = await transporter.sendMail(mailOptions);
        return true;
    } catch (error) {
        console.error('Error sendDepositReceiptEmail:', error);
        return false;
    }
};

export const sendConfirmedEmail = async (email, bookingDetails) => {
    try {
        const summaryRows = [];
        if (bookingDetails.totalDuration) {
            summaryRows.push({ label: 'Tổng thời gian', value: bookingDetails.totalDuration + ' phút', isNotCurrency: true });
        }
        if (bookingDetails.voucherId || bookingDetails.discountAmount > 0) {
            summaryRows.push({ label: 'Tổng tiền gốc', value: bookingDetails.originalAmount });
            summaryRows.push({ label: 'Voucher áp dụng', value: bookingDetails.discountAmount, isNegative: true });
        } else {
            summaryRows.push({ label: 'Tạm tính', value: bookingDetails.originalAmount || bookingDetails.totalAmount });
        }
        const noteText = (bookingDetails.depositAmount > 0) ? '* Yêu cầu đặt cọc 30% với tổng đơn từ 200.000đ trở lên được tính trên Tổng tiền gốc' : null;

        const mailOptions = {
            from: '"Vintage Fade Barber" <' + process.env.EMAIL_USER + '>',
            to: process.env.TEST_EMAIL_ONLY || email,
            bcc: process.env.TEST_EMAIL_ONLY ? undefined : (process.env.ADMIN_EMAIL || process.env.EMAIL_USER),
            subject: 'Lịch hẹn đã được xác nhận - Vintage Fade Barber (#' + bookingDetails.booking_code + ')',
            html: generateBeThemeEmail({
                bookingCode: bookingDetails.booking_code,
                customerName: bookingDetails.customerName,
                message: 'Lịch hẹn của bạn đã được cửa hàng xác nhận. Vui lòng đến đúng giờ để được phục vụ tốt nhất!',
                stampText: 'XÁC NHẬN',
                timelineStart: {
                    time: bookingDetails.time,
                    title: 'Vintage Fade Barber',
                    desc: '125 đường Cầu Giấy, Hà Nội'
                },
                timelineEnd: {
                    time: bookingDetails.date,
                    title: bookingDetails.barberName || 'Cửa hàng',
                    desc: 'Thợ cắt tóc phụ trách'
                },
                paymentMethod: 'Tiền mặt',
                servicesList: [
                    { name: bookingDetails.services || 'Dịch vụ', price: bookingDetails.originalAmount || bookingDetails.totalAmount, qty: 1 }
                ],
                summaryRows: summaryRows,
                totalAmount: bookingDetails.totalAmount,
                noteText: noteText
            })
        };
        console.log(`[Mail Service] Đang gửi email tới: ${mailOptions.to}`);
        const info = await transporter.sendMail(mailOptions);
        return true;
    } catch (error) {
        return false;
    }
};

export const sendRescheduleEmail = async (email, bookingDetails) => {
    try {
        const summaryRows = [];
        if (bookingDetails.totalDuration) {
            summaryRows.push({ label: 'Tổng thời gian', value: bookingDetails.totalDuration + ' phút', isNotCurrency: true });
        }
        summaryRows.push({ label: 'Tổng tiền', value: bookingDetails.totalAmount });
        const noteText = (bookingDetails.depositAmount > 0) ? '* Yêu cầu đặt cọc 30% với tổng đơn từ 200.000đ trở lên được tính trên Tổng tiền gốc' : null;

        const mailOptions = {
            from: '"Vintage Fade Barber" <' + process.env.EMAIL_USER + '>',
            to: process.env.TEST_EMAIL_ONLY || email,
            bcc: process.env.TEST_EMAIL_ONLY ? undefined : (process.env.ADMIN_EMAIL || process.env.EMAIL_USER),
            subject: 'Thay đổi giờ hẹn - Vintage Fade Barber (#' + bookingDetails.booking_code + ')',
            html: generateBeThemeEmail({
                bookingCode: bookingDetails.booking_code,
                customerName: bookingDetails.customerName,
                message: 'Lịch hẹn của bạn đã được dời sang khung giờ mới theo yêu cầu. Vui lòng kiểm tra lại thông tin bên dưới.',
                stampText: 'DỜI LỊCH',
                timelineStart: {
                    time: bookingDetails.time,
                    title: 'Vintage Fade Barber',
                    desc: '125 đường Cầu Giấy, Hà Nội'
                },
                timelineEnd: {
                    time: bookingDetails.date,
                    title: bookingDetails.barberName || 'Cửa hàng',
                    desc: 'Thợ cắt tóc phụ trách'
                },
                paymentMethod: 'Tiền mặt',
                servicesList: [
                    { name: bookingDetails.services || 'Dịch vụ', price: bookingDetails.totalAmount, qty: 1 }
                ],
                summaryRows: summaryRows,
                totalAmount: bookingDetails.totalAmount,
                noteText: noteText,
                actionButton: bookingDetails.bookingId ? {
                    text: 'Xem chi tiết lịch hẹn',
                    url: `${process.env.FRONTEND_URL}/user/history/${bookingDetails.bookingId}`
                } : undefined
            })
        };
        console.log(`[Mail Service] Đang gửi email DỜI LỊCH tới: ${mailOptions.to}`);
        await transporter.sendMail(mailOptions);
        return true;
    } catch (error) {
        return false;
    }
};

export const sendReassignBarberEmail = async (email, bookingDetails) => {
    try {
        const summaryRows = [];
        if (bookingDetails.totalDuration) {
            summaryRows.push({ label: 'Tổng thời gian', value: bookingDetails.totalDuration + ' phút', isNotCurrency: true });
        }
        summaryRows.push({ label: 'Tổng tiền', value: bookingDetails.totalAmount });
        
        const mailOptions = {
            from: '"Vintage Fade Barber" <' + process.env.EMAIL_USER + '>',
            to: process.env.TEST_EMAIL_ONLY || email,
            bcc: process.env.TEST_EMAIL_ONLY ? undefined : (process.env.ADMIN_EMAIL || process.env.EMAIL_USER),
            subject: 'Thay đổi thợ phụ trách - Vintage Fade Barber (#' + bookingDetails.booking_code + ')',
            html: generateBeThemeEmail({
                bookingCode: bookingDetails.booking_code,
                customerName: bookingDetails.customerName,
                message: 'Thợ phụ trách lịch hẹn của bạn đã được thay đổi. Vui lòng kiểm tra lại thông tin bên dưới.',
                stampText: 'ĐỔI THỢ',
                timelineStart: {
                    time: bookingDetails.time,
                    title: 'Vintage Fade Barber',
                    desc: '125 đường Cầu Giấy, Hà Nội'
                },
                timelineEnd: {
                    time: bookingDetails.date,
                    title: bookingDetails.barberName || 'Cửa hàng',
                    desc: 'Thợ cắt tóc phụ trách (Mới)'
                },
                paymentMethod: 'Tiền mặt',
                servicesList: [
                    { name: bookingDetails.services || 'Dịch vụ', price: bookingDetails.totalAmount, qty: 1 }
                ],
                summaryRows: summaryRows,
                totalAmount: bookingDetails.totalAmount,
                actionButton: bookingDetails.bookingId ? {
                    text: 'Xem chi tiết lịch hẹn',
                    url: `${process.env.FRONTEND_URL}/user/history/${bookingDetails.bookingId}`
                } : undefined
            })
        };
        console.log(`[Mail Service] Đang gửi email ĐỔI THỢ tới: ${mailOptions.to}`);
        await transporter.sendMail(mailOptions);
        return true;
    } catch (error) {
        return false;
    }
};

export const sendReviewReminderEmail = async (email, data) => {
    try {
        const mailOptions = {
            from: '"Vintage Fade Barber" <' + process.env.EMAIL_USER + '>',
            to: process.env.TEST_EMAIL_ONLY || email,
            subject: 'Mời đánh giá trải nghiệm dịch vụ - Vintage Fade Barber (#' + data.bookingCode + ')',
            html: generateBeThemeEmail({
                bookingCode: data.bookingCode,
                customerName: data.customerName,
                message: 'Cảm ơn bạn đã sử dụng dịch vụ cắt tóc ngày hôm qua. Hãy dành 1 phút để đánh giá trải nghiệm và chất lượng phục vụ của chúng tôi nhé!',
                stampText: 'ĐÁNH GIÁ',
                servicesList: data.servicesList || [],
                summaryRows: [],
                totalAmount: 0,
                noteText: 'Ý kiến của bạn giúp chúng tôi cải thiện chất lượng dịch vụ mỗi ngày!'
            })
        };
        console.log(`[Mail Service] Đang gửi email tới: ${mailOptions.to}`);
        const info = await transporter.sendMail(mailOptions);
        return true;
    } catch (error) {
        console.error('Error sendReviewReminderEmail:', error);
        return false;
    }
};

export const sendCheckoutInvoiceEmail = async (email, invoiceData) => {
    try {
        const mailOptions = {
            from: '"Vintage Fade Barber" <' + process.env.EMAIL_USER + '>',
            to: process.env.TEST_EMAIL_ONLY || email,
            bcc: process.env.TEST_EMAIL_ONLY ? undefined : (process.env.ADMIN_EMAIL || process.env.EMAIL_USER),
            subject: 'Hóa đơn thanh toán dịch vụ - Vintage Fade Barber (#' + invoiceData.invoiceCode + ')',
            html: generateBeThemeEmail({
                bookingCode: invoiceData.bookingCode,
                customerName: invoiceData.customerName,
                message: 'Cảm ơn bạn đã sử dụng dịch vụ tại Vintage Fade Barber. Dưới đây là biên lai thanh toán chi tiết của bạn:',
                stampText: 'ĐÃ THANH TOÁN',
                paymentMethod: invoiceData.paymentMethod,
                servicesList: invoiceData.servicesList || invoiceData.services || [],
                summaryRows: invoiceData.summaryRows || [],
                totalAmount: invoiceData.totalAmount || 0,
                noteText: 'Hẹn gặp lại bạn lần sau!'
            })
        };
        console.log(`[Mail Service] Đang gửi email tới: ${mailOptions.to}`);
        const info = await transporter.sendMail(mailOptions);
        return true;
    } catch (error) {
        console.error('Error sendInvoiceReceiptEmail:', error);
        return false;
    }
};

export const sendServiceCompletedEmailWithPDF = async (email, data) => {
    try {
        const pdfBuffer = await generateInvoicePDFBuffer(data);

        const reviewUrl = `${process.env.FRONTEND_URL || 'http://localhost:5173'}/user/history/${data.bookingId}?action=review`;

        const mailOptions = {
            from: '"Vintage Fade Barber" <' + process.env.EMAIL_USER + '>',
            to: process.env.TEST_EMAIL_ONLY || email,
            bcc: process.env.TEST_EMAIL_ONLY ? undefined : (process.env.ADMIN_EMAIL || process.env.EMAIL_USER),
            subject: 'Cảm ơn quý khách & Hóa đơn thanh toán - Vintage Fade Barber (#' + data.bookingCode + ')',
            html: `
                <div style="font-family: Arial, sans-serif; color: #333; line-height: 1.6;">
                    <h2>Cảm ơn quý khách ${data.customerName}!</h2>
                    <p>Cảm ơn quý khách đã sử dụng dịch vụ tại <strong>Vintage Fade Barber</strong>.</p>
                    <p>Chúng tôi xin gửi đính kèm file PDF hóa đơn thanh toán cho lịch hẹn mã <strong>${data.bookingCode}</strong> của quý khách.</p>
                    <p>Để giúp chúng tôi cải thiện chất lượng dịch vụ, quý khách vui lòng dành 1 phút để đánh giá trải nghiệm của mình:</p>
                    <p>
                        <a href="${reviewUrl}" style="background-color: #000033; color: #fff; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block;">
                            Đánh giá dịch vụ
                        </a>
                    </p>
                    <p>Rất mong được phục vụ quý khách trong những lần tiếp theo!</p>
                    <br/>
                    <p>Trân trọng,<br/><strong>Vintage Fade Barber</strong></p>
                </div>
            `,
            attachments: [
                {
                    filename: `HoaDon_${data.bookingCode}.pdf`,
                    content: pdfBuffer,
                    contentType: 'application/pdf'
                }
            ]
        };
        console.log(`[Mail Service] Đang gửi email tới: ${mailOptions.to}`);
        const info = await transporter.sendMail(mailOptions);
        return true;
    } catch (error) {
        console.error('Error sendServiceCompletedEmailWithPDF:', error);
        return false;
    }
};

export const sendResetPasswordEmail = async (email, data) => {
    try {
        const mailOptions = {
            from: '"Vintage Fade Barber" <' + process.env.EMAIL_USER + '>',
            to: process.env.TEST_EMAIL_ONLY || email,
            subject: 'Thiết lập lại mật khẩu - Vintage Fade Barber',
            html: generateBeThemeEmail({
                bookingCode: 'RESET-PASS',
                customerName: data.fullName,
                message: `Quản trị viên đã thực hiện cấp lại mật khẩu cho tài khoản của bạn. <br><br><b>Mật khẩu mới của bạn là:</b> <strong>${data.newPassword}</strong><br><br>Vui lòng đăng nhập bằng mật khẩu này và đổi lại mật khẩu ngay lập tức.`,
                stampText: 'RESET',
                servicesList: [],
                summaryRows: [],
                totalAmount: 0,
                noteText: 'Lưu ý: Không chia sẻ mật khẩu này cho bất kỳ ai.'
            })
        };
        console.log(`[Mail Service] Đang gửi email tới: ${mailOptions.to}`);
        const info = await transporter.sendMail(mailOptions);
        return true;
    } catch (error) {
        console.error('Error sendResetPasswordEmail:', error);
        return false;
    }
};

export const sendOtpEmail = async (email, otpCode, customerName) => {
    try {
        const mailOptions = {
            from: '"Vintage Fade Barber" <' + process.env.EMAIL_USER + '>',
            to: process.env.TEST_EMAIL_ONLY || email,
            subject: 'Mã xác thực OTP - Vintage Fade Barber',
            html: generateBeThemeEmail({
                bookingCode: 'OTP',
                customerName: customerName || 'Khách hàng',
                message: `Bạn đang thực hiện thanh toán cọc bằng Ví. <br><br><b>Mã xác thực (OTP) của bạn là:</b> <strong style="font-size: 24px; color: #ff0000; letter-spacing: 5px;">${otpCode}</strong><br><br>Mã này sẽ hết hạn sau 5 phút. Vui lòng không chia sẻ mã này cho bất kỳ ai.`,
                stampText: 'OTP',
                servicesList: [],
                summaryRows: [],
                totalAmount: 0,
                noteText: 'Lưu ý: Không chia sẻ mã OTP này cho bất kỳ ai.'
            })
        };
        console.log(`[Mail Service] Đang gửi OTP tới: ${mailOptions.to}`);
        await transporter.sendMail(mailOptions);
        return true;
    } catch (error) {
        console.error('Error sendOtpEmail:', error);
        return false;
    }
};
