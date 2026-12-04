import { formatVND } from "../../../src/lib/helper";
import { tl, getLang } from "../../contexts/LanguageContext";

export const printInvoice = (
    booking: any,
    user: any,
    pricing: {
        originalPrice: number;
        computedDiscount: number;
        depositAmount: number;
        calcRemainingAmount: number;
        isFullyPaidLocally: boolean;
        paymentMethodText: string;
    }
) => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    const { originalPrice, computedDiscount, depositAmount, paymentMethodText } = pricing;

    const finalPrice = Math.max(0, originalPrice - computedDiscount);

    const customerName = booking.customer?.fullName || booking.customerName || tl("Khách vãng lai", "Walk-in customer");
    const customerPhone = booking.customer?.phone || booking.customerPhone || tl("Không có", "None");
    const barberName = booking.barber?.employee?.user?.fullName || booking.barberName || "—";

    const html = `
        <html>
        <head>
            <title>${tl("Hóa đơn", "Invoice")} - ${booking.bookingCode || booking.id}</title>
            <style>
                body { font-family: 'Courier New', Courier, monospace; font-size: 14px; color: #000; max-width: 80mm; margin: 0 auto; padding: 10px; }
                .text-center { text-align: center; }
                .font-bold { font-weight: bold; }
                .text-lg { font-size: 18px; }
                .text-sm { font-size: 12px; }
                .divider { border-top: 1px dashed #000; margin: 10px 0; }
                .flex-between { display: flex; justify-content: space-between; }
                .mb-2 { margin-bottom: 5px; }
                .mt-2 { margin-top: 5px; }
            </style>
        </head>
        <body>
            <div class="text-center font-bold text-lg mb-2">VINTAGE FADE BARBER</div>
            <div class="text-center text-sm">${tl("125 đường Cầu Giấy, Hà Nội", "125 Cau Giay St, Hanoi")}</div>
            <div class="text-center text-sm">${tl("Điện thoại:", "Phone:")} 0989123999</div>
            
            <div class="divider"></div>
            <div class="text-center font-bold">${tl("HÓA ĐƠN THANH TOÁN", "PAYMENT INVOICE")}</div>
            <div class="text-sm mt-2">${tl("Mã HĐ:", "Invoice No.:")} ${booking.bookingCode || booking.id}</div>
            <div class="text-sm">${tl("Ngày:", "Date:")} ${new Date().toLocaleString(getLang() === 'en' ? 'en-US' : 'vi-VN')}</div>
            <div class="text-sm">${tl("Khách hàng:", "Customer:")} ${customerName}</div>
            <div class="text-sm">${tl("SĐT Khách:", "Phone:")} ${customerPhone}</div>
            <div class="text-sm">${tl("Thợ cắt:", "Barber:")} ${barberName}</div>
            <div class="text-sm">${tl("Thu ngân:", "Cashier:")} ${user?.full_name || user?.fullName || tl("Lễ tân", "Receptionist")}</div>
            
            <div class="divider"></div>
            <div class="flex-between font-bold text-sm mb-2">
                <span>${tl("Dịch vụ", "Service")}</span>
                <span>${tl("Thành tiền", "Amount")}</span>
            </div>
            ${booking.bookingServices?.map((bs: any) => `
                <div class="flex-between text-sm mb-2">
                    <span>${bs.service?.name || bs.serviceName || tl("Dịch vụ", "Service")}</span>
                    <span>${formatVND(bs.servicePrice)}</span>
                </div>
            `).join('') || `<div class="text-sm mb-2">${tl("Không có dịch vụ", "No services")}</div>`}
            
            <div class="divider"></div>
            <div class="flex-between text-sm mb-2">
                <span>${tl("Tổng tiền dịch vụ:", "Service subtotal:")}</span>
                <span>${formatVND(originalPrice)}</span>
            </div>
            ${computedDiscount > 0 ? `
            <div class="flex-between text-sm mb-2">
                <span>${tl("Giảm giá (Voucher):", "Discount (Voucher):")}</span>
                <span>-${formatVND(computedDiscount)}</span>
            </div>` : ''}
            
            ${depositAmount > 0 ? `
            <div class="flex-between text-sm mb-2">
                <span>${tl("Đã đặt cọc trước:", "Deposit paid:")}</span>
                <span>-${formatVND(depositAmount)}</span>
            </div>` : ''}
            
            <div class="flex-between text-sm mb-2 mt-2">
                <span>${tl("PT Thanh toán:", "Payment method:")}</span>
                <span>${paymentMethodText}</span>
            </div>
            
            <div class="flex-between font-bold text-sm mb-2 mt-2">
                <span>${tl("Tổng tiền phải trả:", "Total due:")}</span>
                <span>${formatVND(Math.max(0, finalPrice - depositAmount))}</span>
            </div>
            
            <div class="divider"></div>
            <div class="text-center text-sm mt-2 font-bold">${tl("CẢM ƠN QUÝ KHÁCH HẸN GẶP LẠI!", "THANK YOU! SEE YOU AGAIN!")}</div>
        </body>
        </html>
    `;
    printWindow.document.write(html);
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => {
        printWindow.print();
    }, 500);
};
