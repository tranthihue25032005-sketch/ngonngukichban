import { useEffect } from "react";
import { Modal, Input, Button, Select, Switch, InputNumber } from "antd";
import { useForm, Controller } from "react-hook-form";
import type { IService, ServiceFormValues, IServiceCategory } from "../../types/service";
import { SERVICE_STATUS_ACTIVE, SERVICE_STATUS_OPTIONS } from "../../lib/constants";
import { useLanguage } from "../../contexts/LanguageContext";

export type ServiceFormMode = "create" | "edit";

interface ServiceFormModalProps {
    mode: ServiceFormMode;
    isOpen: boolean;
    initialValues?: Partial<IService>;
    categories: IServiceCategory[];
    isSubmitting?: boolean;
    onCancel: () => void;
    onSubmit: (values: ServiceFormValues) => void;
}

export default function ServiceFormModal({
    mode,
    isOpen,
    initialValues,
    categories,
    isSubmitting,
    onCancel,
    onSubmit,
}: ServiceFormModalProps) {
    const { t } = useLanguage();
    const isEdit = mode === "edit";

    const { control, handleSubmit, reset, watch } = useForm<ServiceFormValues>({
        defaultValues: {
            name: "",
            category_id: undefined as unknown as number,
            description: "",
            duration_minutes: 30,
            price: 0,
            image_url: "",
            is_deposit_required: false,
            deposit_percent: 0,
            commission_rate: 20,
            status: SERVICE_STATUS_ACTIVE,
        },
    });

    const isDepositRequired = watch("is_deposit_required");

    useEffect(() => {
        if (isOpen) {
            if (initialValues) {
                reset({
                    name: initialValues.name ?? "",
                    category_id: initialValues.category_id ?? (undefined as unknown as number),
                    description: initialValues.description ?? "",
                    duration_minutes: initialValues.duration_minutes ?? 30,
                    price: initialValues.price ?? 0,
                    image_url: initialValues.image_url ?? "",
                    is_deposit_required: initialValues.is_deposit_required ?? false,
                    deposit_percent: initialValues.deposit_percent ?? 0,
                    commission_rate: initialValues.commission_rate ?? (initialValues as any).commissionRate ?? 20,
                    status: initialValues.status ?? SERVICE_STATUS_ACTIVE,
                });
            } else {
                reset({
                    name: "",
                    category_id: undefined as unknown as number,
                    description: "",
                    duration_minutes: 30,
                    price: 0,
                    image_url: "",
                    is_deposit_required: false,
                    deposit_percent: 0,
                    commission_rate: 20,
                    status: SERVICE_STATUS_ACTIVE,
                });
            }
        }
    }, [initialValues, isOpen, reset]);

    const handleFormSubmit = (data: ServiceFormValues) => {
        onSubmit(data);
    };

    // Phím tắt Alt + S để Lưu nhanh khi đang mở Modal Thêm / Sửa
    useEffect(() => {
        if (!isOpen) return;
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.altKey && e.code === "KeyS") {
                e.preventDefault();
                e.stopPropagation();
                if (!isSubmitting) {
                    handleSubmit(handleFormSubmit)();
                }
            }
        };
        window.addEventListener("keydown", onKeyDown, true);
        return () => window.removeEventListener("keydown", onKeyDown, true);
    }, [isOpen, isSubmitting, handleSubmit, onSubmit]);

    return (
        <Modal
            title={isEdit ? t("Sửa dịch vụ", "Edit service") : t("Thêm dịch vụ", "Add service")}
            open={isOpen}
            onCancel={onCancel}
            footer={null}
            destroyOnHidden
            mask={{ closable: false }}
            width={640}
        >
            <form onSubmit={handleSubmit(handleFormSubmit)} className="flex flex-col gap-4 mt-4">
                
                {/* Tên dịch vụ */}
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                        <span style={{ color: '#ff4d4f' }} className="mr-1">*</span>{t("Tên dịch vụ", "Service name")}
                    </label>
                    <Controller
                        name="name"
                        control={control}
                        rules={{ required: t("Vui lòng nhập tên dịch vụ", "Please enter the service name"), maxLength: { value: 100, message: t("Tối đa 100 ký tự", "Maximum 100 characters") } }}
                        render={({ field, fieldState }) => (
                            <>
                                <Input {...field} placeholder={t("Ví dụ: Cắt tóc nam cơ bản", "e.g., Basic Men's Haircut")} status={fieldState.error ? "error" : undefined} className="h-10 rounded-md" />
                                {fieldState.error && <span style={{ color: '#ff4d4f' }} className="text-xs mt-1 block">{fieldState.error.message}</span>}
                            </>
                        )}
                    />
                </div>

                {/* Danh mục */}
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                        <span style={{ color: '#ff4d4f' }} className="mr-1">*</span>{t("Danh mục", "Category")}
                    </label>
                    <Controller
                        name="category_id"
                        control={control}
                        rules={{ required: t("Vui lòng chọn danh mục", "Please select a category") }}
                        render={({ field, fieldState }) => (
                            <>
                                <Select
                                    {...field}
                                    placeholder={t("Chọn danh mục dịch vụ", "Select service category")}
                                    className="w-full h-10"
                                    status={fieldState.error ? "error" : undefined}
                                    options={categories.map((c) => ({ value: c.id, label: c.name }))}
                                    showSearch
                                    optionFilterProp="label"
                                />
                                {fieldState.error && <span style={{ color: '#ff4d4f' }} className="text-xs mt-1 block">{fieldState.error.message}</span>}
                            </>
                        )}
                    />
                </div>

                {/* Mô tả */}
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">{t("Mô tả", "Description")}</label>
                    <Controller
                        name="description"
                        control={control}
                        render={({ field }) => (
                            <Input.TextArea {...field} rows={2} placeholder={t("Mô tả ngắn cho dịch vụ", "Short description for the service")} className="rounded-md" />
                        )}
                    />
                </div>

                <div className="flex flex-col sm:flex-row gap-4">
                    {/* Giá */}
                    <div className="flex-1">
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            <span style={{ color: '#ff4d4f' }} className="mr-1">*</span>{t("Giá (VND)", "Price (VND)")}
                        </label>
                        <Controller
                            name="price"
                            control={control}
                            rules={{ required: t("Vui lòng nhập giá", "Please enter the price"), min: { value: 0, message: t("Giá phải ≥ 0", "Price must be ≥ 0") } }}
                            render={({ field, fieldState }) => (
                                <>
                                    <InputNumber
                                        {...field}
                                        className="w-full h-10"
                                        status={fieldState.error ? "error" : undefined}
                                        min={0}
                                        step={1000}
                                        formatter={(v) => `${v}`.replace(/\B(?=(\d{3})+(?!\d))/g, ",")}
                                        parser={(v) => Number((v ?? "").toString().replace(/,/g, "")) as any}
                                    />
                                    {fieldState.error && <span style={{ color: '#ff4d4f' }} className="text-xs mt-1 block">{fieldState.error.message}</span>}
                                </>
                            )}
                        />
                    </div>

                    {/* Thời lượng */}
                    <div className="flex-1">
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            <span style={{ color: '#ff4d4f' }} className="mr-1">*</span>{t("Thời lượng (phút)", "Duration (min)")}
                        </label>
                        <Controller
                            name="duration_minutes"
                            control={control}
                            rules={{ required: t("Vui lòng nhập thời lượng", "Please enter the duration"), min: { value: 1, message: t("Phải ≥ 1 phút", "Must be ≥ 1 minute") } }}
                            render={({ field, fieldState }) => (
                                <>
                                    <InputNumber {...field} className="w-full h-10" min={1} max={600} status={fieldState.error ? "error" : undefined} />
                                    {fieldState.error && <span style={{ color: '#ff4d4f' }} className="text-xs mt-1 block">{fieldState.error.message}</span>}
                                </>
                            )}
                        />
                    </div>
                </div>

                {/* URL Hình ảnh */}
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">{t("URL hình ảnh", "Image URL")}</label>
                    <Controller
                        name="image_url"
                        control={control}
                        render={({ field }) => (
                            <Input {...field} placeholder="https://..." className="h-10 rounded-md" />
                        )}
                    />
                </div>

                <div className="flex flex-col sm:flex-row gap-8 items-center bg-gray-50 p-3 rounded-lg border border-gray-100">
                    {/* Yêu cầu đặt cọc */}
                    <div className="flex items-center gap-2">
                        <label className="text-sm font-medium text-gray-700">{t("Yêu cầu đặt cọc", "Deposit required")}</label>
                        <Controller
                            name="is_deposit_required"
                            control={control}
                            render={({ field }) => (
                                <Switch checked={field.value} onChange={field.onChange} />
                            )}
                        />
                    </div>

                    {/* Phần trăm cọc */}
                    {isDepositRequired && (
                        <div className="flex items-center gap-2 flex-1">
                            <label className="text-sm font-medium text-gray-700 shrink-0">{t("Phần trăm cọc (%)", "Deposit (%)")}</label>
                            <div className="w-full">
                                <Controller
                                    name="deposit_percent"
                                    control={control}
                                    rules={{ required: t("Nhập % cọc", "Enter deposit %"), min: { value: 1, message: t("Từ 1% đến 100%", "Between 1% and 100%") }, max: { value: 100, message: t("Từ 1% đến 100%", "Between 1% and 100%") } }}
                                    render={({ field, fieldState }) => (
                                        <>
                                            <InputNumber {...field} min={1} max={100} className="w-full h-10" status={fieldState.error ? "error" : undefined} />
                                            {fieldState.error && <span style={{ color: '#ff4d4f' }} className="text-xs mt-1 block">{fieldState.error.message}</span>}
                                        </>
                                    )}
                                />
                            </div>
                        </div>
                    )}
                </div>

                {/* Tỉ lệ hoa hồng */}
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                        <span style={{ color: '#ff4d4f' }} className="mr-1">*</span>{t("Hoa hồng dịch vụ (%)", "Service commission (%)")}
                    </label>
                    <Controller
                        name="commission_rate"
                        control={control}
                        rules={{ required: t("Vui lòng nhập hoa hồng", "Please enter the commission rate"), min: { value: 0, message: t("Phải ≥ 0%", "Must be ≥ 0%") }, max: { value: 100, message: t("Phải ≤ 100%", "Must be ≤ 100%") } }}
                        render={({ field, fieldState }) => (
                            <>
                                <InputNumber {...field} className="w-full h-10" min={0} max={100} status={fieldState.error ? "error" : undefined} />
                                {fieldState.error && <span style={{ color: '#ff4d4f' }} className="text-xs mt-1 block">{fieldState.error.message}</span>}
                            </>
                        )}
                    />
                </div>

                {/* Trạng thái */}
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                        <span style={{ color: '#ff4d4f' }} className="mr-1">*</span>{t("Trạng thái", "Status")}
                    </label>
                    <Controller
                        name="status"
                        control={control}
                        rules={{ required: t("Vui lòng chọn trạng thái", "Please select a status") }}
                        render={({ field, fieldState }) => (
                            <>
                                <Select
                                    {...field}
                                    className="w-full h-10"
                                    status={fieldState.error ? "error" : undefined}
                                    options={SERVICE_STATUS_OPTIONS.map((opt) => ({ value: opt.value, label: opt.label }))}
                                />
                                {fieldState.error && <span style={{ color: '#ff4d4f' }} className="text-xs mt-1 block">{fieldState.error.message}</span>}
                            </>
                        )}
                    />
                </div>

                <div className="flex justify-end gap-2 pt-4 border-t border-gray-100 mt-2">
                    <Button onClick={onCancel} className="h-10 px-4 rounded-md">{t("Hủy bỏ (Esc)", "Cancel (Esc)")}</Button>
                    <Button type="primary" htmlType="submit" loading={isSubmitting} className="h-10 px-6 font-medium rounded-md">
                        {isEdit ? t("Cập nhật (Alt+S)", "Update (Alt+S)") : t("Lưu dịch vụ (Alt+S)", "Save service (Alt+S)")}
                    </Button>
                </div>
            </form>
        </Modal>
    );
}