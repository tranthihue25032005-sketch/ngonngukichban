import { useState } from "react";
import { Button, Table, Space, Popconfirm, Tag } from "antd";
import { EditOutlined, StopOutlined, PlusOutlined, ReloadOutlined } from "@ant-design/icons";
import type { ColumnsType } from "antd/es/table";
import {
    useCreateServiceCategory,
    useServiceCategories,
    useDeleteServiceCategory,
    useUpdateServiceCategory
} from "../../../../hooks/useServiceCategory";
import CategoryFormModal from "../../../../components/service/CategoryFormModal";
import type { IServiceCategory, CategoryFormValues } from "../../../../types/service";
import { useLanguage } from "../../../../contexts/LanguageContext";

const formatDate = (iso?: string) => {
    if (!iso) return "—";
    const d = new Date(iso);
    return d.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" });
};

export default function ServiceCategoryListPage() {
    const { t } = useLanguage();
    const { data: categories = [], isLoading } = useServiceCategories();
    const [isOpen, setIsOpen] = useState(false);
    const [selectedCategory, setSelectedCategory] = useState<IServiceCategory | null>(null);

    const handleOpenCreate = () => {
        setSelectedCategory(null);
        setIsOpen(true);
    };

    const handleOpenEdit = (category: IServiceCategory) => {
        setSelectedCategory(category);
        setIsOpen(true);
    };

    const handleClose = () => {
        setIsOpen(false);
        setSelectedCategory(null);
    };

    const createMutation = useCreateServiceCategory(handleClose);
    const updateMutation = useUpdateServiceCategory(handleClose);
    const isSubmitting = createMutation.isPending || updateMutation.isPending;

    const handleCloseIfNotSubmitting = () => {
        if (isSubmitting) return;
        handleClose();
    };

    const deleteMutation = useDeleteServiceCategory();

    const handleDelete = (id: number) => {
        deleteMutation.mutate(id);
    };

    const handleSubmit = (values: CategoryFormValues) => {
        if (selectedCategory) {
            updateMutation.mutate({ id: selectedCategory.id, payload: values });
        } else {
            createMutation.mutate({ ...values, status: "ACTIVE" });
        }
    };

    const columns: ColumnsType<IServiceCategory> = [
        { title: t("STT", "No."), key: "stt", width: 80, align: "center", render: (_, __, index) => <span className="font-medium text-gray-500">{index + 1}</span> },
        { title: t("Tên danh mục", "Category Name"), dataIndex: "name", render: (name: string) => <strong className="text-gray-800">{name}</strong> },
        { title: t("Mô tả", "Description"), dataIndex: "description", ellipsis: true },
        { title: t("Ngày tạo", "Created At"), dataIndex: "created_at", width: 140, align: "center", render: formatDate },
        { 
            title: t("Trạng thái", "Status"), 
            dataIndex: "status",
            align: "center",
            width: 140,
            render: (status: string) => (
                <Tag color={status === "ACTIVE" ? "green" : "red"}>
                    {status === "ACTIVE" ? t("Hoạt động", "Active") : t("Ngừng hoạt động", "Inactive")}
                </Tag>
            )
        },
        {
            title: t("Hành động", "Actions"),
            key: "actions",
            width: 120,
            align: "center",
            render: (_, record) => (
                <Space size="middle">
                    <Button type="text" icon={<EditOutlined />} onClick={() => handleOpenEdit(record)} className="text-blue-600 hover:text-blue-800" />
                    {record.status !== "INACTIVE" ? (
                        <Popconfirm title={t("Bạn có chắc chắn muốn ngừng hoạt động danh mục này?", "Are you sure you want to deactivate this category?")} onConfirm={() => handleDelete(record.id)} okText={t("Ngừng hoạt động", "Deactivate")} cancelText={t("Hủy", "Cancel")} okButtonProps={{ danger: true }}>
                            <Button type="text" danger icon={<StopOutlined />} />
                        </Popconfirm>
                    ) : (
                        <Popconfirm title={t("Bạn có chắc chắn muốn kích hoạt lại danh mục này?", "Are you sure you want to reactivate this category?")} onConfirm={() => updateMutation.mutate({ id: record.id, payload: { status: "ACTIVE" } })} okText={t("Kích hoạt", "Activate")} cancelText={t("Hủy", "Cancel")} okButtonProps={{ type: "primary" }}>
                            <Button type="text" icon={<ReloadOutlined />} className="text-green-600 hover:text-green-800" />
                        </Popconfirm>
                    )}
                </Space>
            ),
        },
    ];

    return (
        <>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
                <div>
                    <h2 className="font-semibold text-xl text-gray-800 my-2">{t("Quản lý danh mục dịch vụ", "Service Category Management")}</h2>
                    <p className="text-gray-500 text-sm">{t("Phân loại các dịch vụ của tiệm theo nhóm", "Organize barbershop services into categories")}</p>
                </div>
                <Button type="primary" icon={<PlusOutlined />} onClick={handleOpenCreate} className="h-10 px-4 rounded-md">
                    {t("Thêm danh mục", "Add Category")}
                </Button>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
                <Table 
                    rowKey="id" 
                    loading={isLoading} 
                    columns={columns} 
                    dataSource={categories} 
                    pagination={{ pageSize: 10, showTotal: (total) => t(`Tổng ${total}`, `Total ${total}`) }} 
                    locale={{ emptyText: t("Chưa có danh mục nào", "No categories yet") }}
                />
            </div>

            <CategoryFormModal
                key={selectedCategory?.id ?? "new"}
                mode={selectedCategory ? "edit" : "create"}
                initialValues={selectedCategory}
                open={isOpen}
                submitting={isSubmitting}
                onCancel={handleCloseIfNotSubmitting}
                onSubmit={handleSubmit}
            />
        </>
    );
}