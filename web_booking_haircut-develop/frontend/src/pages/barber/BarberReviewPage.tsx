import { useMemo, useState } from "react";
import {
  Avatar,
  Card,
  Col,
  Empty,
  Input,
  List,
  Rate,
  Row,
  Select,
  Spin,
  Statistic,
  Tag,
  Typography,
} from "antd";
import {
  CheckCircleOutlined,
  ClockCircleOutlined,
  CloseCircleOutlined,
  ScissorOutlined,
  SearchOutlined,
  StarFilled,
  StarOutlined,
  UserOutlined,
} from "@ant-design/icons";
import dayjs from "dayjs";
import { useAuth } from "../../contexts/AuthContext";
import { useLanguage } from "../../contexts/LanguageContext";
import { useBarberReviews } from "../../hooks/useReviews";
import { useBarbers } from "../../hooks/useBarbers";
import type { IReview } from "../../types/review";

const { Title, Text, Paragraph } = Typography;
const { Option } = Select;

export default function BarberReviewPage() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const [searchText, setSearchText] = useState("");
  const [barberFilter, setBarberFilter] = useState<number | "ALL">("ALL");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [ratingFilter, setRatingFilter] = useState<number | "ALL">("ALL");

  const { data: barbers = [], isLoading: isBarbersLoading } = useBarbers();
  
  const myBarberId = useMemo(() => {
     const myBarber = barbers.find((b: any) => b.userId === user?.id || b.user_id === user?.id);
     return myBarber?.id || 0;
  }, [barbers, user]);

  const { data: rawReviews, isLoading: isReviewsLoading } = useBarberReviews(myBarberId);
  const reviews = (rawReviews as any)?.reviews || rawReviews || [];

  // Bộ lọc danh sách đánh giá theo từ khóa, thợ cắt tóc, trạng thái và số sao
  const filteredReviews = useMemo(() => {
    if (!Array.isArray(reviews)) return [];
    return reviews.filter((item: IReview) => {
      const customerName = item.customer?.fullName || `${t("Khách hàng", "Customer")} #${item.customerId}`;
      const barberName = item.barber?.employee?.user?.fullName || `${t("Thợ", "Barber")} #${item.barberId}`;

      const matchSearch =
        customerName.toLowerCase().includes(searchText.toLowerCase()) ||
        barberName.toLowerCase().includes(searchText.toLowerCase()) ||
        (item.comment && item.comment.toLowerCase().includes(searchText.toLowerCase())) ||
        String(item.bookingId).includes(searchText);

      const matchStatus = statusFilter === "ALL" || item.status === statusFilter;
      const matchRating = ratingFilter === "ALL" || item.barberRating === ratingFilter;

      return matchSearch && matchStatus && matchRating;
    });
  }, [reviews, searchText, statusFilter, ratingFilter, t]);

  // Tính toán thống kê tổng quan (tổng lượt, điểm trung bình, số đánh giá 5 sao)
  const stats = useMemo(() => {
    const total = reviews.length;
    if (total === 0) {
      return { total: 0, average: 0, fiveStars: 0, approved: 0 };
    }
    const sumRating = reviews.reduce((acc, curr) => acc + (curr.barberRating || 0), 0);
    const average = (sumRating / total).toFixed(1);
    const fiveStars = reviews.filter((r) => r.barberRating === 5).length;
    const approved = reviews.filter((r) => r.status === "APPROVED").length;
    return { total, average, fiveStars, approved };
  }, [reviews]);

  // Hiển thị Tag trạng thái đánh giá theo schema (PENDING, APPROVED, REJECTED)
  const renderStatusTag = (status: IReview["status"]) => {
    switch (status) {
      case "APPROVED":
        return (
          <Tag icon={<CheckCircleOutlined />} color="success">
            {t("Đã duyệt", "Approved")}
          </Tag>
        );
      case "PENDING":
        return (
          <Tag icon={<ClockCircleOutlined />} color="warning">
            {t("Chờ duyệt", "Pending")}
          </Tag>
        );
      case "REJECTED":
        return (
          <Tag icon={<CloseCircleOutlined />} color="error">
            {t("Từ chối", "Rejected")}
          </Tag>
        );
      default:
        return <Tag color="default">{t("Đã ẩn", "Hidden")}</Tag>;
    }
  };

  const isLoading = isReviewsLoading || isBarbersLoading;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <Title level={3} style={{ marginBottom: 4 }}>
            <StarOutlined style={{ marginRight: 8, color: "#faad14" }} />
            {t("Xem đánh giá khách hàng", "Customer Reviews")}
          </Title>
          <Text type="secondary">
            {t(
              "Theo dõi chất lượng phục vụ, thợ thực hiện, điểm số sao và đóng góp từ khách hàng.",
              "Monitor service quality, assigned barbers, star ratings, and customer feedback."
            )}
          </Text>
        </div>
      </div>

      {/* Thẻ thống kê tổng quan */}
      <Row gutter={[16, 16]}>
        <Col xs={12} sm={6}>
          <Card bordered={false} className="shadow-sm">
            <Statistic
              title={t("Tổng lượt đánh giá", "Total Reviews")}
              value={stats.total}
              prefix={<StarOutlined style={{ color: "#1677ff" }} />}
            />
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card bordered={false} className="shadow-sm">
            <Statistic
              title={t("Điểm trung bình", "Average Rating")}
              value={stats.average}
              suffix="/ 5.0"
              prefix={<StarFilled style={{ color: "#faad14" }} />}
            />
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card bordered={false} className="shadow-sm">
            <Statistic
              title={t("Đánh giá 5 sao", "5-Star Reviews")}
              value={stats.fiveStars}
              valueStyle={{ color: "#3f8600" }}
              prefix="★"
            />
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card bordered={false} className="shadow-sm">
            <Statistic
              title={t("Đã được duyệt", "Approved")}
              value={stats.approved}
              valueStyle={{ color: "#1677ff" }}
            />
          </Card>
        </Col>
      </Row>

      {/* Bộ lọc tìm kiếm, thợ cắt tóc và trạng thái */}
      <Card bordered={false} className="shadow-sm mt-4">
        <Row gutter={[16, 16]} align="middle">
          <Col xs={24} sm={12} md={8}>
            <Input
              placeholder={t("Tìm theo khách hàng, nội dung hoặc mã booking...", "Search by customer, comment, or booking ID...")}
              prefix={<SearchOutlined style={{ color: "#bfbfbf" }} />}
              allowClear
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
            />
          </Col>
          <Col xs={12} sm={12} md={5}>
            <Select
              style={{ width: "100%" }}
              value={statusFilter}
              onChange={(val) => setStatusFilter(val)}
            >
              <Option value="ALL">{t("Tất cả trạng thái", "All Statuses")}</Option>
              <Option value="APPROVED">{t("Đã duyệt (APPROVED)", "Approved (APPROVED)")}</Option>
              <Option value="PENDING">{t("Chờ duyệt (PENDING)", "Pending (PENDING)")}</Option>
              <Option value="REJECTED">{t("Từ chối (REJECTED)", "Rejected (REJECTED)")}</Option>
            </Select>
          </Col>
          <Col xs={12} sm={12} md={5}>
            <Select
              style={{ width: "100%" }}
              value={ratingFilter}
              onChange={(val) => setRatingFilter(val)}
            >
              <Option value="ALL">{t("Tất cả mức điểm", "All Ratings")}</Option>
              <Option value={5}>{t("5 sao (★★★★★)", "5 stars (★★★★★)")}</Option>
              <Option value={4}>{t("4 sao (★★★★☆)", "4 stars (★★★★☆)")}</Option>
              <Option value={3}>{t("3 sao (★★★☆☆)", "3 stars (★★★☆☆)")}</Option>
              <Option value={2}>{t("2 sao (★★☆☆☆)", "2 stars (★★☆☆☆)")}</Option>
              <Option value={1}>{t("1 sao (★☆☆☆☆)", "1 star (★☆☆☆☆)")}</Option>
            </Select>
          </Col>
        </Row>
      </Card>

      {/* Danh sách các bài đánh giá */}
      <Card bordered={false} className="shadow-sm">
        {isLoading ? (
          <div className="py-12 text-center">
            <Spin size="large" />
          </div>
        ) : filteredReviews.length === 0 ? (
          <Empty description={t("Không tìm thấy đánh giá nào phù hợp với bộ lọc", "No reviews found matching your filters")} />
        ) : (
          <List
            itemLayout="vertical"
            dataSource={filteredReviews}
            renderItem={(item: IReview) => {
              const customer = item.customer;
              const customerName = customer?.fullName || `${t("Khách hàng", "Customer")} #${item.customerId}`;
              const barberName = item.barber?.employee?.user?.fullName || `${t("Thợ", "Barber")} #${item.barberId}`;
              const formattedDate = item.createdAt
                ? dayjs(item.createdAt).format("DD/MM/YYYY HH:mm")
                : "---";

              return (
                <List.Item
                  key={item.id}
                  className="border-b last:border-b-0 border-gray-100 py-4"
                >
                  <div className="flex flex-col sm:flex-row items-start gap-4">
                    <Avatar
                      size={48}
                      src={customer?.avatarUrl}
                      icon={!customer?.avatarUrl && <UserOutlined />}
                      style={{ backgroundColor: "#1677ff", flexShrink: 0 }}
                    />
                    <div className="flex-1 w-full">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <Text strong style={{ fontSize: 16 }}>
                            {customerName}
                          </Text>
                          <Tag color="blue" style={{ margin: 0 }}>
                            Booking #{item.bookingId}
                          </Tag>
                          {renderStatusTag(item.status)}
                        </div>
                        <Text type="secondary" style={{ fontSize: 13 }}>
                          {formattedDate}
                        </Text>
                      </div>

                      <div className="mt-2 flex flex-wrap items-center gap-3">
                        <div className="flex items-center gap-2">
                          <Rate
                            disabled
                            value={item.barberRating || 0}
                            style={{ fontSize: 15, color: "#faad14" }}
                          />
                          <Text strong style={{ color: "#faad14" }}>
                            {item.barberRating ? `${item.barberRating}/5` : "0/5"}
                          </Text>
                        </div>
                        <Tag
                          icon={<ScissorOutlined />}
                          color="purple"
                          style={{ margin: 0, fontWeight: 500 }}
                        >
                          {t("Thợ:", "Barber:")} {barberName}
                        </Tag>
                      </div>

                      <Paragraph
                        style={{
                          marginTop: 10,
                          marginBottom: 0,
                          color: item.comment ? "#262626" : "#8c8c8c",
                          fontStyle: item.comment ? "normal" : "italic",
                        }}
                      >
                        {item.comment || t("Khách hàng không để lại bình luận chi tiết.", "Customer did not leave a detailed comment.")}
                      </Paragraph>
                    </div>
                  </div>
                </List.Item>
              );
            }}
          />
        )}
      </Card>
    </div>
  );
}