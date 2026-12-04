import { useEffect } from "react";
import { Modal, Input, Button, Select, DatePicker } from "antd";
import { useForm, Controller } from "react-hook-form";
import type { IUser, UserFormValues } from "../../types/user";
import dayjs from "dayjs";
import {
    USER_ROLE_CUSTOMER,
    USER_STATUS_ACTIVE,
    USER_STATUS_BLOCKED,
} from "../../lib/constants";
import { useLanguage } from "../../contexts/LanguageContext";

interface UserFormModalProps {
    isOpen: boolean;
    mode: "create" | "edit";
    initialValues?: IUser | null;
    isSubmitting: boolean;
    onCancel: () => void;
    onSubmit: (values: UserFormValues) => void;
}

export default function UserFormModal({
    isOpen,
    mode,
    initialValues,
    isSubmitting,
    onCancel,
    onSubmit,
}: UserFormModalProps) {
    const { t } = useLanguage();
    const STATUS_OPTIONS = [
        { value: USER_STATUS_ACTIVE, label: t("Hoạt động", "Active") },
        { value: USER_STATUS_BLOCKED, label: t("Ngưng hoạt động", "Inactive") },
    ];
    const GENDER_OPTIONS = [
        { value: "MALE", label: t("Nam", "Male") },
        { value: "FEMALE", label: t("Nữ", "Female") },
        { value: "OTHER", label: t("Khác", "Other") },
    ];
    const isEdit = mode === "edit";
    const { control, handleSubmit, reset } = useForm<UserFormValues>({
        defaultValues: {
            fullName: "",
            email: "",
            phone: "",
            role: USER_ROLE_CUSTOMER,
            status: USER_STATUS_ACTIVE,
            gender: undefined,
            dateOfBirth: undefined,
        },
    });

    useEffect(() => {
        if (isOpen) {
            if (initialValues) {
                reset({
                    fullName: initialValues.fullName || initialValues.full_name || "",
                    email: initialValues.email || "",
                    phone: initialValues.phone || "",
                    role: initialValues.role || USER_ROLE_CUSTOMER,
                    status: initialValues.status || USER_STATUS_ACTIVE,
                    gender: initialValues.gender ? initialValues.gender.toUpperCase() : undefined,
                    dateOfBirth: initialValues.dateOfBirth || initialValues.date_of_birth 
                        ? dayjs(initialValues.dateOfBirth || initialValues.date_of_birth).format("YYYY-MM-DD") 
                        : undefined,
                });
            } else {
                reset({
                    fullName: "",
                    email: "",
                    phone: "",
                    role: USER_ROLE_CUSTOMER,
                    status: USER_STATUS_ACTIVE,
                    gender: undefined,
                    dateOfBirth: undefined,
                });
            }
        }
    }, [initialValues, isOpen, reset]);

    return (
        <Modal
            title={isEdit ? t("Cập nhật người dùng", "Update user") : t("Thêm người dùng", "Add user")}
            open={isOpen}
            onCancel={onCancel}
            footer={null}
            destroyOnClose
            width={600}
        >
            <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4 mt-4">

                {/* Tên và SĐT */}
                <div className="flex gap-4">
                    <div className="flex-1">
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            <span style={{ color: 'red', marginRight: '4px' }}>*</span>{t("Họ và tên", "Full name")}
                        </label>
                        <Controller
                            name="fullName"
                            control={control}
                            rules={{ required: t("Vui lòng nhập họ tên", "Please enter full name") }}
                            render={({ field, fieldState }) => (
                                <>
                                    <Input {...field} style={{ height: 32 }} placeholder={t("Nguyễn Văn A", "John Doe")} status={fieldState.error ? "error" : undefined} className="w-full rounded-md" />
                                    {fieldState.error && <span className="text-red-500 text-xs mt-1 block">{fieldState.error.message}</span>}
                                </>
                            )}
                        />
                    </div>
                    <div className="flex-1">
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            <span style={{ color: 'red', marginRight: '4px' }}>*</span>{t("Số điện thoại", "Phone number")}
                        </label>
                        <Controller
                            name="phone"
                            control={control}
                            rules={{ required: t("Vui lòng nhập SĐT", "Please enter phone number") }}
                            render={({ field, fieldState }) => (
                                <>
                                    <Input {...field} style={{ height: 32 }} placeholder="09xxxxxxx" status={fieldState.error ? "error" : undefined} className="w-full rounded-md" />
                                    {fieldState.error && <span className="text-red-500 text-xs mt-1 block">{fieldState.error.message}</span>}
                                </>
                            )}
                        />
                    </div>
                </div>
                {/* Email */}
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                        <span style={{ color: 'red', marginRight: '4px' }}>*</span>Email
                    </label>
                    <Controller
                        name="email"
                        control={control}
                        rules={{
                            required: t("Vui lòng nhập email", "Please enter email"),
                            pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: t("Email không hợp lệ", "Invalid email") }
                        }}
                        render={({ field, fieldState }) => (
                            <>
                                <Input {...field} style={{ height: 32 }} type="email" disabled={isEdit} placeholder="email@example.com" status={fieldState.error ? "error" : undefined} className="w-full rounded-md" />
                                {fieldState.error && <span className="text-red-500 text-xs mt-1 block">{fieldState.error.message}</span>}
                            </>
                        )}
                    />
                </div>
                {/* Giới tính & Ngày sinh */}
                <div className="flex gap-4">
                    <div className="flex-1">
                        <label className="block text-sm font-medium text-gray-700 mb-1">{t("Giới tính", "Gender")}</label>
                        <Controller
                            name="gender"
                            control={control}
                            render={({ field }) => (
                                <Select {...field} style={{ height: 32 }} placeholder={t("Chọn giới tính", "Select gender")} className="w-full" options={GENDER_OPTIONS} allowClear />
                            )}
                        />
                    </div>
                    <div className="flex-1">
                        <label className="block text-sm font-medium text-gray-700 mb-1">{t("Ngày sinh", "Date of birth")}</label>
                        <Controller
                            name="dateOfBirth"
                            control={control}
                            render={({ field }) => (
                                <DatePicker
                                    className="w-full rounded-md"
                                    style={{ height: 32 }}
                                    placeholder={t("Chọn ngày sinh", "Select date of birth")}
                                    disabledDate={(current) => current && current > dayjs().endOf('day')}
                                    value={field.value ? dayjs(field.value) : null}
                                    onChange={(date) => field.onChange(date ? date.format("YYYY-MM-DD") : undefined)}
                                    format="DD/MM/YYYY"
                                />
                            )}
                        />
                    </div>
                </div>
                {/* Trạng thái */}
                <div className="flex gap-4">
                    <div className="flex-1">
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            <span style={{ color: 'red', marginRight: '4px' }}>*</span>{t("Trạng thái", "Status")}
                        </label>
                        <Controller
                            name="status"
                            control={control}
                            rules={{ required: t("Vui lòng chọn trạng thái", "Please select a status") }}
                            render={({ field, fieldState }) => (
                                <>
                                    <Select {...field} style={{ height: 32 }} className="w-full" status={fieldState.error ? "error" : undefined} options={STATUS_OPTIONS} />
                                    {fieldState.error && <span className="text-red-500 text-xs mt-1 block">{fieldState.error.message}</span>}
                                </>
                            )}
                        />
                    </div>
                </div>
                <div className="flex justify-end gap-2 pt-4 border-t border-gray-100 mt-2">
                    <Button onClick={onCancel} className="h-10 px-4 rounded-md">{t("Hủy bỏ", "Cancel")}</Button>
                    <Button type="primary" htmlType="submit" loading={isSubmitting} className="h-10 px-6 font-medium rounded-md">
                        {isEdit ? t("Cập nhật", "Update") : t("Thêm người dùng", "Add user")}
                    </Button>
                </div>
            </form>
        </Modal>
    );
}