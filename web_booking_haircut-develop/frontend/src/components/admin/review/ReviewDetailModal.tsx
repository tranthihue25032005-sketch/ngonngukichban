import { Modal, Descriptions, Tag, Rate, Avatar, Typography, Divider, Space, Image } from "antd";
import { UserOutlined, ClockCircleOutlined, InfoCircleOutlined, EyeOutlined } from "@ant-design/icons";
import dayjs from "dayjs";
import type { IReview } from "../../../types/review";
import { useLanguage } from "../../../contexts/LanguageContext";

const { Text } = Typography;

interface ReviewDetailModalProps {
  open: boolean;
  onCancel: () => void;
  review: IReview | null;
}

export default function ReviewDetailModal({
  open,
  onCancel,
  review,
}: ReviewDetailModalProps) {
  const { t } = useLanguage();
  if (!review) return null;

  const getStatusColor = (status: IReview["status"]) => {
    switch (status) {
      case "APPROVED":
        return "green";
      case "REJECTED":
        return "red";
      default:
        return "gold";
    }
  };

  const getStatusText = (status: IReview["status"]) => {
    switch (status) {
      case "APPROVED":
        return t("Đã duyệt", "Approved");
      case "REJECTED":
        return t("Từ chối", "Rejected");
      default:
        return t("Chờ duyệt", "Pending");
    }
  };

  return (
    <Modal
      title={
        <div className="d-flex align-items-center gap-2">
          <InfoCircleOutlined className="text-primary" />
          <span>{t("Chi tiết đánh giá", "Review Details")}</span>
        </div>
      }
      open={open}
      onCancel={onCancel}
      footer={null}
      width={700}
      className="review-detail-modal"
    >
      <div className="p-2">
        <Descriptions column={2} bordered size="middle" className="mb-4">
          <Descriptions.Item label={t("Khách hàng", "Customer")} span={2}>
            <Space>
              <Avatar src={review.customer?.avatarUrl} icon={<UserOutlined />} />
              <Text strong>{review.customer?.fullName || t("Khách vãng lai", "Walk-in Customer")}</Text>
              <Text type="secondary">({review.customer?.phone})</Text>
            </Space>
          </Descriptions.Item>
          
          <Descriptions.Item label={t("Thợ (Barber)", "Barber")}>
            <Text strong>{review.barber?.employee?.user?.fullName}</Text>
          </Descriptions.Item>

          <Descriptions.Item label={t("Lịch hẹn", "Appointment")}>
            <Tag color="blue">{review.booking?.bookingCode}</Tag>
            <br />
            <Text type="secondary">
              <ClockCircleOutlined className="me-1" />
              {review.booking?.bookingDate ? dayjs(review.booking.bookingDate).format("DD/MM/YYYY") : ""}
            </Text>
          </Descriptions.Item>

          <Descriptions.Item label={t("Đánh giá thợ", "Barber Rating")} span={2}>
            <div className="d-flex align-items-center gap-2">
              <Rate disabled defaultValue={review.barberRating} />
              <Text type="secondary">({review.barberRating}/5)</Text>
            </div>
          </Descriptions.Item>
          
          <Descriptions.Item label={t("Trạng thái", "Status")} span={2}>
            <Tag color={getStatusColor(review.status)} className="px-3 py-1">
              {getStatusText(review.status)}
            </Tag>
          </Descriptions.Item>

          <Descriptions.Item label={t("Ngày đánh giá", "Review Date")} span={2}>
            {dayjs(review.createdAt).format("DD/MM/YYYY HH:mm")}
          </Descriptions.Item>
        </Descriptions>

        <Divider className="my-3" />
        <Text strong className="fs-5 mb-3 d-block">{t("Nội dung chi tiết", "Review Content")}</Text>
        {review.serviceReviews && review.serviceReviews.length > 0 && (
          <div className="mb-4">
            <Text strong className="d-block mb-2">{t("Đánh giá dịch vụ:", "Service Ratings:")}</Text>
            <ul className="list-unstyled mb-0">
              {review.serviceReviews.map((sr) => (
                <li key={sr.id} className="mb-2 d-flex align-items-center justify-content-between p-2 bg-light rounded">
                  <Text>{sr.bookingService?.service?.name || t("Dịch vụ", "Service")}</Text>
                  <Space>
                    <Rate disabled defaultValue={sr.rating} className="fs-6" />
                    <Text type="secondary" className="ms-1">({sr.rating}/5)</Text>
                  </Space>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div>
          <Text strong className="d-block mb-2">{t("Bình luận:", "Comment:")}</Text>
          <div className="p-3 bg-light rounded" style={{ minHeight: "80px" }}>
            {review.comment ? (
              <Text>{review.comment}</Text>
            ) : (
              <Text type="secondary" italic>{t("Không có bình luận", "No comment")}</Text>
            )}
          </div>
        </div>

        {review.imageUrl && (
          <div className="mt-4">
            <Text strong className="d-block mb-2">{t("Ảnh đính kèm:", "Attached Image:")}</Text>
            <Image
              src={review.imageUrl}
              alt="Review attachment"
              width={120}
              height={120}
              className="rounded object-fit-cover"
              preview={{
                mask: <EyeOutlined />,
              }}
            />
          </div>
        )}
      </div>
    </Modal>
  );
}
