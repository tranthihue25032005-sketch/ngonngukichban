import { useState } from "react";
import { Table, Button, Select, Tag, Space, Popconfirm, Avatar, Rate, message, Typography, Progress } from "antd";
import { CheckOutlined, CloseOutlined, EyeOutlined, ReloadOutlined, UserOutlined } from "@ant-design/icons";
import dayjs from "dayjs";
import { useAdminReviews, useUpdateReviewStatus, useReviewSummary } from "../../../hooks/useReviews";
import ReviewDetailModal from "../../../components/admin/review/ReviewDetailModal";
import type { IReview } from "../../../types/review";
import { useLanguage } from "../../../contexts/LanguageContext";

const { Option } = Select;
const { Text } = Typography;

export default function ReviewListPage() {
  const { t } = useLanguage();
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [status, setStatus] = useState<string | undefined>(undefined);
  const [rating, setRating] = useState<number | undefined>(undefined);
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedReview, setSelectedReview] = useState<IReview | null>(null);

  const { data, isLoading } = useAdminReviews({
    page,
    limit,
    status,
    rating,
  });

  const { data: summary } = useReviewSummary();
  const updateMutation = useUpdateReviewStatus();

  const handleModerate = (id: number, newStatus: IReview["status"]) => {
    updateMutation.mutate(
      { id, status: newStatus },
      {
        onSuccess: (res: any) => {
          message.success(res?.message || t("Cập nhật thành công", "Updated successfully"));
        },
        onError: (err: any) => {
          message.error(err?.response?.data?.message || t("Cập nhật thất bại", "Update failed"));
        },
      }
    );
  };

  const handleOpenDetail = (review: IReview) => {
    setSelectedReview(review);
    setIsModalOpen(true);
  };

  const getStatusTag = (status: IReview["status"]) => {
    switch (status) {
      case "APPROVED":
        return <Tag color="green">{t("Đã duyệt", "Approved")}</Tag>;
      case "REJECTED":
        return <Tag color="red">{t("Từ chối", "Rejected")}</Tag>;
      default:
        return <Tag color="gold">{t("Chờ duyệt", "Pending")}</Tag>;
    }
  };

  const columns = [
    {
      title: t("Khách hàng", "Customer"),
      key: "customer",
      render: (_: any, record: IReview) => (
        <Space>
          <Avatar src={record.customer?.avatarUrl} icon={<UserOutlined />} />
          <div className="d-flex flex-column">
            <Text strong>{record.customer?.fullName || t("Khách vãng lai", "Walk-in Customer")}</Text>
            <Text type="secondary" className="fs-4">{record.customer?.phone}</Text>
          </div>
        </Space>
      ),
    },
    {
      title: t("Thợ cắt", "Barber"),
      key: "barber",
      render: (_: any, record: IReview) => record.barber?.employee?.user?.fullName || "N/A",
    },
    {
      title: t("Đánh giá", "Rating"),
      key: "rating",
      render: (_: any, record: IReview) => (
        <Space direction="vertical" size={0}>
          <Rate disabled defaultValue={record.barberRating} className="fs-6" />
          <Text type="secondary" ellipsis style={{ maxWidth: 200 }} title={record.comment}>
            {record.comment || <span className="fst-italic">{t("Không có bình luận", "No comment")}</span>}
          </Text>
        </Space>
      ),
    },
    {
      title: t("Ngày tạo", "Created At"),
      dataIndex: "createdAt",
      key: "createdAt",
      render: (text: string) => dayjs(text).format("DD/MM/YYYY HH:mm"),
    },
    {
      title: t("Trạng thái", "Status"),
      dataIndex: "status",
      key: "status",
      render: (status: IReview["status"]) => getStatusTag(status),
    },
    {
      title: t("Hành động", "Actions"),
      key: "action",
      render: (_: any, record: IReview) => (
        <Space>
          <Button
            type="link"
            size="small"
            icon={<EyeOutlined />}
            onClick={() => handleOpenDetail(record)}
          >
            {t("Chi tiết", "Details")}
          </Button>

          {(record.status === "PENDING" || record.status === "REJECTED") && (
            <Popconfirm
              title={t("Bạn chắc chắn muốn DUYỆT đánh giá này?", "Are you sure you want to APPROVE this review?")}
              onConfirm={() => handleModerate(record.id, "APPROVED")}
              okText={t("Duyệt", "Approve")}
              cancelText={t("Hủy", "Cancel")}
            >
              <Button type="link" size="small" className="text-success" icon={<CheckOutlined />}>
                {t("Duyệt", "Approve")}
              </Button>
            </Popconfirm>
          )}

          {record.status === "PENDING" && (
            <Popconfirm
              title={t("Bạn chắc chắn muốn TỪ CHỐI đánh giá này?", "Are you sure you want to REJECT this review?")}
              onConfirm={() => handleModerate(record.id, "REJECTED")}
              okText={t("Từ chối", "Reject")}
              cancelText={t("Hủy", "Cancel")}
            >
              <Button type="link" size="small" danger icon={<CloseOutlined />}>
                {t("Từ chối", "Reject")}
              </Button>
            </Popconfirm>
          )}
        </Space>
      ),
    },
  ];

  return (
    <>
      <div className="row my-2">
        <div className="col-12">
          <div className="d-flex align-items-center justify-content-between ">
            <div>
              <h2 className="fw-semibold mb-1">{t("Kiểm duyệt Đánh giá", "Review Moderation")}</h2>
              <p className="text-muted mb-0">{t("Quản lý và kiểm duyệt các đánh giá từ khách hàng", "Manage and moderate customer reviews")}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Thống kê tổng quan đánh giá */}
      <div className="row mt-4">
        <div className="col-lg-4 col-md-6 d-flex align-items-stretch mb-3">
          <div className="card w-100">
            <div className="card-body p-4">
              <p className="text-muted fw-semibold mb-2">{t("Điểm trung bình", "Average rating")}</p>
              <div className="d-flex align-items-center gap-3">
                <span style={{ fontSize: 46, fontWeight: 800, lineHeight: 1, letterSpacing: "-0.03em" }}>
                  {(summary?.average ?? 0).toFixed(1)}
                </span>
                <div>
                  <Rate disabled allowHalf value={summary?.average ?? 0} style={{ color: "#c8a15f", fontSize: 18 }} />
                  <div className="text-muted fs-3 mt-1">
                    {t(`${summary?.approved ?? 0} đánh giá đã duyệt`, `${summary?.approved ?? 0} approved reviews`)}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="col-lg-4 col-md-6 d-flex align-items-stretch mb-3">
          <div className="card w-100">
            <div className="card-body p-4">
              <p className="text-muted fw-semibold mb-3">{t("Theo trạng thái", "By status")}</p>
              <div className="d-flex flex-column gap-2">
                {[
                  { key: "PENDING", label: t("Chờ duyệt", "Pending"), value: summary?.pending ?? 0, color: "#c8a15f" },
                  { key: "APPROVED", label: t("Đã duyệt", "Approved"), value: summary?.approved ?? 0, color: "#13b98a" },
                  { key: "REJECTED", label: t("Từ chối", "Rejected"), value: summary?.rejected ?? 0, color: "#e5484d" },
                ].map((s) => (
                  <button
                    key={s.key}
                    type="button"
                    onClick={() => {
                      setStatus(status === s.key ? undefined : s.key);
                      setPage(1);
                    }}
                    className="d-flex align-items-center justify-content-between"
                    style={{
                      border: `1px solid ${status === s.key ? s.color : "rgba(20,24,34,0.08)"}`,
                      background: status === s.key ? `${s.color}1f` : "#fff",
                      borderRadius: 12,
                      padding: "8px 14px",
                      cursor: "pointer",
                    }}
                  >
                    <span className="d-flex align-items-center gap-2">
                      <i style={{ width: 9, height: 9, borderRadius: "50%", background: s.color, display: "inline-block" }} />
                      <span className="fw-semibold">{s.label}</span>
                    </span>
                    <strong style={{ fontSize: 18 }}>{s.value}</strong>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="col-lg-4 col-md-12 d-flex align-items-stretch mb-3">
          <div className="card w-100">
            <div className="card-body p-4">
              <p className="text-muted fw-semibold mb-3">{t("Phân bố số sao (đã duyệt)", "Star distribution (approved)")}</p>
              {[5, 4, 3, 2, 1].map((star) => {
                const count = Number(summary?.distribution?.[String(star)] ?? 0);
                const pct = summary?.ratedCount ? Math.round((count / summary.ratedCount) * 100) : 0;
                return (
                  <div
                    key={star}
                    className="d-flex align-items-center gap-2 mb-1"
                    style={{ cursor: "pointer", opacity: rating && rating !== star ? 0.45 : 1 }}
                    onClick={() => {
                      setRating(rating === star ? undefined : star);
                      setPage(1);
                    }}
                  >
                    <span style={{ width: 34, fontWeight: 600 }}>{star} ★</span>
                    <Progress percent={pct} showInfo={false} strokeColor="#c8a15f" size="small" style={{ flex: 1, margin: 0 }} />
                    <span style={{ width: 28, textAlign: "right" }} className="text-muted fs-3">{count}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <div className="row mt-4">
        <div className="col-lg-12">
          <div className="card w-100 position-relative overflow-hidden">
            <div className="card-body p-4">
              <div className="d-flex flex-wrap gap-3 mb-4 align-items-center">
                <Select
                  placeholder={t("Trạng thái", "Status")}
                  style={{ width: 150 }}
                  allowClear
                  value={status}
                  onChange={setStatus}
                >
                  <Option value="PENDING">{t("Chờ duyệt", "Pending")}</Option>
                  <Option value="APPROVED">{t("Đã duyệt", "Approved")}</Option>
                  <Option value="REJECTED">{t("Từ chối", "Rejected")}</Option>
                </Select>
                <Select
                  placeholder={t("Số sao (Rating)", "Star Rating")}
                  style={{ width: 150 }}
                  allowClear
                  value={rating}
                  onChange={setRating}
                >
                  {[5, 4, 3, 2, 1].map(num => (
                    <Option key={num} value={num}>
                      {t(`${num} sao`, num === 1 ? "1 star" : `${num} stars`)}
                    </Option>
                  ))}
                </Select>
                <Button 
                  icon={<ReloadOutlined />} 
                  onClick={() => {
                    setStatus(undefined);
                    setRating(undefined);
                    setPage(1);
                  }}
                >
                  {t("Đặt lại", "Reset")}
                </Button>
              </div>

              <Table
                columns={columns}
                dataSource={data?.reviews || []}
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
                scroll={{ x: 1000 }}
              />
            </div>
          </div>
        </div>
      </div>

      <ReviewDetailModal
        open={isModalOpen}
        onCancel={() => setIsModalOpen(false)}
        review={selectedReview}
      />
    </>
  );
}
