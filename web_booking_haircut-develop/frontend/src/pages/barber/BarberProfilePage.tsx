import { useState, useEffect } from "react";
import {
  Card,
  Col,
  Row,
  Typography,
  Avatar,
  Tag,
  Spin,
  Button,
  Tooltip,
  Input,
  Space,
  Statistic,
  Form,
} from "antd";
import {
  UserOutlined,
  StarFilled,
  ScissorOutlined,
  MailOutlined,
  PhoneOutlined,
  EditOutlined,
  SaveOutlined,
  CloseOutlined,
  CheckCircleFilled,
  CalendarOutlined,
  MessageOutlined,
  InfoCircleOutlined,
  TrophyOutlined,
} from "@ant-design/icons";
import { useAuth } from "../../contexts/AuthContext";
import { useLanguage } from "../../contexts/LanguageContext";
import { useBarbers } from "../../hooks/useBarbers";
import { updateProfile } from "../../services/auth.service";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { App as AntApp } from "antd";

const { Title, Text, Paragraph } = Typography;

export default function BarberProfilePage() {
  const { user, isInitialized, updateUser } = useAuth();
  const { t } = useLanguage();
  const isLoadingAuth = !isInitialized;
  const { data: barbers = [], isLoading: isLoadingBarbers } = useBarbers();
  const { message } = AntApp.useApp();
  const queryClient = useQueryClient();
  const [form] = Form.useForm();
  
  const updateProfileMutation = useMutation({
    mutationFn: (payload: any) => updateProfile(user?.id as number, payload),
    onSuccess: (updatedUser: any, variables: any) => {
      if (updatedUser) {
        updateUser(updatedUser);
      }
      setProfileData((prev) => ({
        ...prev,
        full_name: variables.fullName || prev.full_name,
        email: variables.email || prev.email,
        phone: variables.phone || prev.phone,
        description: variables.description ?? prev.description,
      }));
      queryClient.invalidateQueries({ queryKey: ["barbers"], refetchType: "all" });
      setIsEditing(false);
    },
    onError: (error: any) => {
      message.error(error?.message || t("Có lỗi xảy ra khi cập nhật hồ sơ!", "An error occurred while updating the profile!"));
    },
  });

  const [isEditing, setIsEditing] = useState(false);

  // Tìm hồ sơ thợ tương ứng với user đang đăng nhập
  const myBarber = barbers.find(
    (b) => b.userId === user?.id || b.id === user?.id
  );

  const [profileData, setProfileData] = useState({
    full_name: "",
    email: "",
    phone: "",
    level: "",
    description: "",
    average_rating: 0,
    total_reviews: 0,
    created_at: "",
  });

  // Đồng bộ dữ liệu thực tế từ DB (bảng users + bảng barbers qua custom hook useBarbers)
  useEffect(() => {
    if (user || myBarber) {
      const data = {
        full_name: user?.fullName || user?.full_name || myBarber?.fullName || "",
        email: user?.email || myBarber?.email || "",
        phone: user?.phone || myBarber?.phone || "",
        level: myBarber?.level || "",
        description: myBarber?.description || "",
        average_rating: Number(myBarber?.averageRating ?? 0),
        total_reviews: Number(myBarber?.totalReviews ?? 0),
        created_at: myBarber?.createdAt
          ? String(myBarber.createdAt).substring(0, 10)
          : "",
      };
      setProfileData(data);
      form.setFieldsValue(data);
    }
  }, [user, myBarber, form]);

  if (isLoadingAuth || isLoadingBarbers) {
    return (
      <div style={{ display: "flex", justifyContent: "center", padding: 80 }}>
        <Spin size="large" />
      </div>
    );
  }

  const handleSaveInline = () => {
    form.validateFields().then((values) => {
      updateProfileMutation.mutate({
        fullName: values.full_name,
        phone: values.phone,
        description: values.description,
      });
    }).catch(() => {
      message.error(t("Vui lòng kiểm tra lại thông tin nhập vào!", "Please check the information you entered!"));
    });
  };

  const handleCancelInline = () => {
    form.resetFields();
    setIsEditing(false);
  };

  return (
    <div style={{ maxWidth: 1050, margin: "0 auto", paddingBottom: 40 }}>
      <Form form={form} layout="vertical">
      {/* Action Bar trên cùng */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 20,
          background: "#fff",
          padding: "16px 24px",
          borderRadius: 16,
          boxShadow: "0 2px 10px rgba(0,0,0,0.03)",
          border: "1px solid #f0f2f5",
        }}
      >
        <div>
          <h2 className="py-2">{t("Hồ sơ Thợ Cắt Tóc", "Barber Profile")}</h2>
        </div>
        <div>
          {!isEditing ? (
            <Button
              type="primary"
              icon={<EditOutlined />}
              onClick={() => setIsEditing(true)}
              style={{ fontWeight: 600 }}
            >
              {t("Chỉnh sửa hồ sơ", "Edit Profile")}
            </Button>
          ) : (
            <Space>
              <Button
                icon={<CloseOutlined />}
                onClick={handleCancelInline}
                disabled={updateProfileMutation.isPending}
              >
                {t("Hủy", "Cancel")}
              </Button>
              <Button
                type="primary"
                icon={<SaveOutlined />}
                onClick={handleSaveInline}
                loading={updateProfileMutation.isPending}
                style={{ background: "#13DEB9", borderColor: "#13DEB9", fontWeight: 600 }}
              >
                {t("Lưu thay đổi", "Save Changes")}
              </Button>
            </Space>
          )}
        </div>
      </div>

      {/* Hero Header Card */}
      <Card
        style={{
          borderRadius: 20,
          boxShadow: "0 10px 30px rgba(0,0,0,0.05)",
          border: isEditing ? "2px dashed #5D87FF" : "1px solid #e9eaee",
          marginBottom: 24,
          overflow: "hidden",
          transition: "all 0.3s",
        }}
        bodyStyle={{ padding: 32 }}
      >
        <Row gutter={[32, 24]} align="middle">
          <Col xs={24} sm={7} md={6} style={{ textAlign: "center" }}>
            <div style={{ position: "relative", display: "inline-block" }}>
              <Avatar
                size={140}
                src={user?.avatar}
                icon={<UserOutlined />}
                style={{
                  backgroundColor: "#5D87FF",
                  border: "4px solid #fff",
                  boxShadow: "0 8px 24px rgba(93, 135, 255, 0.35)",
                }}
              />
              <Tooltip title={t("Đã xác thực tay nghề", "Verified Barber")}>
                <div
                  style={{
                    position: "absolute",
                    bottom: 8,
                    right: 8,
                    background: "#13DEB9",
                    color: "#fff",
                    borderRadius: "50%",
                    width: 32,
                    height: 32,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    border: "3px solid #fff",
                    boxShadow: "0 2px 6px rgba(0,0,0,0.15)",
                  }}
                >
                  <CheckCircleFilled style={{ fontSize: 16 }} />
                </div>
              </Tooltip>
            </div>
          </Col>

          <Col xs={24} sm={17} md={18}>
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                gap: 12,
                marginBottom: 10,
              }}
            >
              {!isEditing ? (
                <Title level={2} style={{ margin: 0, fontWeight: 800, color: "#1e293b" }}>
                  {profileData.full_name}
                </Title>
              ) : (
                <Form.Item
                  name="full_name"
                  style={{ marginBottom: 0 }}
                  rules={[
                    { required: true, message: t("Vui lòng nhập họ và tên!", "Please enter your full name!") },
                    { min: 2, message: t("Họ tên phải có ít nhất 2 ký tự!", "Full name must be at least 2 characters!") },
                    { max: 100, message: t("Họ tên không được quá 100 ký tự!", "Full name must not exceed 100 characters!") },
                  ]}
                >
                  <Input
                    style={{
                      fontSize: 22,
                      fontWeight: 800,
                      width: 260,
                      color: "#1e293b",
                    }}
                    placeholder={t("Họ và tên...", "Full name...")}
                  />
                </Form.Item>
              )}

              <Tag color="success" style={{ borderRadius: 20 }}>{t("Đang làm việc", "Active")}</Tag>
            </div>

            {/* Contact Badges Row */}
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: 20,
                color: "#64748b",
                fontSize: 14,
                alignItems: "center",
                marginTop: 12,
                marginBottom: 20,
              }}
            >
              <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <MailOutlined style={{ color: "#5D87FF" }} />
                {!isEditing ? (
                  profileData.email
                ) : (
                  <Form.Item
                    name="email"
                    style={{ marginBottom: 0 }}
                    rules={[
                      { required: true, message: t("Vui lòng nhập email!", "Please enter your email!") },
                      { type: "email", message: t("Email không đúng định dạng!", "Invalid email format!") }
                    ]}
                  >
                    <Input size="small" style={{ width: 230 }} />
                  </Form.Item>
                )}
              </span>
              <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <PhoneOutlined style={{ color: "#13DEB9" }} />
                {!isEditing ? (
                  profileData.phone
                ) : (
                  <Form.Item
                    name="phone"
                    style={{ marginBottom: 0 }}
                    rules={[
                      { required: true, message: t("Vui lòng nhập số điện thoại!", "Please enter your phone number!") },
                      { pattern: /^0\d{9}$/, message: t("SĐT phải gồm 10 số và bắt đầu bằng số 0!", "Phone number must be 10 digits starting with 0!") }
                    ]}
                  >
                    <Input size="small" style={{ width: 160 }} maxLength={10} />
                  </Form.Item>
                )}
              </span>
              <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <CalendarOutlined style={{ color: "#faad14" }} />
                {t("Ngày vào làm:", "Joined Date:")} {profileData.created_at}
              </span>
            </div>

            {/* KPI Thống kê nhanh từ bảng Barbers */}
            <Row
              gutter={24}
              style={{
                background: "#f8fafc",
                padding: "16px 20px",
                borderRadius: 14,
                border: "1px solid #e2e8f0",
              }}
            >
              <Col span={8}>
                <Text type="secondary" style={{ fontSize: 12 }}>
                  {t("Điểm đánh giá", "Rating")}
                </Text>
                <div style={{ fontSize: 20, fontWeight: 800, color: "#faad14", marginTop: 4 }}>
                  {profileData.average_rating} <StarFilled />
                </div>
              </Col>
              <Col span={8}>
                <Text type="secondary" style={{ fontSize: 12 }}>
                  {t("Số lượt nhận xét", "Total Reviews")}
                </Text>
                <div style={{ fontSize: 20, fontWeight: 800, color: "#5D87FF", marginTop: 4 }}>
                  {profileData.total_reviews} <MessageOutlined style={{ fontSize: 16 }} />
                </div>
              </Col>
              <Col span={8}>
                <Text type="secondary" style={{ fontSize: 12 }}>
                  {t("Cấp bậc thợ", "Barber Level")}
                </Text>
                <div style={{ fontSize: 20, fontWeight: 800, color: "#13DEB9", marginTop: 4 }}>
                  {profileData.level}
                </div>
              </Col>
            </Row>
          </Col>
        </Row>
      </Card>

      {/* Nội dung 2 Cột */}
      <Row gutter={[24, 24]}>
        {/* CỘT CHÍNH: Tiểu sử & Giới thiệu (trường description trong DB) */}
        <Col xs={24} md={15}>
          <Card
            title={
              <span style={{ fontWeight: 700, fontSize: 16 }}>
                <ScissorOutlined style={{ color: "#5D87FF", marginRight: 8 }} />
                {t("TIỂU SỬ & GIỚI THIỆU", "BIO & INTRODUCTION")}
              </span>
            }
            style={{
              borderRadius: 16,
              boxShadow: "0 4px 16px rgba(0,0,0,0.04)",
              height: "100%",
              border: isEditing ? "2px dashed #5D87FF" : "1px solid #f0f2f5",
            }}
            bodyStyle={{ padding: 28 }}
          >
            {!isEditing ? (
              <Paragraph
                style={{
                  fontSize: 15,
                  lineHeight: 1.85,
                  color: "#334155",
                  whiteSpace: "pre-line",
                  marginBottom: 0,
                }}
              >
                {profileData.description || t("Chưa cập nhật phần giới thiệu...", "No introduction added yet...")}
              </Paragraph>
            ) : (
              <div>
                <Form.Item name="description" noStyle>
                  <Input.TextArea
                    rows={8}
                    style={{ fontSize: 15, lineHeight: 1.7 }}
                    placeholder={t(
                      "Nhập tiểu sử, sở trường, dịch vụ thế mạnh và phong cách phục vụ của bạn...",
                      "Enter your bio, specialties, signature services, and service style..."
                    )}
                  />
                </Form.Item>
                <Text type="secondary" style={{ display: "block", marginTop: 8, fontSize: 12 }}>
                  {t("* Phần giới thiệu này (trường ", "* This introduction (")}
                  <code>description</code>
                  {t(
                    ") sẽ hiển thị cho khách hàng xem khi chọn thợ cắt tóc trên ứng dụng đặt lịch.",
                    " field) will be displayed to customers when selecting a barber in the booking app."
                  )}
                </Text>
              </div>
            )}
          </Card>
        </Col>

        {/* CỘT PHỤ: Thông số uy tín & Hướng dẫn */}
        <Col xs={24} md={9}>
          <Card
            title={
              <span style={{ fontWeight: 700 }}>
                <TrophyOutlined style={{ color: "#faad14", marginRight: 8 }} />
                {t("CHỈ SỐ TÍN NHIỆM", "TRUST METRICS")}
              </span>
            }
            style={{
              borderRadius: 16,
              boxShadow: "0 4px 16px rgba(0,0,0,0.04)",
              marginBottom: 24,
            }}
          >
            <Row gutter={[16, 16]}>
              <Col span={12}>
                <Statistic
                  title={t("Điểm trung bình", "Average Rating")}
                  value={profileData.average_rating}
                  precision={1}
                  suffix={<StarFilled style={{ color: "#faad14", fontSize: 16 }} />}
                  valueStyle={{ color: "#faad14", fontWeight: 800 }}
                />
              </Col>
              <Col span={12}>
                <Statistic
                  title={t("Tổng số đánh giá", "Total Reviews")}
                  value={profileData.total_reviews}
                  suffix={t("lượt", "reviews")}
                  valueStyle={{ color: "#5D87FF", fontWeight: 800 }}
                />
              </Col>
            </Row>
          </Card>

          <Card
            style={{
              borderRadius: 16,
              background: "linear-gradient(135deg, #f0f7ff 0%, #e6f2ff 100%)",
              border: "1px solid #bae0ff",
            }}
            bodyStyle={{ padding: 20 }}
          >
            <div style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
              <InfoCircleOutlined style={{ color: "#1677ff", fontSize: 20, marginTop: 2 }} />
              <div>
                <Text style={{ fontWeight: 700, color: "#003a8c", display: "block", marginBottom: 6 }}>
                  {t("Gợi ý viết phần Giới thiệu (Description)", "Tips for Writing Your Bio (Description)")}
                </Text>
                <Text style={{ fontSize: 13, color: "#0050b3", lineHeight: 1.6 }}>
                  {t(
                    "Hãy ghi rõ các dịch vụ thế mạnh của bạn (Modern Fade, cắt kéo, tạo kiểu sáp, uốn xoăn, hoặc chăm sóc râu) cùng phương châm phục vụ để thu hút nhiều khách hàng đặt lịch hơn!",
                    "Highlight your signature services (Modern Fade, scissor cuts, wax styling, perms, or beard grooming) along with your service philosophy to attract more bookings!"
                  )}
                </Text>
              </div>
            </div>
          </Card>
        </Col>
      </Row>
      </Form>
    </div>
  );
}