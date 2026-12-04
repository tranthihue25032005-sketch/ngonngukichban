
import { Modal, Button } from "antd";
import { useLanguage } from "../../../contexts/LanguageContext";

interface EarlyCheckinModalProps {
    isOpen: boolean;
    onClose: () => void;
    onCheckin: () => void;
    onStartService: () => void;
    customerName: string;
    barberName: string;
}

export default function EarlyCheckinModal({
    isOpen,
    onClose,
    onCheckin,
    onStartService,
    customerName,
    barberName
}: EarlyCheckinModalProps) {
    const { t } = useLanguage();
    return (
        <Modal
            title={<span className="text-purple-600 font-bold text-lg"> {t("Khách đến tiệm sớm hơn lịch hẹn", "Customer arrived earlier than scheduled")}</span>}
            open={isOpen}
            onCancel={onClose}
            footer={null}
            destroyOnClose
        >
            <div className="flex flex-col gap-4 py-2">
                <p className="text-gray-700 m-0 leading-relaxed">
                    {t("Khách hàng", "Customer")} <strong>{customerName}</strong> {t("đến sớm so với giờ hẹn. Thợ", "arrived earlier than the scheduled time. Barber")} <strong>{barberName}</strong> {t("có thể đang bận hoặc chưa sẵn sàng. Vui lòng chọn hướng xử lý phù hợp:", "may be busy or not ready yet. Please choose an appropriate action:")}
                </p>
                <div className="flex flex-col gap-2 pt-2">
                    <Button
                        type="primary"
                        className="bg-purple-600 hover:bg-purple-700 h-10 font-medium text-left flex items-center"
                        onClick={onCheckin}
                    >
                        {t("Ghi nhận: Khách đang chờ tại tiệm (Mời khách chờ)", "Record: Customer is waiting at the shop (Ask customer to wait)")}
                    </Button>
                    <Button
                        type="default"
                        className="border-cyan-600 text-cyan-600 hover:bg-cyan-50 h-10 font-medium text-left flex items-center"
                        onClick={onStartService}
                    >
                        {t("Thợ đang rảnh, cho vào làm ngay", "Barber is available, start service now")} 
                    </Button>
                </div>
            </div>
        </Modal>
    );
}
