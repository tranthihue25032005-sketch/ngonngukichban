import React, { useState } from "react";
import { Table, Tag, Button, Space, DatePicker, Select, App, Tooltip, Popconfirm } from "antd";
import { EditOutlined, DeleteOutlined, DollarOutlined, PlusOutlined } from "@ant-design/icons";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import axiosClient from "../../../api/axiosClient";
import dayjs from "dayjs";
import { formatVnd } from "../../../lib/helper";
import SalaryModal from "./SalaryModal";
import SalaryDetailModal from "./SalaryDetailModal";
import * as XLSX from "xlsx";
import { EyeOutlined } from "@ant-design/icons";
import { useLanguage } from "../../../contexts/LanguageContext";

export default function SalaryListPage() {
  const { t } = useLanguage();
  const { message } = App.useApp();
  const queryClient = useQueryClient();

  const [selectedMonth, setSelectedMonth] = useState<any>(dayjs());
  const [selectedEmployee, setSelectedEmployee] = useState<string>("");
  const [selectedStatus, setSelectedStatus] = useState<string>("");

  const [isModalVisible, setIsModalVisible] = useState(false);
  const [editingSalary, setEditingSalary] = useState<any>(null);

  const [isDetailVisible, setIsDetailVisible] = useState(false);
  const [detailSalary, setDetailSalary] = useState<any>(null);

  // Fetch employees for filter
  const { data: employeesData } = useQuery({
    queryKey: ["adminEmployeesFilter"],
    queryFn: async () => {
      // Typically from users endpoint where role in [ADMIN, BARBER, RECEPTIONIST] or employees endpoint
      const res = await axiosClient.get("/employees?limit=100");
      return res.data.data.employees || []; // return array of employees
    },
  });

  const { data: salariesData, isLoading } = useQuery({
    queryKey: [
      "salaries",
      selectedMonth ? selectedMonth.format("YYYY-MM-01") : "",
      selectedEmployee,
      selectedStatus,
    ],
    queryFn: async () => {
      let url = "/employee-salaries?limit=1000";
      if (selectedMonth) url += `&salaryMonth=${selectedMonth.format("YYYY-MM-01")}`;
      if (selectedEmployee) url += `&employeeId=${selectedEmployee}`;
      if (selectedStatus) url += `&status=${selectedStatus}`;
      const res = await axiosClient.get(url);
      return res.data.data;
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      const res = await axiosClient.delete(`/employee-salaries/${id}`);
      return res.data;
    },
    onSuccess: () => {
      message.success(t("Xóa bảng lương thành công", "Salary deleted successfully"));
      queryClient.invalidateQueries({ queryKey: ["salaries"] });
    },
    onError: (error: any) => {
      message.error(error.response?.data?.message || t("Lỗi khi xóa bảng lương", "Failed to delete salary"));
    },
  });

  const payMutation = useMutation({
    mutationFn: async (id: number) => {
      const res = await axiosClient.patch(`/employee-salaries/${id}/pay`);
      return res.data;
    },
    onSuccess: () => {
      message.success(t("Đã thanh toán bảng lương", "Salary marked as paid"));
      queryClient.invalidateQueries({ queryKey: ["salaries"] });
    },
    onError: (error: any) => {
      message.error(error.response?.data?.message || t("Lỗi khi thanh toán bảng lương", "Failed to mark salary as paid"));
    },
  });

  const handleEdit = (record: any) => {
    setEditingSalary(record);
    setIsModalVisible(true);
  };

  const handleDelete = (id: number) => {
    deleteMutation.mutate(id);
  };

  const handlePay = (id: number) => {
    payMutation.mutate(id);
  };

  const handleModalClose = () => {
    setEditingSalary(null);
    setIsModalVisible(false);
  };

  const handleViewDetail = (record: any) => {
    setDetailSalary(record);
    setIsDetailVisible(true);
  };

  const exportToExcel = () => {
    if (!salariesData || salariesData.length === 0) {
      message.warning(t("Không có dữ liệu để xuất", "No data to export"));
      return;
    }

    const excelData = salariesData.map((item: any) => ({
      [t("Mã nhân viên", "Employee ID")]: item.employee?.employee?.employeeCode || "",
      [t("Họ và tên", "Full Name")]: item.employee?.fullName || "",
      [t("Tháng lương", "Salary Month")]: dayjs(item.salaryMonth).format("MM/YYYY"),
      [t("Lương cơ bản", "Base Salary")]: Number(item.basicSalary),
      [t("Thưởng", "Bonus")]: Number(item.bonus),
      [t("Khấu trừ", "Deduction")]: Number(item.deduction),
      [t("Tổng nhận", "Net Salary")]: Number(item.totalSalary),
      [t("Trạng thái", "Status")]: item.status === "PAID" ? t("Đã thanh toán", "Paid") : t("Chưa thanh toán", "Unpaid"),
      [t("Ngày thanh toán", "Payment Date")]: item.paidAt ? dayjs(item.paidAt).format("DD/MM/YYYY HH:mm") : "",
    }));

    const worksheet = XLSX.utils.json_to_sheet(excelData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, t("BangLuong", "Payroll"));
    XLSX.writeFile(workbook, `${t("BangLuong", "Payroll")}_${dayjs().format("YYYYMMDD")}.xlsx`);
  };

  const columns = [
    {
      title: t("Nhân viên", "Employee"),
      key: "employee",
      render: (_: any, record: any) => (
        <div>
          <div style={{ fontWeight: 600 }}>{record.employee?.fullName}</div>
          <div style={{ fontSize: 12, color: "gray" }}>{record.employee?.phone}</div>
        </div>
      ),
    },
    {
      title: t("Tháng", "Month"),
      dataIndex: "salaryMonth",
      key: "salaryMonth",
      render: (val: string) => dayjs(val).format("MM/YYYY"),
    },
    {
      title: t("Lương cơ bản", "Base salary"),
      dataIndex: "basicSalary",
      key: "basicSalary",
      render: (val: number) => formatVnd(Number(val)),
    },
    {
      title: t("Thưởng", "Bonus"),
      dataIndex: "bonus",
      key: "bonus",
      render: (val: number) => <span style={{ color: "#52c41a" }}>+{formatVnd(Number(val))}</span>,
    },
    {
      title: t("Khấu trừ", "Deduction"),
      dataIndex: "deduction",
      key: "deduction",
      render: (val: number) => <span style={{ color: "#f5222d" }}>-{formatVnd(Number(val))}</span>,
    },
    {
      title: t("Tổng lương", "Total salary"),
      dataIndex: "totalSalary",
      key: "totalSalary",
      render: (val: number) => (
        <span style={{ fontWeight: "bold", fontSize: "1.1em", color: "#1890ff" }}>
          {formatVnd(Number(val))}
        </span>
      ),
    },
    {
      title: t("Trạng thái", "Status"),
      dataIndex: "status",
      key: "status",
      render: (status: string) => {
        if (status === "PAID") return <Tag color="success">{t("Đã thanh toán", "Paid")}</Tag>;
        return <Tag color="warning">{t("Chưa thanh toán", "Unpaid")}</Tag>;
      },
    },
    {
      title: t("Thao tác", "Actions"),
      key: "action",
      render: (_: any, record: any) => (
        <Space size="middle">
          {record.status === "UNPAID" && (
            <Tooltip title={t("Thanh toán", "Mark as paid")}>
              <Popconfirm
                title={t("Xác nhận thanh toán?", "Confirm payment?")}
                description={t("Bạn có chắc chắn muốn đánh dấu đã thanh toán lương này?", "Are you sure you want to mark this salary as paid?")}
                onConfirm={() => handlePay(record.id)}
                okText={t("Đồng ý", "Confirm")}
                cancelText={t("Hủy", "Cancel")}
              >
                <Button type="primary" icon={<DollarOutlined />} style={{ backgroundColor: "#52c41a" }} />
              </Popconfirm>
            </Tooltip>
          )}

          <Tooltip title={t("Xem chi tiết", "View details")}>
            <Button
              type="primary"
              ghost
              icon={<EyeOutlined />}
              onClick={() => handleViewDetail(record)}
            />
          </Tooltip>

          {record.status === "UNPAID" && (
            <Tooltip title={t("Sửa", "Edit")}>
              <Button
                type="default"
                icon={<EditOutlined />}
                onClick={() => handleEdit(record)}
              />
            </Tooltip>
          )}

          {record.status === "UNPAID" && (
            <Tooltip title={t("Xóa", "Delete")}>
              <Popconfirm
                title={t("Bạn có chắc muốn xóa bảng lương này?", "Are you sure you want to delete this salary record?")}
                onConfirm={() => handleDelete(record.id)}
                okText={t("Xóa", "Delete")}
                cancelText={t("Hủy", "Cancel")}
              >
                <Button danger icon={<DeleteOutlined />} />
              </Popconfirm>
            </Tooltip>
          )}
        </Space>
      ),
    },
  ];

  return (
    <div style={{ padding: "24px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "16px" }}>
        <h2>{t("Quản lý lương nhân viên", "Employee Salary Management")}</h2>
        <Space>
          <Button onClick={exportToExcel}>{t("Xuất Excel", "Export Excel")}</Button>
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={() => {
              setEditingSalary(null);
              setIsModalVisible(true);
            }}
          >
            {t("Tạo bảng lương", "Create salary")}
          </Button>
        </Space>
      </div>

      <div style={{ marginBottom: 16 }}>
        <Space wrap>
          <DatePicker
            picker="month"
            value={selectedMonth}
            onChange={(val) => setSelectedMonth(val)}
            placeholder={t("Chọn tháng", "Select month")}
            style={{ width: 150 }}
            format="MM/YYYY"
          />
          <Select
            allowClear
            placeholder={t("Chọn nhân viên", "Select employee")}
            value={selectedEmployee || undefined}
            onChange={(val) => setSelectedEmployee(val || "")}
            style={{ width: 250 }}
            showSearch
            filterOption={(input, option) =>
              (option?.label ?? "").toString().toLowerCase().includes(input.toLowerCase())
            }
            options={employeesData?.map((emp: any) => ({
              label: emp.user?.fullName || emp.fullName, // Adjust depending on employee API structure
              value: emp.user?.id || emp.userId || emp.id,
            })) || []}
          />
          <Select
            allowClear
            placeholder={t("Tất cả trạng thái", "All statuses")}
            value={selectedStatus || undefined}
            onChange={(val) => setSelectedStatus(val || "")}
            style={{ width: 200 }}
          >
            <Select.Option value="UNPAID">{t("Chưa thanh toán (UNPAID)", "Unpaid")}</Select.Option>
            <Select.Option value="PAID">{t("Đã thanh toán (PAID)", "Paid")}</Select.Option>
          </Select>
        </Space>
      </div>

      <Table
        columns={columns}
        dataSource={salariesData}
        rowKey="id"
        loading={isLoading}
        pagination={{ pageSize: 10 }}
      />

      <SalaryModal
        isOpen={isModalVisible}
        onClose={handleModalClose}
        editingSalary={editingSalary}
      />

      <SalaryDetailModal
        isOpen={isDetailVisible}
        onClose={() => setIsDetailVisible(false)}
        salary={detailSalary}
      />
    </div>
  );
}
