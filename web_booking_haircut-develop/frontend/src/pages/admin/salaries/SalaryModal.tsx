import React, { useEffect, useState } from "react";
import { Modal, Form, InputNumber, Select, DatePicker, App, Row, Col, Typography } from "antd";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import axiosClient from "../../../api/axiosClient";
import dayjs from "dayjs";
import { formatVnd } from "../../../lib/helper";
import { useLanguage } from "../../../contexts/LanguageContext";

const { Text } = Typography;

interface SalaryModalProps {
  isOpen: boolean;
  onClose: () => void;
  editingSalary: any | null;
}

export default function SalaryModal({ isOpen, onClose, editingSalary }: SalaryModalProps) {
  const { t } = useLanguage();
  const [form] = Form.useForm();
  const { message } = App.useApp();
  const queryClient = useQueryClient();

  // state for live calculation preview
  const [liveTotal, setLiveTotal] = useState<number>(0);

  const { data: employeesData, isLoading: isLoadingEmployees } = useQuery({
    queryKey: ["adminEmployeesFilter"],
    queryFn: async () => {
      const res = await axiosClient.get("/employees?limit=100");
      return res.data.data.employees || [];
    },
  });

  const isEditing = !!editingSalary;

  useEffect(() => {
    if (isOpen) {
      if (isEditing) {
        form.setFieldsValue({
          employeeId: editingSalary.employeeId,
          salaryMonth: dayjs(editingSalary.salaryMonth),
          basicSalary: Number(editingSalary.basicSalary),
          bonus: Number(editingSalary.bonus),
          deduction: Number(editingSalary.deduction),
        });
        setLiveTotal(Number(editingSalary.totalSalary));
      } else {
        form.resetFields();
        form.setFieldsValue({
          salaryMonth: dayjs(),
          basicSalary: 0,
          bonus: 0,
          deduction: 0,
        });
        setLiveTotal(0);
      }
    }
  }, [isOpen, editingSalary, form, isEditing]);

  const onValuesChange = (changedValues: any, allValues: any) => {
    const basic = allValues.basicSalary || 0;
    const bonus = allValues.bonus || 0;
    const deduction = allValues.deduction || 0;
    setLiveTotal(basic + bonus - deduction);
  };

  const mutation = useMutation({
    mutationFn: async (values: any) => {
      const payload = {
        ...values,
        salaryMonth: values.salaryMonth.format("YYYY-MM-01"),
      };

      if (isEditing) {
        const res = await axiosClient.put(`/employee-salaries/${editingSalary.id}`, payload);
        return res.data;
      } else {
        const res = await axiosClient.post("/employee-salaries", payload);
        return res.data;
      }
    },
    onSuccess: () => {
      message.success(isEditing ? t("Cập nhật bảng lương thành công!", "Salary updated successfully!") : t("Tạo bảng lương thành công!", "Salary created successfully!"));
      queryClient.invalidateQueries({ queryKey: ["salaries"] });
      onClose();
    },
    onError: (error: any) => {
      message.error(error.response?.data?.message || t("Đã xảy ra lỗi", "An error occurred"));
    },
  });

  const handleSubmit = (values: any) => {
    mutation.mutate(values);
  };

  return (
    <Modal
      title={isEditing ? t("Chỉnh sửa bảng lương", "Edit Salary") : t("Tạo bảng lương mới", "Create New Salary")}
      open={isOpen}
      onCancel={onClose}
      onOk={() => form.submit()}
      okText={isEditing ? t("Lưu thay đổi", "Save changes") : t("Tạo mới", "Create")}
      cancelText={t("Hủy", "Cancel")}
      confirmLoading={mutation.isPending}
      width={600}
      destroyOnHidden
    >
      <Form
        form={form}
        layout="vertical"
        onFinish={handleSubmit}
        onValuesChange={onValuesChange}
        className="mt-4"
      >
        <Row gutter={16}>
          <Col span={12}>
            <Form.Item
              name="employeeId"
              label={t("Nhân viên", "Employee")}
              rules={[{ required: true, message: t("Vui lòng chọn nhân viên!", "Please select an employee!") }]}
            >
              <Select
                showSearch
                placeholder={t("Chọn nhân viên", "Select employee")}
                loading={isLoadingEmployees}
                filterOption={(input, option) =>
                  (option?.label ?? "").toString().toLowerCase().includes(input.toLowerCase())
                }
                options={employeesData?.map((emp: any) => ({
                  label: emp.user?.fullName || emp.fullName,
                  value: emp.user?.id || emp.userId || emp.id,
                })) || []}
              />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item
              name="salaryMonth"
              label={t("Tháng lương", "Salary month")}
              rules={[{ required: true, message: t("Vui lòng chọn tháng!", "Please select a month!") }]}
            >
              <DatePicker picker="month" format="MM/YYYY" style={{ width: "100%" }} />
            </Form.Item>
          </Col>
        </Row>

        <Form.Item
          name="basicSalary"
          label={t("Lương cơ bản", "Base salary")}
          rules={[
            { required: true, message: t("Vui lòng nhập lương cơ bản!", "Please enter base salary!") },
            { type: "number", min: 0, message: t("Lương không được âm", "Salary cannot be negative") },
          ]}
        >
          <InputNumber
            style={{ width: "100%" }}
            formatter={(value) => `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ",")}
            parser={(value) => value!.replace(/\$\s?|(,*)/g, "") as unknown as number}
            addonAfter={t("VNĐ", "VND")}
            size="large"
          />
        </Form.Item>

        <Row gutter={16}>
          <Col span={12}>
            <Form.Item
              name="bonus"
              label={t("Tiền thưởng", "Bonus")}
              rules={[{ type: "number", min: 0, message: t("Không được âm", "Cannot be negative") }]}
            >
              <InputNumber
                style={{ width: "100%" }}
                formatter={(value) => `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ",")}
                parser={(value) => value!.replace(/\$\s?|(,*)/g, "") as unknown as number}
                addonAfter={t("VNĐ", "VND")}
              />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item
              name="deduction"
              label={t("Khấu trừ (Phạt/Tạm ứng)", "Deduction (Penalty/Advance)")}
              rules={[{ type: "number", min: 0, message: t("Không được âm", "Cannot be negative") }]}
            >
              <InputNumber
                style={{ width: "100%" }}
                formatter={(value) => `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ",")}
                parser={(value) => value!.replace(/\$\s?|(,*)/g, "") as unknown as number}
                addonAfter={t("VNĐ", "VND")}
              />
            </Form.Item>
          </Col>
        </Row>

        <div
          style={{
            marginTop: 16,
            padding: 16,
            backgroundColor: "#f0f5ff",
            border: "1px solid #adc6ff",
            borderRadius: 8,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <Text strong style={{ fontSize: 16 }}>{t("Tổng lương thực nhận:", "Net payable salary:")}</Text>
          <Text
            strong
            style={{
              fontSize: 20,
              color: liveTotal < 0 ? "#f5222d" : "#1890ff",
            }}
          >
            {formatVnd(liveTotal)}
          </Text>
        </div>
        {liveTotal < 0 && (
          <Text type="danger" style={{ display: "block", marginTop: 8 }}>
            {t("* Cảnh báo: Tổng lương đang nhỏ hơn 0", "* Warning: Total salary is less than 0")}
          </Text>
        )}
      </Form>
    </Modal>
  );
}
