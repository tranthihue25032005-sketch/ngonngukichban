import { useEffect, useState } from "react";
import { Modal, Button, Spin } from "antd";
import { PrinterOutlined } from "@ant-design/icons";
import { invoiceService } from "../../../services/invoice.service";
import { formatVND, calculateBookingDiscountAndTotal } from "../../../lib/helper";
import dayjs from "dayjs";
import { useAuth } from "../../../contexts/AuthContext";
import { useLanguage } from "../../../contexts/LanguageContext";

interface InvoiceDetailModalProps {
  invoiceId: number | null;
  isOpen: boolean;
  onClose: () => void;
}

export default function InvoiceDetailModal({ invoiceId, isOpen, onClose }: InvoiceDetailModalProps) {
  const { t } = useLanguage();
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [invoice, setInvoice] = useState<any>(null);

  useEffect(() => {
    if (isOpen && invoiceId) {
      fetchInvoice();
    } else {
      setInvoice(null);
    }
  }, [isOpen, invoiceId]);

  const fetchInvoice = async () => {
    setLoading(true);
    try {
      const res = await invoiceService.getInvoiceById(invoiceId!);
      if (res.success) {
        setInvoice(res.data);
      }
    } catch (error) {
      console.error("Error fetching invoice:", error);
    } finally {
      setLoading(false);
    }
  };

  const generateReceiptHTML = () => {
    if (!invoice) return "";

    const customerName = invoice.booking?.customer?.fullName || invoice.booking?.customerName || t("Khách vãng lai", "Walk-in Customer");
    const customerPhone = invoice.booking?.customer?.phone || invoice.booking?.customerPhone || t("Không có", "None");
    const barberName = invoice.booking?.barber?.employee?.user?.fullName || invoice.booking?.barberName || t("Thợ cắt", "Barber");
    const receptionistName = invoice.receptionist?.user?.fullName || user?.fullName || (user as any)?.full_name || t("Lễ tân", "Receptionist");
    
    const payments = invoice.booking?.payments || [];
    const depositPayment = payments.find((p: any) => p.paymentType === 'DEPOSIT');
    const depositAmount = Number(invoice.booking?.depositAmount) || (depositPayment ? Number(depositPayment.amount) : 0);
    
    const successPayments = payments.filter((p: any) => p.paymentStatus === 'SUCCESS' && p.paymentType !== 'DEPOSIT');
    const methodSet = new Set(successPayments.map((p: any) => p.paymentMethod));
    const methodLabels: string[] = [];
    if (methodSet.has('CASH')) methodLabels.push(t('Tiền mặt', 'Cash'));
    if (methodSet.has('VNPAY') || methodSet.has('BANK_TRANSFER')) methodLabels.push(t('CK', 'Bank Transfer'));
    if (methodSet.has('ZALOPAY')) methodLabels.push('ZaloPay');
    if (methodSet.has('WALLET')) methodLabels.push(t('Ví', 'Wallet'));
    const paymentMethodText = methodLabels.length > 0 ? methodLabels.join(' + ') : t('Chưa thanh toán', 'Unpaid');

    const { originalPrice: subtotal, computedDiscount: discountAmount, finalPrice: totalAmount, depositAmount: _deposit } = calculateBookingDiscountAndTotal(invoice);
    const amountToPay = Math.max(0, totalAmount - depositAmount);

    return `
      <div style="font-family: 'Courier New', Courier, monospace; font-size: 14px; color: #000; width: 80mm; margin: 0 auto; padding: 15px; background: #fff; box-shadow: 0 4px 6px rgba(0,0,0,0.1);">
        <div style="text-align: center; font-weight: bold; font-size: 18px; margin-bottom: 5px;">VINTAGE FADE BARBER</div>
        <div style="text-align: center; font-size: 12px;">${t("125 Đường Cầu Giấy, Hà Nội", "125 Cau Giay St, Hanoi")}</div>
        <div style="text-align: center; font-size: 12px;">${t("Điện thoại:", "Phone:")} 0989123999</div>
        
        <div style="border-top: 1px dashed #000; margin: 10px 0;"></div>
        <div style="text-align: center; font-weight: bold;">${t("HÓA ĐƠN THANH TOÁN", "PAYMENT RECEIPT")}</div>
        <div style="font-size: 12px; margin-top: 5px;">${t("Mã HĐ:", "Invoice #:")} ${invoice.invoiceCode || invoice.id}</div>
        <div style="font-size: 12px;">${t("Ngày:", "Date:")} ${dayjs(invoice.created_at || invoice.createdAt).format("DD/MM/YYYY HH:mm")}</div>
        <div style="font-size: 12px;">${t("Khách hàng:", "Customer:")} ${customerName}</div>
        <div style="font-size: 12px;">${t("SĐT Khách:", "Phone:")} ${customerPhone}</div>
        <div style="font-size: 12px;">${t("Thợ cắt:", "Barber:")} ${barberName}</div>
        <div style="font-size: 12px;">${t("Thu ngân:", "Cashier:")} ${receptionistName}</div>
        
        <div style="border-top: 1px dashed #000; margin: 10px 0;"></div>
        <div style="display: flex; justify-content: space-between; font-weight: bold; font-size: 12px; margin-bottom: 5px;">
            <span>${t("Dịch vụ", "Service")}</span>
            <span>${t("Thành tiền", "Amount")}</span>
        </div>
        ${invoice.details?.map((detail: any) => `
            <div style="display: flex; justify-content: space-between; font-size: 12px; margin-bottom: 5px;">
                <span>${detail.serviceName}</span>
                <span>${formatVND(Number(detail.servicePrice))}</span>
            </div>
        `).join('') || `<div style="font-size: 12px; margin-bottom: 5px;">${t("Không có dịch vụ", "No services")}</div>`}
        
        <div style="border-top: 1px dashed #000; margin: 10px 0;"></div>
        <div style="display: flex; justify-content: space-between; font-size: 12px; margin-bottom: 5px;">
            <span>${t("Tổng tiền dịch vụ:", "Subtotal:")}</span>
            <span>${formatVND(subtotal)}</span>
        </div>
        ${discountAmount > 0 ? `
        <div style="display: flex; justify-content: space-between; font-size: 12px; margin-bottom: 5px;">
            <span>${t("Giảm giá (Voucher):", "Discount (Voucher):")}</span>
            <span>-${formatVND(discountAmount)}</span>
        </div>` : ''}
        
        ${depositAmount > 0 ? `
        <div style="display: flex; justify-content: space-between; font-size: 12px; margin-bottom: 5px;">
            <span>${t("Đã đặt cọc trước:", "Deposit Paid:")}</span>
            <span>-${formatVND(depositAmount)}</span>
        </div>` : ''}
        
        <div style="display: flex; justify-content: space-between; font-size: 12px; margin-bottom: 5px; margin-top: 5px;">
            <span>${t("PT Thanh toán:", "Payment Method:")}</span>
            <span>${paymentMethodText}</span>
        </div>
        
        <div style="display: flex; justify-content: space-between; font-weight: bold; font-size: 12px; margin-bottom: 5px; margin-top: 5px;">
            <span>${t("Tổng tiền phải trả:", "Amount Due:")}</span>
            <span>${formatVND(amountToPay)}</span>
        </div>
        
        <div style="border-top: 1px dashed #000; margin: 10px 0;"></div>
        <div style="text-align: center; font-size: 12px; margin-top: 5px; font-weight: bold;">${t("CẢM ƠN QUÝ KHÁCH HẸN GẶP LẠI!", "THANK YOU & SEE YOU AGAIN!")}</div>
      </div>
    `;
  };

  const handlePrint = () => {
    if (!invoice) return;
    const printWindow = window.open("", "_blank");
    if (!printWindow) return;

    printWindow.document.write(`
      <html>
        <head>
          <title>${t("Hóa đơn", "Invoice")} - ${invoice.invoiceCode || invoice.id}</title>
          <style>
             @media print {
               body { margin: 0; padding: 0; }
               @page { size: 80mm 297mm; margin: 0; }
             }
          </style>
        </head>
        <body style="margin: 0; display: flex; justify-content: center;">
          ${generateReceiptHTML()}
        </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => {
      printWindow.print();
    }, 500);
  };

  if (!isOpen) return null;

  return (
    <Modal
      title={<span className="text-xl font-bold">{t("Chi tiết hóa đơn", "Invoice Details")}</span>}
      open={isOpen}
      onCancel={onClose}
      footer={[
        <Button key="close" onClick={onClose}>
          {t("Đóng", "Close")}
        </Button>,
        <Button
          key="print"
          type="primary"
          icon={<PrinterOutlined />}
          onClick={handlePrint}
          disabled={!invoice || loading || invoice?.booking?.paymentStatus !== 'PAID'}
          className="bg-blue-600 hover:bg-blue-700"
          title={invoice?.booking?.paymentStatus !== 'PAID' ? t("Chỉ có thể in hóa đơn khi đã thanh toán", "Invoice can only be printed after payment") : ""}
        >
          {t("In hóa đơn", "Print Invoice")}
        </Button>,
      ]}
      width={400}
      centered
      styles={{ body: { padding: "20px 0", backgroundColor: "#f5f5f5" } }}
    >
      <Spin spinning={loading}>
        {invoice && (
          <div 
            className="flex justify-center"
            dangerouslySetInnerHTML={{ __html: generateReceiptHTML() }}
          />
        )}
      </Spin>
    </Modal>
  );
}
