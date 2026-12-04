import { useState, useMemo } from "react";
import {Table, Tag, Input, Select, Space, Button, Avatar, Switch, Modal,} from "antd";
import { EditOutlined, KeyOutlined } from "@ant-design/icons"
import type { ColumnsType } from "antd/es/table";
import { useUsers, useUpdateUserStatus, useCreateUser, useUpdateUser, useResetCustomerPassword } from "../../../hooks/useUsers";
import type { IUser } from "../../../types/user";
import type { UserFormValues } from "../../../types/user";
import UserFormModal from "../../../components/user/UserFormModal";
import UserDetailDrawer from "../../../components/user/UserDetailDrawer";
import {
  USER_ROLE_CUSTOMER,
  USER_STATUS_ACTIVE,
  USER_STATUS_BLOCKED,
} from "../../../lib/constants";
import { useLanguage } from "../../../contexts/LanguageContext";

const { Search } = Input;

const STATUS_COLOR: Record<string, string> = {
  [USER_STATUS_ACTIVE]: "green",
  [USER_STATUS_BLOCKED]: "red",
};

export default function UserListPage() {
  const { t } = useLanguage();

  const statusLabel = useMemo<Record<string, string>>(
    () => ({
      [USER_STATUS_ACTIVE]: t("Hoạt động", "Active"),
      [USER_STATUS_BLOCKED]: t("Ngưng hoạt động", "Inactive"),
    }),
    [t]
  );

  const statusOptions = useMemo(
    () =>
      (Object.keys(statusLabel) as IUser["status"][]).map((s) => ({
        value: s,
        label: statusLabel[s],
      })),
    [statusLabel]
  );
  const [pagination, setPagination] = useState({ page: 1, limit: 10 });
  const [searchText, setSearchText] = useState("");
  const [statusFilter, setStatusFilter] = useState<IUser["status"] | undefined>();
  
  const queryParams = useMemo(() => ({
    page: pagination.page,
    limit: pagination.limit,
    search: searchText || undefined,
    status: statusFilter || undefined,
    role: USER_ROLE_CUSTOMER
  }), [pagination, searchText, statusFilter]);

  const { data: usersData, isLoading } = useUsers(queryParams);
  const tableData = usersData?.data || [];
  const meta = usersData?.meta || { totalItems: 0, currentPage: 1, totalPages: 1, itemsPerPage: 10 };

  const [isOpen, setIsOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<IUser | null>(null);
  const [detailUser, setDetailUser] = useState<IUser | null>(null);

  const handleOpenEdit = (user: IUser) => {
    setSelectedUser(user);
    setIsOpen(true);
  };
  const handleClose = () => {
    setIsOpen(false);
    setSelectedUser(null);
  };
  const handleCloseIfNotSubmitting = () => {
    if (isSubmitting) return;
    handleClose();
  };

  // Mutations
  const createMutation = useCreateUser(handleClose);
  const updateMutation = useUpdateUser(handleClose);
  const updateStatus = useUpdateUserStatus();
  const resetPassword = useResetCustomerPassword();
  const isSubmitting = createMutation.isPending || updateMutation.isPending;

  const handleToggleStatus = (record: IUser, checked: boolean) => {
    const newStatus = checked ? USER_STATUS_ACTIVE : USER_STATUS_BLOCKED;
    updateStatus.mutate({ id: record.id, status: newStatus });
  };

  const handleFormSubmit = (values: UserFormValues) => {
    const now = new Date().toISOString();
    if (selectedUser) {
      updateMutation.mutate({ 
        id: selectedUser.id, 
        payload: { ...values, updated_at: now } 
      });
    } else {
      createMutation.mutate({
        ...values,
        // Mock default password cho việc tạo mới
        password: "default_password_123",
        created_at: now,
        updated_at: now,
      } as Omit<IUser, "id">);
    }
  };

  const handleResetPassword = (record: IUser) => {
    Modal.confirm({
      title: t("Xác nhận cấp lại mật khẩu", "Confirm Password Reset"),
      content: t(
        `Bạn có chắc chắn muốn tạo mật khẩu mới ngẫu nhiên cho khách hàng ${record.fullName || record.full_name}? Mật khẩu mới sẽ được gửi thẳng vào email của khách hàng.`,
        `Are you sure you want to generate a new random password for customer ${record.fullName || record.full_name}? The new password will be sent directly to the customer's email.`
      ),
      okText: t("Xác nhận", "Confirm"),
      cancelText: t("Hủy", "Cancel"),
      onOk: () => {
        resetPassword.mutate(record.id);
      },
    });
  };

  const columns: ColumnsType<IUser> = [
    {
      title: t("STT", "No."),
      key: "stt",
      width: 70,
      render: (_, __, index) => (pagination.page - 1) * pagination.limit + index + 1,
    },
    {
      title: t("Ảnh", "Avatar"),
      key: "avatar",
      width: 120,
      render: (_, record) => (
        <Avatar src={record.avatarUrl || record.avatar}>
          {(record.fullName || record.full_name)?.[0]}
        </Avatar>
      ),
    },
    {
      title: t("Họ tên", "Full Name"),
      dataIndex: "fullName",
      render: (name, record) => {
        const displayName = name || record.full_name;
        return <div className="fw-semibold">{displayName}</div>;
      },
    },
    { title: "Email", dataIndex: "email" },
    { title: t("SĐT", "Phone"), dataIndex: "phone" },
    {
      title: t("Trạng thái", "Status"),
      dataIndex: "status",
      render: (s: IUser["status"]) => (
        <Tag color={STATUS_COLOR[s]} className="m-0">
          {statusLabel[s]}
        </Tag>
      ),
    },
    {
      title: t("Khóa / Mở", "Lock / Unlock"),
      key: "lock",
      width: 100,
      align: "center",
      render: (_, record) => {
        const isActive = record.status === USER_STATUS_ACTIVE;
        const isSwitchLoading = updateStatus.isPending && updateStatus.variables?.id === record.id;
        return (
          <Switch
            checked={isActive}
            loading={isSwitchLoading}
            onClick={(checked, e) => e.stopPropagation()}
            onChange={(checked) => handleToggleStatus(record, checked)}
          />
        );
      },
    },
    {
      title: t("Hành động", "Actions"),
      width: 120,
      align: "center",
      render: (_, record) => (
        <Space size="small">
          <Button
            type="link"
            size="small"
            icon={<KeyOutlined />}
            title={t("Cấp lại mật khẩu", "Reset Password")}
            onClick={(e) => {
              e.stopPropagation();
              handleResetPassword(record);
            }}
            className="text-amber-500 hover:text-amber-600"
          />

          <Button
            type="link"
            size="small"
            icon={<EditOutlined />}
            title={t("Chỉnh sửa", "Edit")}
            onClick={(e) => {
              e.stopPropagation();
              handleOpenEdit(record);
            }}
            className="text-blue-600 hover:text-blue-800"
          />
        </Space>
      ),
    },
  ];

  return (
    <>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 my-4">
        <h1 className="fw-semibold">{t("Quản lý khách hàng", "Customer Management")}</h1>
      </div>
      <div className="card">
        <div className="card-body">
          <Space wrap style={{ marginBottom: 16 }} size={[12, 12]}>
            <Search
              placeholder={t("Tìm theo tên, email, SĐT...", "Search by name, email, phone...")}
              allowClear
              onChange={(e) => setSearchText(e.target.value)}
              style={{ width: 320 }}
            />
            <Select placeholder={t("Trạng thái", "Status")} allowClear style={{ width: 180 }} options={statusOptions} onChange={(v) => setStatusFilter(v)} />
            <Button onClick={() => { setSearchText(""); setStatusFilter(undefined); }}>
              {t("Đặt lại", "Reset")}
            </Button>
          </Space>
          <Table
            rowKey="id"
            columns={columns}
            dataSource={tableData}
            loading={isLoading}
            pagination={{
              current: pagination.page,
              pageSize: pagination.limit,
              total: meta.totalItems,
              showSizeChanger: true,
              showTotal: (total) =>
                t(
                  `Tổng ${total} khách hàng`,
                  `Total ${total} ${total === 1 ? "customer" : "customers"}`
                ),
              onChange: (page, limit) => setPagination({ page, limit }),
            }}
            scroll={{ x: 900 }}
            onRow={(record) => ({
              onClick: () => setDetailUser(record),
              className: "cursor-pointer hover:bg-gray-50",
            })}
          />
        </div>
      </div>

      <UserDetailDrawer
        isOpen={!!detailUser}
        user={detailUser}
        onClose={() => setDetailUser(null)}
      />

      <UserFormModal
        isOpen={isOpen}
        mode={selectedUser ? "edit" : "create"}
        initialValues={selectedUser}
        isSubmitting={isSubmitting}
        onCancel={handleCloseIfNotSubmitting}
        onSubmit={handleFormSubmit}
      />
    </>
  );
}