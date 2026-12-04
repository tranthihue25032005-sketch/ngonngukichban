
import { Modal, Button } from "antd";
import { useLanguage } from "../../../contexts/LanguageContext";

interface LateCheckinModalProps {
    isOpen: boolean;
    onClose: () => void;
    onCheckin: () => void;
    onModifyServices: () => void;
    onReassignBarber: () => void;
    onReschedule: () => void;
    onNoShow: () => void;
    customerName: string;
    barberName: string;
    lateMinutes: number;
}

export default function LateCheckinModal({
    isOpen,
    onClose,
    onCheckin,
    onModifyServices,
    onReassignBarber,
    onReschedule,
    onNoShow,
    customerName,
    barberName,
    lateMinutes
}: LateCheckinModalProps) {
    const { t } = useLanguage();
    return (
        <Modal
            title={<span className="text-red-600 font-bold text-lg">⚠️ {t("Khách đến tiệm muộn hơn lịch hẹn", "Customer arrived later than scheduled")}</span>}
            open={isOpen}
            onCancel={onClose}
            footer={null}
            destroyOnClose
        >
            <div className="flex flex-col gap-4 py-2">
                <p className="text-gray-700 m-0 leading-relaxed">
                    {t("Khách hàng", "Customer")} <strong>{customerName}</strong> {t("đến muộn", "arrived late by")} <strong className="text-red-500">{lateMinutes} {t("phút", "minutes")}</strong> {t("so với lịch hẹn, có thể gây ảnh hưởng lịch tiếp theo của thợ", "past the appointment time, which may affect the next appointment for barber")} <strong>{barberName}</strong>. {t("Vui lòng chọn hướng xử lý phù hợp:", "Please choose an appropriate action:")}
                </p>
                <div className="flex flex-col gap-2 pt-2">
                    {lateMinutes >= 30 && (
                        <Button
                            danger
                            type="dashed"
                            className="h-10 font-medium text-left flex items-center bg-red-50 border-red-200"
                            onClick={onNoShow}
                        >
                            {t(`Quá trễ (${lateMinutes}p) -> Đánh dấu Khách không đến`, `Too late (${lateMinutes}m) -> Mark as No-show`)}
                        </Button>
                    )}
                    <Button
                        type="primary"
                        className="bg-cyan-600 hover:bg-cyan-700 h-10 font-medium text-left flex items-center"
                        onClick={onCheckin}
                    >
                        {t("Thợ vẫn kịp giờ -> Cho phép Check-in bình thường", "Barber still has time -> Allow normal check-in")}
                    </Button>
                    <Button
                        type="default"
                        className="border-indigo-600 text-indigo-600 hover:bg-indigo-50 h-10 font-medium text-left flex items-center"
                        onClick={onModifyServices}
                    >
                        {t("Cắt bớt dịch vụ (Gội/Massage) để kịp giờ -> Cập nhật dịch vụ", "Reduce services (Wash/Massage) to stay on schedule -> Update services")}
                    </Button>
                    <Button
                        type="default"
                        className="border-blue-500 text-blue-600 hover:bg-blue-50 h-10 font-medium text-left flex items-center"
                        onClick={onReassignBarber}
                    >
                        {t("Thợ hiện tại đã có lịch cho giờ kế tiếp -> Đổi sang thợ khác đang rảnh", "Current barber is booked next -> Reassign to another available barber")}
                    </Button>
                    <Button
                        type="default"
                        className="border-orange-500 text-orange-600 hover:bg-orange-50 h-10 font-medium text-left flex items-center"
                        onClick={onReschedule}
                    >
                        {t("Dời sang khung giờ hoặc ngày khác", "Reschedule to another time slot or date")}
                    </Button>
                </div>
            </div>
        </Modal>
    );
}
