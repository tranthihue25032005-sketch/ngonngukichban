
import { Modal, Radio, Divider, Input } from "antd";
import { useLanguage } from "../../../contexts/LanguageContext";

interface CancelBookingModalProps {
    isOpen: boolean;
    onClose: () => void;
    onConfirm: () => void;
    isPending: boolean;
    cancelInitiator: string;
    setCancelInitiator: (v: any) => void;
    cancelReason: string;
    setCancelReason: (v: string) => void;
    booking: any;
    diffHoursFormatted: string;
    isBefore24h: boolean;
    diffMinutesFromStart: number;
    isEligibleNoShow: boolean;
    calculatedRefund: number;
}

export default function CancelBookingModal({
    isOpen,
    onClose,
    onConfirm,
    isPending,
    cancelInitiator,
    setCancelInitiator,
    cancelReason,
    setCancelReason,
    booking,
    diffHoursFormatted,
    isBefore24h,
    diffMinutesFromStart,
    isEligibleNoShow,
    calculatedRefund
}: CancelBookingModalProps) {
    const { t } = useLanguage();
    return (
        <Modal
            title={
                <div className="flex items-center gap-2 text-red-600 font-semibold text-base">
                    <span>{t("Hủy lịch hẹn & Xử lý hoàn cọc", "Cancel Booking & Process Deposit Refund")}</span>
                </div>
            }
            open={isOpen}
            onOk={onConfirm}
            onCancel={onClose}
            confirmLoading={isPending}
            okText={t("Xác nhận hủy lịch", "Confirm Cancellation")}
            cancelText={t("Đóng", "Close")}
            okButtonProps={{ danger: true }}
            destroyOnClose
        >
            <div className="py-2 flex flex-col gap-4">
                <div>
                    <label className="block text-sm font-semibold text-gray-800 mb-2">{t("1. Chọn đối tượng yêu cầu hủy lịch:", "1. Select who is requesting the cancellation:")}</label>
                    <Radio.Group 
                        value={cancelInitiator} 
                        onChange={(e) => setCancelInitiator(e.target.value)}
                        className="w-full flex flex-col gap-2"
                    >
                        <div className={`p-3 rounded-lg border cursor-pointer transition-all ${cancelInitiator === "CUSTOMER" ? "border-blue-500 bg-blue-50/50" : "border-gray-200 bg-white"}`} onClick={() => setCancelInitiator("CUSTOMER")}>
                            <Radio value="CUSTOMER" className="font-medium text-gray-800">
                                {t("Khách hàng yêu cầu hủy", "Customer requested cancellation")}
                            </Radio>
                            <div className="ml-6 mt-1 text-xs text-gray-600 leading-relaxed">
                                {t("• Hủy trước ≥ 24 giờ (≥ 1 ngày): Được hoàn 100% cọc.", "• Cancelled ≥ 24 hours (≥ 1 day) in advance: 100% deposit refunded.")}<br/>
                                {t("• Hủy trong vòng < 24 giờ: Không hoàn cọc theo quy định.", "• Cancelled within < 24 hours: Deposit is non-refundable per policy.")}
                            </div>
                        </div>

                        <div className={`p-3 rounded-lg border cursor-pointer transition-all ${cancelInitiator === "NO_SHOW" ? "border-amber-500 bg-amber-50/50" : "border-gray-200 bg-white"}`} onClick={() => setCancelInitiator("NO_SHOW")}>
                            <Radio value="NO_SHOW" className="font-medium text-gray-800">
                                {t("Khách hàng vắng mặt", "Customer no-show")}
                            </Radio>
                            <div className="ml-6 mt-1 text-xs text-gray-600 leading-relaxed">
                                {t("• Khách hàng vắng mặt không báo trước: ", "• Customer did not show up without notice: ")}<strong className="text-amber-600 font-semibold">{t("Không hoàn cọc", "Non-refundable deposit")}</strong>{t(" theo quy định.", " per policy.")}<br/>
                                {t("• Điều kiện: quá giờ hẹn tối thiểu 30 phút ", "• Condition: at least 30 minutes past the appointment time ")}<span className={`font-semibold ${isEligibleNoShow ? "text-green-600" : "text-red-500"}`}>({isEligibleNoShow ? t(`Đã đủ điều kiện (trễ ${diffMinutesFromStart} phút)`, `Eligible (${diffMinutesFromStart} min late)`) : t(`Chưa đủ điều kiện - mới trễ ${Math.max(0, diffMinutesFromStart)} phút`, `Not yet eligible - only ${Math.max(0, diffMinutesFromStart)} min late`)})</span>
                            </div>
                        </div>

                        <div className={`p-3 rounded-lg border cursor-pointer transition-all ${cancelInitiator === "RECEPTIONIST" ? "border-red-500 bg-red-50/50" : "border-gray-200 bg-white"}`} onClick={() => setCancelInitiator("RECEPTIONIST")}>
                            <Radio value="RECEPTIONIST" className="font-medium text-gray-800">
                                {t("Lễ tân / Salon hủy lịch", "Receptionist / Salon cancels")}
                            </Radio>
                            <div className="ml-6 mt-1 text-xs text-gray-600 leading-relaxed">
                                {t("Salon có sự cố đột xuất: ", "Unexpected issue at the salon: ")}<strong className="text-red-600 font-semibold">{t("Hoàn 100% tiền cọc", "100% deposit refund")}</strong>{t(" cho khách hàng bất kể thời gian hẹn.", " to the customer regardless of the appointment time.")}
                            </div>
                        </div>
                    </Radio.Group>
                </div>

                <div className="bg-gray-50 border border-gray-200 rounded-lg p-3 text-sm">
                    <div className="flex justify-between items-center mb-1">
                        <span className="text-gray-600">{t("Tiền cọc đã thanh toán:", "Deposit paid:")}</span>
                        <span className="font-semibold text-gray-800">{Number(booking?.depositAmount || booking?.deposit_amount || 0).toLocaleString("vi-VN")} ₫</span>
                    </div>
                    <div className="flex justify-between items-center mb-1">
                        <span className="text-gray-600">{t("Thời gian đến giờ hẹn:", "Time until appointment:")}</span>
                        <span className={`font-semibold ${isBefore24h ? "text-green-600" : "text-amber-600"}`}>
                            {booking?.bookingDate ? `${diffHoursFormatted} (${isBefore24h ? "≥ 24 " + t("giờ", "hours") : "< 24 " + t("giờ", "hours")})` : t("Không xác định", "Unknown")}
                        </span>
                    </div>
                    <Divider className="my-2" />
                    <div className="flex justify-between items-center text-base">
                        <span className="font-bold text-gray-800">{t("Số tiền hoàn cho khách:", "Refund amount to customer:")}</span>
                        <span className="font-bold text-red-600 text-lg">
                            {Number(calculatedRefund || 0).toLocaleString("vi-VN")} ₫
                        </span>
                    </div>
                    <div className="text-[11px] text-gray-500 italic mt-1 text-right">
                        ({cancelInitiator === "RECEPTIONIST" ? t("Chính sách: Quản trị viên / Lễ tân hủy -> Hoàn 100% cọc", "Policy: Admin / Receptionist cancels -> 100% deposit refund") : (cancelInitiator === "NO_SHOW" ? t("Chính sách: Khách vắng mặt -> Không hoàn cọc", "Policy: Customer no-show -> No deposit refund") : (isBefore24h ? t("Chính sách: Khách hủy trước ≥ 24h -> Hoàn 100% cọc", "Policy: Customer cancels ≥ 24h in advance -> 100% deposit refund") : t("Chính sách: Khách hủy sát giờ < 24h -> Không hoàn cọc", "Policy: Customer cancels < 24h in advance -> No deposit refund")))})
                    </div>
                </div>

                <div>
                    <label className="block text-sm font-semibold text-gray-800 mb-1">{t("2. Nhập lý do hủy lịch (bắt buộc):", "2. Enter the cancellation reason (required):")}</label>
                    <Input.TextArea
                        rows={3}
                        placeholder={t("Nhập chi tiết lý do hủy lịch...", "Enter the cancellation reason in detail...")}
                        value={cancelReason}
                        onChange={(e) => setCancelReason(e.target.value)}
                    />
                </div>
            </div>
        </Modal>
    );
}
