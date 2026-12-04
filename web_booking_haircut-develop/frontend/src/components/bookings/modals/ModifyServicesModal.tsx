import { Modal, Checkbox, Select, Alert } from "antd";
import { formatVND, filterSelectedServiceIds, isServiceDisabled } from "../../../../src/lib/helper";
import { useServiceCategories } from "../../../../src/hooks/useServiceCategory";
import { useState } from "react";
import { useLanguage } from "../../../contexts/LanguageContext";

interface ModifyServicesModalProps {
    isOpen: boolean;
    onClose: () => void;
    onConfirm: () => void;
    isPending: boolean;
    bookingCode: string | number;
    allServices: any[];
    selectedServiceIds: number[];
    setSelectedServiceIds: (ids: number[]) => void;
}

export default function ModifyServicesModal({
    isOpen,
    onClose,
    onConfirm,
    isPending,
    bookingCode,
    allServices,
    selectedServiceIds,
    setSelectedServiceIds
}: ModifyServicesModalProps) {
    const { t } = useLanguage();
    const { data: categories = [] } = useServiceCategories({ status: "ACTIVE" });
    const [selectedCategory, setSelectedCategory] = useState<number | null>(null);

    const filteredServices = selectedCategory 
        ? allServices.filter(svc => svc.category_id === selectedCategory)
        : allServices;

    return (
        <Modal
            title={<span className="text-indigo-600 font-bold text-lg">{t(`Cập nhật dịch vụ lịch hẹn #${bookingCode}`, `Update services for booking #${bookingCode}`)}</span>}
            open={isOpen}
            onCancel={onClose}
            onOk={onConfirm}
            confirmLoading={isPending}
            destroyOnClose
            width={600}
            cancelText={t("Hủy", "Cancel")}
            okText={t("Xác nhận", "Confirm")}
        >
            <div className="py-3">
                <Alert
                    message={t("Lưu ý khi thêm dịch vụ", "Note when adding services")}
                    description={t("Các dịch vụ trong cùng 1 danh mục chỉ được chọn tối đa 1. Tổng dịch vụ tối đa trong 1 booking là 5. Việc thêm dịch vụ sẽ kéo dài thời gian và có thể ghi đè lịch của khách sau.", "At most 1 service can be selected per category. Up to 5 services can be selected per booking. Adding services will extend the duration and may overlap with the next customer's appointment.")}
                    type="warning"
                    showIcon
                    className="mb-4"
                />
                
                <div className="mb-3">
                    <Select
                        placeholder={t("Lọc theo danh mục", "Filter by category")}
                        allowClear
                        className="w-full"
                        value={selectedCategory || ""}
                        onChange={(val) => setSelectedCategory(val ? Number(val) : null)}
                        options={[
                            { label: t("Tất cả danh mục", "All categories"), value: "" },
                            ...categories.map((c: any) => ({ label: c.name, value: c.id }))
                        ]}
                    />
                </div>

                <div className="max-h-80 overflow-y-auto flex flex-col gap-2 border border-gray-100 p-3 rounded-lg bg-gray-50">
                    {filteredServices.map((svc: any) => {
                        const isChecked = selectedServiceIds.includes(svc.id);
                        const { disabled, reason } = isServiceDisabled(svc, selectedServiceIds, allServices);
                        return (
                            <div
                                key={svc.id}
                                onClick={() => {
                                    if (disabled) {
                                        // Parent can handle toast, or we can just ignore
                                        return;
                                    }
                                    if (isChecked) {
                                        setSelectedServiceIds(selectedServiceIds.filter(id => id !== svc.id));
                                    } else {
                                        const nextIds = [...selectedServiceIds, svc.id];
                                        const filtered = filterSelectedServiceIds(nextIds, allServices);
                                        setSelectedServiceIds(filtered);
                                    }
                                }}
                                className={`flex items-center justify-between p-3 rounded-md transition-all border ${
                                    disabled
                                        ? "bg-gray-100 border-gray-200 opacity-60 cursor-not-allowed"
                                        : isChecked 
                                            ? "bg-indigo-50/70 border-indigo-300 shadow-sm cursor-pointer" 
                                            : "bg-white border-gray-200 hover:border-gray-300 cursor-pointer"
                                }`}
                            >
                                <div className="flex items-center gap-3">
                                    <Checkbox checked={isChecked} disabled={disabled} />
                                    <div className="flex flex-col">
                                        <span className="font-semibold text-gray-800">{svc.name}</span>
                                        <span className="text-xs text-gray-400">{svc.duration_minutes} {t("phút", "min")}</span>
                                        {disabled && reason && <span className="text-[11px] text-amber-600 font-medium mt-0.5">{reason}</span>}
                                    </div>
                                </div>
                                <strong className={disabled ? "text-gray-400" : "text-indigo-600"}>{formatVND(svc.price)}</strong>
                            </div>
                        );
                    })}
                </div>
            </div>
        </Modal>
    );
}
