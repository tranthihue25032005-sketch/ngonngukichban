import { useState } from "react";
import { Table, Button, Input, Select, Tag, Space, Modal, Tooltip } from "antd";
import { SearchOutlined, PlusOutlined, EditOutlined, StopOutlined, CheckCircleOutlined, ReloadOutlined } from "@ant-design/icons";
import dayjs from "dayjs";
import { useVouchers, useCreateVoucher, useUpdateVoucher, useUpdateVoucherStatus } from "../../../hooks/useVoucher";
import VoucherFormModal from "../../../components/admin/voucher/VoucherFormModal";
import type { IVoucher } from "../../../types/voucher";
import { useAuth } from "../../../contexts/AuthContext";
import { useLanguage } from "../../../contexts/LanguageContext";

const { Option } = Select;

export default function VoucherPage() {
  const { t } = useLanguage();
  const { user } = useAuth();
  const isAdmin = user?.role === "ADMIN";

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<string | undefined>(undefined);
  const [discountType, setDiscountType] = useState<string | undefined>(undefined);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingVoucher, setEditingVoucher] = useState<IVoucher | null>(null);

  const { data, isLoading } = useVouchers({
    page,
    limit,
    search,
    status,
    discountType,
  });

  const createMutation = useCreateVoucher();
  const updateMutation = useUpdateVoucher();
  const statusMutation = useUpdateVoucherStatus();

  const handleOpenCreateModal = () => {
    setEditingVoucher(null);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (record: IVoucher) => {
    setEditingVoucher(record);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingVoucher(null);
  };

  const handleSuccess = (values: Partial<IVoucher>) => {
    if (editingVoucher) {
      updateMutation.mutate(
        { id: editingVoucher.id, data: values },
        {
          onSuccess: () => {
            handleCloseModal();
          },
        }
      );
    } else {
      createMutation.mutate(values, {
        onSuccess: () => {
          handleCloseModal();
        },
      });
    }
  };

  const handleToggleStatus = (record: IVoucher) => {
    const isExpired = record.endDate && dayjs(record.endDate).isBefore(dayjs());
    if (isExpired) return;

    const newStatus = record.status === "ACTIVE" ? "INACTIVE" : "ACTIVE";
    Modal.confirm({
      title: t("Xác nhận đổi trạng thái", "Confirm Status Change"),
      content: t(
        `Bạn có chắc chắn muốn ${newStatus === "ACTIVE" ? "kích hoạt" : "ngừng hoạt động"} voucher ${record.code}?`,
        `Are you sure you want to ${newStatus === "ACTIVE" ? "activate" : "deactivate"} voucher ${record.code}?`
      ),
      okText: t("Đồng ý", "Confirm"),
      cancelText: t("Hủy", "Cancel"),
      onOk: () => {
        statusMutation.mutate({ id: record.id, status: newStatus });
      },
    });
  };

  const columns = [
    {
      title: t("Mã", "Code"),
      dataIndex: "code",
      key: "code",
      render: (text: string) => <strong>{text}</strong>,
    },
    {
      title: t("Tên Voucher", "Voucher Name"),
      dataIndex: "name",
      key: "name",
    },
    {
      title: t("Loại / Giảm", "Type / Discount"),
      key: "discount",
      render: (_: any, record: IVoucher) => (
        <span>
          {record.discountType === "PERCENT" ? (
            <Tag color="blue">{record.discountValue}%</Tag>
          ) : (
            <Tag color="green">{record.discountValue.toLocaleString()}đ</Tag>
          )}
        </span>
      ),
    },
    {
      title: t("Số lượng / Đã dùng", "Quantity / Used"),
      key: "quantity",
      render: (_: any, record: IVoucher) => (
        <span>
          {record.quantity ? `${record.usedCount} / ${record.quantity}` : `${record.usedCount} / ∞`}
        </span>
      ),
    },
    {
      title: t("Hạn sử dụng", "Validity Period"),
      key: "date",
      render: (_: any, record: IVoucher) => (
        <span className="text-xs">
          {record.startDate ? dayjs(record.startDate).format("DD/MM/YY HH:mm") : "---"}
          <br />
          {record.endDate ? dayjs(record.endDate).format("DD/MM/YY HH:mm") : "---"}
        </span>
      ),
    },
    {
      title: t("Trạng thái", "Status"),
      key: "statusUI",
      render: (_: any, record: IVoucher) => {
        const isExpired = record.endDate && dayjs(record.endDate).isBefore(dayjs());
        const isOutOfStock = record.quantity !== null && record.quantity !== undefined && record.usedCount >= record.quantity;
        
        if (isExpired) return <Tag color="default">{t("Hết hạn", "Expired")}</Tag>;
        if (isOutOfStock) return <Tag color="orange">{t("Hết lượt", "Limit reached")}</Tag>;
        if (record.status === "INACTIVE") return <Tag color="error">{t("Ngừng hoạt động", "Inactive")}</Tag>;
        
        return <Tag color="success">{t("Đang hoạt động", "Active")}</Tag>;
      },
    },
    {
      title: t("Thao tác", "Actions"),
      key: "action",
      render: (_: any, record: IVoucher) => {
        const isExpired = record.endDate && dayjs(record.endDate).isBefore(dayjs());
        
        return (
          <Space>
            {isAdmin ? (
              <>
                <Tooltip title={t("Chỉnh sửa", "Edit")}>
                  <Button
                    type="text"
                    icon={<EditOutlined className="text-blue-500" />}
                    onClick={() => handleOpenEditModal(record)}
                  />
                </Tooltip>
                {!isExpired && (
                  <Tooltip title={record.status === "ACTIVE" ? t("Ngừng hoạt động", "Deactivate") : t("Kích hoạt", "Activate")}>
                    <Button
                      type="text"
                      icon={
                        record.status === "ACTIVE" ? (
                          <StopOutlined className="text-red-500" />
                        ) : (
                          <CheckCircleOutlined className="text-green-500" />
                        )
                      }
                      onClick={() => handleToggleStatus(record)}
                    />
                  </Tooltip>
                )}
              </>
            ) : (
              <Button type="link" size="small" onClick={() => handleOpenEditModal(record)}>
                {t("Xem", "View")}
              </Button>
            )}
          </Space>
        );
      },
    },
  ];

  return (
    <>
      <div className="row my-2">
        <div className="col-12">
          <div className="d-flex align-items-center justify-content-between ">
            <div>
              <h2 className="fw-semibold mb-1">{t("Quản lý Voucher", "Voucher Management")}</h2>
              <p className="text-muted mb-0">{t("Quản lý danh sách và trạng thái voucher", "Manage voucher list and statuses")}</p>
            </div>
            {isAdmin && (
              <Button
                type="primary"
                icon={<PlusOutlined />}
                onClick={handleOpenCreateModal}
              >
                {t("Thêm Voucher", "Add Voucher")}
              </Button>
            )}
          </div>
        </div>
      </div>

      <div className="row mt-4">
        <div className="col-lg-12">
          <div className="card w-100 position-relative overflow-hidden">
            <div className="card-body p-4">
              <div className="d-flex flex-wrap gap-3 mb-4 align-items-center">
                <Input
                  placeholder={t("Tìm kiếm mã hoặc tên...", "Search by code or name...")}
                  prefix={<SearchOutlined />}
                  style={{ width: 250 }}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  allowClear
                />
                <Select
                  placeholder={t("Trạng thái", "Status")}
                  style={{ width: 150 }}
                  allowClear
                  value={status}
                  onChange={setStatus}
                >
                  <Option value="ACTIVE">{t("Đang hoạt động", "Active")}</Option>
                  <Option value="INACTIVE">{t("Ngừng hoạt động", "Inactive")}</Option>
                  <Option value="EXPIRED">{t("Đã hết hạn", "Expired")}</Option>
                </Select>
                <Select
                  placeholder={t("Loại giảm giá", "Discount type")}
                  style={{ width: 150 }}
                  allowClear
                  value={discountType}
                  onChange={setDiscountType}
                >
                  <Option value="PERCENT">{t("Phần trăm", "Percentage")}</Option>
                  <Option value="FIXED">{t("Cố định", "Fixed amount")}</Option>
                </Select>
                <Button 
                  icon={<ReloadOutlined />} 
                  onClick={() => {
                    setSearch("");
                    setStatus(undefined);
                    setDiscountType(undefined);
                    setPage(1);
                  }}
                >
                  {t("Đặt lại", "Reset")}
                </Button>
              </div>

              <Table
                columns={columns}
                dataSource={data?.vouchers || []}
                rowKey="id"
                loading={isLoading}
                pagination={{
                  current: page,
                  pageSize: limit,
                  total: data?.totalItems || 0,
                  onChange: (p, s) => {
                    setPage(p);
                    setLimit(s);
                  },
                }}
                scroll={{ x: 800 }}
              />
            </div>
          </div>
        </div>
      </div>

      <VoucherFormModal
        open={isModalOpen}
        onCancel={handleCloseModal}
        onSuccess={handleSuccess}
        initialData={editingVoucher}
        loading={createMutation.isPending || updateMutation.isPending}
      />
    </>
  );
}
