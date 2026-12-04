import React from "react";
import { Modal, Descriptions, Tag, Typography } from "antd";
import dayjs from "dayjs";
import { formatVnd } from "../../../lib/helper";
import { useLanguage } from "../../../contexts/LanguageContext";

const { Text } = Typography;

interface SalaryDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  salary: any | null;
}

export default function SalaryDetailModal({ isOpen, onClose, salary }: SalaryDetailModalProps) {
  const { t } = useLanguage();
  if (!salary) return null;

  return (
    <Modal
      title={t("Chi tiết bảng lương", "Salary Details")}
      open={isOpen}
      onCancel={onClose}
      footer={null}
      destroyOnClose
      width={600}
    >
      <Descriptions bordered column={1} size="small" style={{ marginTop: 16 }}>
        <Descriptions.Item label={t("Mã nhân viên", "Employee ID")}>
          {salary.employee?.employee?.employeeCode || "N/A"}
        </Descriptions.Item>
        <Descriptions.Item label={t("Họ và tên", "Full name")}>
          <Text strong>{salary.employee?.fullName}</Text>
        </Descriptions.Item>
        <Descriptions.Item label={t("Số điện thoại", "Phone number")}>
          {salary.employee?.phone}
        </Descriptions.Item>
        <Descriptions.Item label={t("Tháng lương", "Salary month")}>
          <Text strong>{dayjs(salary.salaryMonth).format("MM/YYYY")}</Text>
        </Descriptions.Item>
        <Descriptions.Item label={t("Lương cơ bản", "Base salary")}>
          {formatVnd(Number(salary.basicSalary))}
        </Descriptions.Item>
        <Descriptions.Item label={t("Tiền thưởng", "Bonus")}>
          <Text type="success">+{formatVnd(Number(salary.bonus))}</Text>
        </Descriptions.Item>
        <Descriptions.Item label={t("Khấu trừ", "Deduction")}>
          <Text type="danger">-{formatVnd(Number(salary.deduction))}</Text>
        </Descriptions.Item>
        <Descriptions.Item label={t("Tổng nhận", "Net salary")}>
          <Text strong style={{ fontSize: "1.2em", color: "#1890ff" }}>
            {formatVnd(Number(salary.totalSalary))}
          </Text>
        </Descriptions.Item>
        <Descriptions.Item label={t("Trạng thái", "Status")}>
          {salary.status === "PAID" ? (
            <Tag color="success">{t("Đã thanh toán", "Paid")}</Tag>
          ) : (
            <Tag color="warning">{t("Chưa thanh toán", "Unpaid")}</Tag>
          )}
        </Descriptions.Item>
        {salary.status === "PAID" && salary.paidAt && (
          <Descriptions.Item label={t("Ngày thanh toán", "Payment date")}>
            {dayjs(salary.paidAt).format("DD/MM/YYYY HH:mm")}
          </Descriptions.Item>
        )}
      </Descriptions>
    </Modal>
  );
}
