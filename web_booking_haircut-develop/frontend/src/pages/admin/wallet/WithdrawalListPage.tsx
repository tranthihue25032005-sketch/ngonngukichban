import React, { useState } from "react";
import { Table, Tag, Button, Modal, App, Space, Input, Select, Tooltip, Form } from "antd";
import { CheckCircleOutlined, CloseCircleOutlined, SearchOutlined } from "@ant-design/icons";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import axiosClient from "../../../api/axiosClient";
import dayjs from "dayjs";
import { formatVnd } from "../../../lib/helper";
import { useLanguage } from "../../../contexts/LanguageContext";

export default function WithdrawalListPage() {
  const { t } = useLanguage();
  const { message } = App.useApp();
  const queryClient = useQueryClient();
  const [searchText, setSearchText] = useState("");
  const [statusFilter, setStatusFilter] = useState("PENDING");

  const [isRejectModalOpen, setIsRejectModalOpen] = useState(false);
  const [rejectId, setRejectId] = useState<number | null>(null);
  const [rejectForm] = Form.useForm();

  const { data, isLoading } = useQuery({
    queryKey: ["withdrawalRequests", statusFilter],
    queryFn: async () => {
      let url = "/wallet/withdrawals";
      if (statusFilter) url += `?status=${statusFilter}`;
      const res = await axiosClient.get(url);
      return res.data.data;
    },
  });

  const approveMutation = useMutation({
    mutationFn: async (id: number) => {
      const res = await axiosClient.put(`/wallet/withdrawals/${id}/approve`);
      return res.data;
    },
    onSuccess: () => {
      message.success(t("Đã duyệt yêu cầu rút tiền thành công!", "Withdrawal request approved successfully!"));
      queryClient.invalidateQueries({ queryKey: ["withdrawalRequests"] });
    },
    onError: (error: any) => {
      message.error(error.response?.data?.message || t("Lỗi khi duyệt yêu cầu", "Failed to approve request"));
    },
  });

  const rejectMutation = useMutation({
    mutationFn: async ({ id, note }: { id: number; note: string }) => {
      const res = await axiosClient.put(`/wallet/withdrawals/${id}/reject`, { adminNote: note });
      return res.data;
    },
    onSuccess: () => {
      message.success(t("Đã từ chối yêu cầu rút tiền!", "Withdrawal request rejected!"));
      setIsRejectModalOpen(false);
      rejectForm.resetFields();
      queryClient.invalidateQueries({ queryKey: ["withdrawalRequests"] });
    },
    onError: (error: any) => {
      message.error(error.response?.data?.message || t("Lỗi khi từ chối yêu cầu", "Failed to reject request"));
    },
  });

  const handleApprove = (id: number) => {
    Modal.confirm({
      title: t('Xác nhận Đã chuyển khoản', 'Confirm Bank Transfer'),
      content: t('Bạn xác nhận đã chuyển khoản số tiền này cho khách hàng? Hành động này không thể hoàn tác.', 'Do you confirm that you have transferred this amount to the customer? This action cannot be undone.'),
      okText: t('Xác nhận', 'Confirm'),
      cancelText: t('Hủy', 'Cancel'),
      onOk: () => approveMutation.mutate(id),
    });
  };

  const handleRejectClick = (id: number) => {
    setRejectId(id);
    setIsRejectModalOpen(true);
  };

  const handleRejectSubmit = (values: any) => {
    if (rejectId) {
      rejectMutation.mutate({ id: rejectId, note: values.note });
    }
  };

  const columns = [
    {
      title: "ID",
      dataIndex: "id",
      key: "id",
      width: 80,
    },
    {
      title: t("Khách hàng", "Customer"),
      key: "customer",
      render: (_: any, record: any) => (
        <div>
          <div style={{ fontWeight: 600 }}>{record.wallet?.customer?.fullName || t('Khách hàng', 'Customer')}</div>
          <div style={{ fontSize: 12, color: 'gray' }}>{record.wallet?.customer?.phone}</div>
        </div>
      ),
    },
    {
      title: t("Số tiền rút", "Withdrawal amount"),
      dataIndex: "amount",
      key: "amount",
      render: (amount: number) => (
        <span style={{ fontWeight: 600, color: "#f5222d" }}>
          {formatVnd(Number(amount))}
        </span>
      ),
    },
    {
      title: t("Thông tin ngân hàng", "Bank details"),
      key: "bankInfo",
      render: (_: any, record: any) => {
        if (!record.bankInfo) return <span>-</span>;
        
        let info = record.bankInfo;
        if (typeof info === 'string') {
          try {
            info = JSON.parse(info);
          } catch {
            return <span>{info}</span>;
          }
        }
        
        if (typeof info === 'object') {
          return (
            <div>
              <div><strong>{t("NH:", "Bank:")}</strong> {info.bankName}</div>
              <div><strong>{t("STK:", "Acct No:")}</strong> {info.accountNumber}</div>
              <div><strong>{t("Tên:", "Name:")}</strong> {info.accountName}</div>
            </div>
          );
        }
        
        return <span>-</span>;
      },
    },
    {
      title: t("Trạng thái", "Status"),
      dataIndex: "status",
      key: "status",
      render: (status: string) => {
        switch (status) {
          case "PENDING":
            return <Tag color="warning">{t("Đang chờ", "Pending")}</Tag>;
          case "COMPLETED":
            return <Tag color="success">{t("Đã hoàn thành", "Completed")}</Tag>;
          case "REJECTED":
            return <Tag color="error">{t("Đã từ chối", "Rejected")}</Tag>;
          default:
            return <Tag>{status}</Tag>;
        }
      },
    },
    {
      title: t("Ngày yêu cầu", "Requested at"),
      dataIndex: "createdAt",
      key: "createdAt",
      render: (date: string) => dayjs(date).format("DD/MM/YYYY HH:mm"),
    },
    {
      title: t("Thao tác", "Actions"),
      key: "action",
      render: (_: any, record: any) => (
        <Space size="middle">
          {record.status === "PENDING" && (
            <>
              <Tooltip title={t("Duyệt yêu cầu", "Approve request")}>
                <Button 
                  type="primary" 
                  icon={<CheckCircleOutlined />} 
                  onClick={() => handleApprove(record.id)}
                  loading={approveMutation.isPending}
                />
              </Tooltip>
              <Tooltip title={t("Từ chối yêu cầu", "Reject request")}>
                <Button 
                  danger 
                  icon={<CloseCircleOutlined />} 
                  onClick={() => handleRejectClick(record.id)}
                />
              </Tooltip>
            </>
          )}
        </Space>
      ),
    },
  ];

  const filteredData = data?.filter((item: any) => 
    item.wallet?.customer?.fullName?.toLowerCase().includes(searchText.toLowerCase()) ||
    item.wallet?.customer?.phone?.includes(searchText)
  );

  return (
    <div style={{ padding: "24px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "16px" }}>
        <h2>{t("Yêu cầu rút tiền", "Withdrawal Requests")}</h2>
        <Space>
          <Input 
            placeholder={t("Tìm theo tên, SĐT khách...", "Search by customer name or phone...")} 
            prefix={<SearchOutlined />} 
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            style={{ width: 250 }}
          />
          <Select 
            value={statusFilter} 
            onChange={setStatusFilter}
            style={{ width: 150 }}
          >
            <Select.Option value="">{t("Tất cả trạng thái", "All statuses")}</Select.Option>
            <Select.Option value="PENDING">{t("Đang chờ (PENDING)", "Pending")}</Select.Option>
            <Select.Option value="COMPLETED">{t("Đã hoàn thành", "Completed")}</Select.Option>
            <Select.Option value="REJECTED">{t("Đã từ chối", "Rejected")}</Select.Option>
          </Select>
        </Space>
      </div>

      <Table 
        columns={columns} 
        dataSource={filteredData} 
        rowKey="id" 
        loading={isLoading}
        pagination={{ pageSize: 10 }}
        locale={{ emptyText: t("Không có yêu cầu", "No requests") }}
      />

      <Modal
        title={t("Từ chối yêu cầu rút tiền", "Reject Withdrawal Request")}
        open={isRejectModalOpen}
        onCancel={() => setIsRejectModalOpen(false)}
        footer={null}
      >
        <Form
          form={rejectForm}
          layout="vertical"
          onFinish={handleRejectSubmit}
        >
          <Form.Item
            name="note"
            label={t("Lý do từ chối", "Rejection reason")}
            rules={[{ required: true, message: t("Vui lòng nhập lý do từ chối!", "Please enter a rejection reason!") }]}
          >
            <Input.TextArea rows={4} placeholder={t("Ví dụ: Tên tài khoản không khớp, Khách hàng yêu cầu hủy...", "e.g. Account name does not match, Customer requested cancellation...")} />
          </Form.Item>
          
          <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px" }}>
            <Button onClick={() => setIsRejectModalOpen(false)}>{t("Hủy", "Cancel")}</Button>
            <Button type="primary" danger htmlType="submit" loading={rejectMutation.isPending}>
              {t("Xác nhận từ chối", "Confirm rejection")}
            </Button>
          </div>
        </Form>
      </Modal>
    </div>
  );
}
