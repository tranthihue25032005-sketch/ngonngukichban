import { useEffect } from "react";
import { Modal, Input, Button } from "antd";
import { useForm, Controller } from "react-hook-form";
import type { IServiceCategory, CategoryFormValues } from "../../types/service";
import { useLanguage } from "../../contexts/LanguageContext";

interface CategoryFormModalProps {
    open: boolean;
    mode: "create" | "edit";
    initialValues?: IServiceCategory | null;
    submitting: boolean;
    onCancel: () => void;
    onSubmit: (values: CategoryFormValues) => void; // CẬP NHẬT: Đổi từ kiểu 'any' sang strict type 'CategoryFormValues'
}

export default function CategoryFormModal({
    open,
    mode,
    initialValues,
    submitting,
    onCancel,
    onSubmit,
}: CategoryFormModalProps) {
    
   
    const { t } = useLanguage();
    const { control, handleSubmit, reset } = useForm<CategoryFormValues>({
        defaultValues: {
            name: "",
            description: "",
        },
    });


    useEffect(() => {
        if (open) {
            if (initialValues) {
                // Chế độ: SỬA DỮ LIỆU
                reset({
                    name: initialValues.name || "",
                    description: initialValues.description || "",
                });
            } else {
                // Chế độ: THÊM MỚI
                reset({
                    name: "",
                    description: "",
                });
            }
        }
    }, [initialValues, open, reset]);

    const handleFormSubmit = (data: CategoryFormValues) => {
        onSubmit(data);
    };

    return (
        <Modal
            title={mode === "edit" ? t("Cập nhật danh mục dịch vụ", "Update service category") : t("Thêm danh mục dịch vụ", "Add service category")}
            open={open}
            onCancel={onCancel}
            footer={null}
            destroyOnHidden
            width={500}
        >
            <form onSubmit={handleSubmit(handleFormSubmit)} className="flex flex-col gap-4 mt-4">
                {/* Tên danh mục */}
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                        <span style={{ color: '#ff4d4f' }} className="mr-1">*</span>{t("Tên danh mục", "Category name")}
                    </label>
                    <Controller
                        name="name"
                        control={control}
                        rules={{ required: t("Vui lòng nhập tên danh mục", "Please enter category name") }}
                        render={({ field, fieldState }) => (
                            <>
                                <Input {...field} placeholder={t("Ví dụ: Cắt tóc nam", "e.g. Men's Haircut")} status={fieldState.error ? "error" : ""} className="h-10 rounded-md" />
                                {fieldState.error && <span style={{ color: '#ff4d4f' }} className="text-xs mt-1 block">{fieldState.error.message}</span>}
                            </>
                        )}
                    />
                </div>

                {/* Mô tả danh mục */}
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">{t("Mô tả chi tiết", "Detailed description")}</label>
                    <Controller
                        name="description"
                        control={control}
                        render={({ field }) => (
                            <Input.TextArea {...field} rows={3} placeholder={t("Mô tả ngắn gọn đặc điểm phân loại...", "Brief description of this category...")} className="rounded-md" />
                        )}
                    />
                </div>



                <div className="flex justify-end gap-2 pt-4 border-t border-gray-100 mt-2">
                    <Button onClick={onCancel} className="h-10 px-4 rounded-md">
                        {t("Hủy bỏ", "Cancel")}
                    </Button>
                    <Button type="primary" htmlType="submit" loading={submitting} className="h-10 px-6 font-medium rounded-md">
                        {mode === "edit" ? t("Lưu thay đổi", "Save changes") : t("Thêm danh mục", "Add category")}
                    </Button>
                </div>
            </form>
        </Modal>
    );
}