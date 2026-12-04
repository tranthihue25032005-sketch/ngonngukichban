import { Modal, Tag, Divider } from "antd";
import dayjs from "dayjs";
import { formatVND } from "../../../../src/lib/helper";
import {
  BOOKING_STATUS_COLOR,
  BOOKING_STATUS_LABEL,
  PAYMENT_STATUS_COLOR,
  PAYMENT_STATUS_LABEL,
} from "../../../../src/lib/constants";
import { useLanguage } from "../../../contexts/LanguageContext";


export default function BookingDetailModal({
  open,
  onClose,
  booking,
}: {
  open: boolean;
  onClose: () => void;
  booking: any;
}) {
  const { t } = useLanguage();
  if (!booking) return null;
  // Xử lý tính toán tiền theo logic
  const totalAmount = booking.totalAmount || 0;
  const discountAmount = booking.discountAmount || 0;
  const depositAmount = booking.depositAmount || 0;
  
  // Tính số tiền đã trả
  let actualPaidAmount = 0;
  if (booking.paymentStatus === "PAID" || booking.paymentStatus === "REFUNDED") {
      // Nếu đã thanh toán toàn bộ (COMPLETED) thì là đã trả hết, nếu chưa COMPLETED thì có thể mới chỉ trả cọc
      if (booking.status === "COMPLETED" || booking.status === "CANCELLED") {
        actualPaidAmount = totalAmount - discountAmount; 
      } else {
        actualPaidAmount = depositAmount;
      }
  }
  const remainingAmount = Math.max(totalAmount - discountAmount - actualPaidAmount, 0);

   return (
    <Modal
      open={open}
      onCancel={onClose}
      footer={null}
      width={520}
      title={<div className="text-xl font-bold mb-2 text-gray-800">{t("Chi tiết lịch hẹn", "Appointment Details")}</div>}
      destroyOnClose
      closeIcon={
        <div className="border border-gray-200 text-gray-400 rounded-md px-2 py-1 mt-1 hover:bg-gray-50 transition-colors">
          ✕
        </div>
      }
    >
      <div className="flex flex-col gap-4 text-[14px]">
        {/* Phần thông tin lịch hẹn */}
        <div className="flex justify-between items-center mt-2">
          <span className="text-gray-500">{t("Mã lịch hẹn:", "Booking Code:")}</span>
          <span className="font-bold text-gray-800 text-[15px]">{booking.bookingCode || `#${booking.id}`}</span>
        </div>
        <div className="flex justify-between items-center">
          <span className="text-gray-500">{t("Trạng thái:", "Status:")}</span>
          <Tag 
            color={BOOKING_STATUS_COLOR[booking.status]} 
            className="m-0 border-none px-3 py-1 font-semibold"
          >
            {BOOKING_STATUS_LABEL[booking.status]}
          </Tag>
        </div>
        <Divider className="my-0 border-gray-100 border-[1.5px]" />
        <div className="flex justify-between items-center">
          <span className="text-gray-500">{t("Thời gian:", "Time:")}</span>
          <span className="font-medium text-gray-800">
            {booking.startTime?.slice(0, 5)} - {dayjs(booking.bookingDate).format("DD/MM/YYYY")}
          </span>
        </div>
        <div className="flex justify-between items-center">
          <span className="text-gray-500">Barber:</span>
          <span className="font-medium text-gray-800">{booking.barberName}</span>
        </div>
        <div className="flex justify-between items-start">
          <span className="text-gray-500 whitespace-nowrap mt-1">{t("Dịch vụ:", "Services:")}</span>
          <div className="flex flex-col items-end gap-1.5">
            {booking.serviceNames && booking.serviceNames.length > 0 ? (
              booking.serviceNames.map((svc: string, index: number) => (
                <span key={index} className="font-medium text-gray-800 text-right">{svc}</span>
              ))
            ) : (
              <span className="font-medium text-gray-800">{t("Không có dịch vụ", "No services")}</span>
            )}
          </div>
        </div>
        <div className="flex justify-between items-center">
          <span className="text-gray-500">{t("Tổng thời gian dự kiến:", "Estimated Total Duration:")}</span>
          <span className="font-medium text-gray-800">{booking.totalDuration} {t("phút", "min")}</span>
        </div>
        <Divider className="my-1 border-gray-100 border-[1.5px]" />
        {/* Phần chi tiết thanh toán */}
        <h3 className="font-bold text-gray-800 text-lg m-0 mt-1" style={{ fontFamily: 'serif' }}>{t("Chi tiết thanh toán", "Payment Details")}</h3>
        
        <div className="flex flex-col border border-gray-100 rounded-lg overflow-hidden">
          {/* Voucher */}
          <div className="flex justify-between items-center p-3.5 bg-gray-50/50 border-b border-gray-100">
            <span className="text-gray-500">{t("Voucher sử dụng", "Voucher Applied")}</span>
            <span className="font-medium text-gray-800">{discountAmount > 0 ? t("Đã áp dụng", "Applied") : t("Không", "None")}</span>
          </div>
          <div className="flex justify-between items-center p-3.5 border-b border-gray-100">
            <span className="text-gray-500">{t("Số tiền được giảm", "Discount Amount")}</span>
            <span className="font-medium text-green-600">{discountAmount > 0 ? `- ${formatVND(discountAmount)}` : "0 đ"}</span>
          </div>
          
          <div className="flex justify-between items-center p-3.5 border-b border-gray-100">
            <span className="text-gray-500">{t("Tổng tiền đơn hàng", "Order Total")}</span>
            <span className="font-semibold text-gray-800">{formatVND(totalAmount)}</span>
          </div>
          <div className="flex justify-between items-center p-3.5 border-b border-gray-100 bg-gray-50/50">
            <span className="text-gray-500">{t("Số tiền cọc (yêu cầu)", "Required Deposit")}</span>
            <span className="font-medium text-red-600">{formatVND(depositAmount)}</span>
          </div>
          <div className="flex justify-between items-center p-3.5 border-b border-gray-100">
            <span className="text-gray-500">{t("Phương thức thanh toán", "Payment Method")}</span>
            <span className="font-medium text-gray-800">
                {booking.paymentMethod === "CASH" ? t("Tiền mặt", "Cash") : booking.paymentMethod === "VNPAY" ? "VNPay" : "Momo"}
            </span>
          </div>
          <div className="flex justify-between items-center p-3.5 border-b border-gray-100 bg-gray-50/50">
            <span className="text-gray-500">{t("Trạng thái thanh toán", "Payment Status")}</span>
            <Tag color={PAYMENT_STATUS_COLOR[booking.paymentStatus]} className="m-0 border-none font-semibold px-2 py-0.5">
              {PAYMENT_STATUS_LABEL[booking.paymentStatus]}
            </Tag>
          </div>
          <div className="flex justify-between items-center p-3.5 border-b border-gray-100">
            <span className="text-gray-800 font-medium">{t("Số tiền đã thanh toán", "Amount Paid")}</span>
            <span className="font-bold text-[#b48650]">{formatVND(actualPaidAmount)}</span>
          </div>
          <div className="flex justify-between items-center p-4 bg-red-50/70">
            <span className="text-red-600 font-semibold">{t("Còn lại cần thanh toán", "Remaining Balance")}</span>
            <span className="font-bold text-red-600 text-[17px]">{formatVND(remainingAmount)}</span>
          </div>
        </div>
      </div>
    </Modal>
  );
}