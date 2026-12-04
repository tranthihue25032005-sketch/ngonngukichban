import { Drawer, Descriptions, Avatar, Tag, Space, Typography } from "antd";
import type { IUser } from "../../types/user";
import {
  USER_ROLE_CUSTOMER,
  USER_ROLE_BARBER,
  USER_ROLE_RECEPTIONIST,
  USER_ROLE_ADMIN,
  USER_STATUS_ACTIVE,
  USER_STATUS_BLOCKED,
} from "../../lib/constants";
import dayjs from "dayjs";
import { useLanguage } from "../../contexts/LanguageContext";

const { Title } = Typography;

const ROLE_COLOR: Record<string, string> = {
  [USER_ROLE_CUSTOMER]: "blue",
  [USER_ROLE_BARBER]: "purple",
  [USER_ROLE_RECEPTIONIST]: "cyan",
  [USER_ROLE_ADMIN]: "red",
};

const STATUS_COLOR: Record<string, string> = {
  [USER_STATUS_ACTIVE]: "green",
  [USER_STATUS_BLOCKED]: "red",
};

interface UserDetailDrawerProps {
  user: IUser | null;
  isOpen: boolean;
  onClose: () => void;
}

export default function UserDetailDrawer({ user, isOpen, onClose }: UserDetailDrawerProps) {
  const { t } = useLanguage();
  if (!user) return null;

  const ROLE_LABEL: Record<string, string> = {
    [USER_ROLE_CUSTOMER]: t("Khách hàng", "Customer"),
    [USER_ROLE_BARBER]: t("Thợ cắt", "Barber"),
    [USER_ROLE_RECEPTIONIST]: t("Lễ tân", "Receptionist"),
    [USER_ROLE_ADMIN]: t("Quản trị viên", "Administrator"),
  };

  const STATUS_LABEL: Record<string, string> = {
    [USER_STATUS_ACTIVE]: t("Hoạt động", "Active"),
    [USER_STATUS_BLOCKED]: t("Ngưng hoạt động", "Inactive"),
  };

  const GENDER_LABEL: Record<string, string> = {
    MALE: t("Nam", "Male"),
    FEMALE: t("Nữ", "Female"),
    OTHER: t("Khác", "Other"),
  };

  return (
    <Drawer
      title={t("Chi tiết người dùng", "User details")}
      placement="right"
      onClose={onClose}
      open={isOpen}
      width={480}
    >
      <div className="flex flex-col items-center mb-8 mt-4">
        <Avatar src={user.avatarUrl || user.avatar} size={100} className="mb-4 text-3xl bg-blue-100 text-blue-600">
          {(user.fullName || user.full_name)?.charAt(0).toUpperCase()}
        </Avatar>
        <Title level={4} className="!mb-1">
          {user.fullName || user.full_name}
        </Title>
        <Space className="mt-3">
          <Tag color={ROLE_COLOR[user.role]} className="m-0 text-sm py-1 px-3">
            {ROLE_LABEL[user.role] || t("Không xác định", "Unknown")}
          </Tag>
          <Tag color={STATUS_COLOR[user.status]} className="m-0 text-sm py-1 px-3">
            {STATUS_LABEL[user.status] || t("Không xác định", "Unknown")}
          </Tag>
        </Space>
      </div>

      <Descriptions title={t("Thông tin cá nhân", "Personal information")} column={1} bordered size="middle" className="mb-6">
        <Descriptions.Item label={t("Họ và tên", "Full name")}>{user.fullName || user.full_name}</Descriptions.Item>
        <Descriptions.Item label="Email">{user.email}</Descriptions.Item>
        <Descriptions.Item label={t("Số điện thoại", "Phone number")}>{user.phone}</Descriptions.Item>
        <Descriptions.Item label={t("Giới tính", "Gender")}>
          {user.gender ? GENDER_LABEL[user.gender.toUpperCase()] || user.gender : t("Chưa cập nhật", "Not updated")}
        </Descriptions.Item>
        <Descriptions.Item label={t("Ngày sinh", "Date of birth")}>
          {user.dateOfBirth || user.date_of_birth ? dayjs(user.dateOfBirth || user.date_of_birth).format("DD/MM/YYYY") : t("Chưa cập nhật", "Not updated")}
        </Descriptions.Item>
      </Descriptions>

      <Descriptions title={t("Thông tin hệ thống", "System information")} column={1} bordered size="middle">
        <Descriptions.Item label={t("ID Người dùng", "User ID")}>#{user.id}</Descriptions.Item>
        <Descriptions.Item label={t("Ngày tạo", "Created at")}>
          {user.createdAt || user.created_at ? dayjs(user.createdAt || user.created_at).format("DD/MM/YYYY HH:mm") : t("Không có dữ liệu", "No data")}
        </Descriptions.Item>
        <Descriptions.Item label={t("Cập nhật lần cuối", "Last updated")}>
          {user.updatedAt || user.updated_at ? dayjs(user.updatedAt || user.updated_at).format("DD/MM/YYYY HH:mm") : t("Không có dữ liệu", "No data")}
        </Descriptions.Item>
      </Descriptions>
    </Drawer>
  );
}
