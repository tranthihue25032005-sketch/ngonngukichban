import { Card, Typography, Row, Col, List, Badge, Avatar, Spin } from "antd";
import { UserOutlined, ClockCircleOutlined, SyncOutlined, CheckCircleOutlined } from "@ant-design/icons";
import { useQuery } from "@tanstack/react-query";
import axiosClient from "../../api/axiosClient";
import dayjs from "dayjs";
import { useLanguage } from "../../contexts/LanguageContext";

const { Title, Text } = Typography;

export default function ReceptionistDashboardPage() {
  const { t } = useLanguage();
  const { data: bookings = [], isLoading } = useQuery({
    queryKey: ["dashboard-bookings-today"],
    queryFn: () => axiosClient.get(`/bookings?dateFrom=${dayjs().format('YYYY-MM-DD')}&dateTo=${dayjs().format('YYYY-MM-DD')}&limit=100`).then(r => r.data?.data || []),
    refetchInterval: 1000 * 60, // Refresh every minute
  });

  const todayBookingsCount = bookings.length;
  const pendingCount = bookings.filter((b: any) => b.status === "PENDING_CONFIRMATION").length;
  const servingCount = bookings.filter((b: any) => b.status === "IN_PROGRESS").length;
  const completedCount = bookings.filter((b: any) => b.status === "COMPLETED").length;

  const upcomingCustomers = bookings
    .filter((b: any) => ["PENDING_CONFIRMATION", "CONFIRMED"].includes(b.status))
    .sort((a: any, b: any) => (a.startTime || "").localeCompare(b.startTime || ""))
    .slice(0, 5)
    .map((b: any) => ({ time: b.startTime.slice(0, 5), name: b.customerName || t("Khách vãng lai", "Walk-in guest") }));

  const currentQueue = bookings
    .filter((b: any) => b.status === "CHECKED_IN")
    .sort((a: any, b: any) => (a.startTime || "").localeCompare(b.startTime || ""))
    .map((b: any, index: number) => ({ index: index + 1, name: b.customerName || t("Khách vãng lai", "Walk-in guest") }));

  if (isLoading) {
    return <div className="p-10 flex justify-center"><Spin size="large" /></div>;
  }

  return (
    <div>
      <div className="card w-100 position-relative overflow-hidden mb-4">
        <div className="card-body p-4">
          <Title level={3} className="mb-2">{t("Tổng quan Lễ tân", "Receptionist Overview")}</Title>
          <Text type="secondary">{t("Quản lý nhanh số lượng booking và danh sách khách hàng trong ca làm việc.", "Quickly manage booking counts and customer lists during your shift.")}</Text>
        </div>
      </div>
      
      <Row gutter={[24, 24]} className="mb-4">
        <Col xs={24} sm={12} lg={6}>
          <Card bordered={false} className="shadow-sm">
            <div className="d-flex justify-content-between align-items-center">
              <div>
                <Text type="secondary" className="mb-1 d-block">{t("Booking hôm nay", "Today's Bookings")}</Text>
                <Title level={2} style={{ color: '#5D87FF', margin: 0 }}>{todayBookingsCount}</Title>
              </div>
              <div className="bg-light-primary rounded p-3 d-flex align-items-center justify-content-center">
                <ClockCircleOutlined style={{ fontSize: '24px', color: '#5D87FF' }} />
              </div>
            </div>
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card bordered={false} className="shadow-sm">
            <div className="d-flex justify-content-between align-items-center">
              <div>
                <Text type="secondary" className="mb-1 d-block">{t("Chờ xác nhận", "Pending Confirmation")}</Text>
                <Title level={2} style={{ color: '#FFAE1F', margin: 0 }}>{pendingCount}</Title>
              </div>
              <div className="bg-light-warning rounded p-3 d-flex align-items-center justify-content-center">
                <UserOutlined style={{ fontSize: '24px', color: '#FFAE1F' }} />
              </div>
            </div>
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card bordered={false} className="shadow-sm">
            <div className="d-flex justify-content-between align-items-center">
              <div>
                <Text type="secondary" className="mb-1 d-block">{t("Đang phục vụ", "In Progress")}</Text>
                <Title level={2} style={{ color: '#13DEB9', margin: 0 }}>{servingCount}</Title>
              </div>
              <div className="bg-light-success rounded p-3 d-flex align-items-center justify-content-center">
                <SyncOutlined spin={servingCount > 0} style={{ fontSize: '24px', color: '#13DEB9' }} />
              </div>
            </div>
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card bordered={false} className="shadow-sm">
            <div className="d-flex justify-content-between align-items-center">
              <div>
                <Text type="secondary" className="mb-1 d-block">{t("Đã hoàn thành", "Completed")}</Text>
                <Title level={2} style={{ color: '#FA896B', margin: 0 }}>{completedCount}</Title>
              </div>
              <div className="bg-light-danger rounded p-3 d-flex align-items-center justify-content-center">
                <CheckCircleOutlined style={{ fontSize: '24px', color: '#FA896B' }} />
              </div>
            </div>
          </Card>
        </Col>
      </Row>

      <Row gutter={[24, 24]}>
        <Col xs={24} lg={12}>
          <Card title={<span className="fw-semibold">{t("Danh sách khách sắp tới", "Upcoming Customers")}</span>} bordered={false} className="shadow-sm h-100">
            <List
              itemLayout="horizontal"
              dataSource={upcomingCustomers}
              locale={{ emptyText: t("Không có lịch hẹn sắp tới", "No upcoming appointments") }}
              renderItem={(item: any) => (
                <List.Item>
                  <List.Item.Meta
                    avatar={<Avatar icon={<UserOutlined />} style={{ backgroundColor: '#5D87FF' }} />}
                    title={<Text strong>{item.time}</Text>}
                    description={<Text>{item.name}</Text>}
                  />
                </List.Item>
              )}
            />
          </Card>
        </Col>

        <Col xs={24} lg={12}>
          <Card title={<span className="fw-semibold">{t("Hàng đợi hiện tại", "Current Queue")}</span>} bordered={false} className="shadow-sm h-100">
            <List
              itemLayout="horizontal"
              dataSource={currentQueue}
              locale={{ emptyText: t("Hàng đợi đang trống", "Queue is currently empty") }}
              renderItem={(item: any) => (
                <List.Item>
                  <List.Item.Meta
                    avatar={
                      <Badge count={item.index} style={{ backgroundColor: '#13DEB9', color: '#fff', boxShadow: 'none' }} />
                    }
                    title={<Text strong>{item.name}</Text>}
                    description={<Text type="secondary">{t("Đang chờ phục vụ", "Waiting for service")}</Text>}
                    style={{ alignItems: 'center' }}
                  />
                </List.Item>
              )}
            />
          </Card>
        </Col>
      </Row>
    </div>
  );
}