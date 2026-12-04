import { useState, useMemo } from "react";
import {
  Card,
  Row,
  Col,
  Typography,
  Select,
  DatePicker,
  Button,
  Table,
  Tag,
  Empty,
  Spin,
  Alert,
  Space,
} from "antd";
import {
  DollarOutlined,
  BarChartOutlined,
  UserOutlined,
  RiseOutlined,
  DownloadOutlined,
  CalendarOutlined,
  CheckCircleFilled,
} from "@ant-design/icons";
import dayjs from "dayjs";
import isBetween from "dayjs/plugin/isBetween";
import Chart from "react-apexcharts";
import type { ApexOptions } from "apexcharts";
import type { ColumnsType } from "antd/es/table";
import { useAuth } from "../../contexts/AuthContext";
import { useLanguage } from "../../contexts/LanguageContext";
import { useBarberIncomeDetails } from "../../hooks/useRevenue";
import { formatVND } from "../../lib/helper";

dayjs.extend(isBetween);

const { Title, Text } = Typography;
const { RangePicker } = DatePicker;

export default function BarberRevenuePage() {
  const { user } = useAuth();
  const { t, lang } = useLanguage();

  // Bộ lọc thời gian: TODAY | SEVEN_DAYS | THIS_MONTH | CUSTOM
  const [filterType, setFilterType] = useState<string>("SEVEN_DAYS");
  const [dateRange, setDateRange] = useState<[dayjs.Dayjs, dayjs.Dayjs]>([
    dayjs().subtract(6, "day"),
    dayjs(),
  ]);

  const currentBarberId = Number(user?.id) || 0;

  // Tính khoảng ngày đang chọn
  const currentRange = useMemo(() => {
    if (filterType === "TODAY") {
      const target = dayjs();
      return [target.startOf("day"), target.endOf("day")] as [dayjs.Dayjs, dayjs.Dayjs];
    }
    if (filterType === "SEVEN_DAYS") {
      const end = dayjs().endOf("day");
      const start = end.subtract(6, "day").startOf("day");
      return [start, end] as [dayjs.Dayjs, dayjs.Dayjs];
    }
    if (filterType === "THIS_MONTH") {
      const start = dayjs().startOf("month");
      const end = dayjs().endOf("month");
      return [start, end] as [dayjs.Dayjs, dayjs.Dayjs];
    }
    return [dateRange[0].startOf("day"), dateRange[1].endOf("day")] as [dayjs.Dayjs, dayjs.Dayjs];
  }, [filterType, dateRange]);

  const queryParams = useMemo(() => ({
    startDate: currentRange[0].format("YYYY-MM-DD"),
    endDate: currentRange[1].format("YYYY-MM-DD"),
    page: 1,
    limit: 10000 // Get all for chart
  }), [currentRange]);

  const { data: detailsData, isLoading, error } = useBarberIncomeDetails(currentBarberId, queryParams);
  const completedServices = detailsData?.details || [];

  // Tính các con số KPI Doanh Thu
  const stats = useMemo(() => {
    const count = completedServices.length;
    const totalServiceRevenue = completedServices.reduce(
      (sum, s) => {
        if (Array.isArray(s.servicePrice)) {
          return sum + s.servicePrice.reduce((a, b) => a + Number(b), 0);
        }
        return sum + Number(s.servicePrice || 0);
      },
      0
    );
    const estimatedCommission = completedServices.reduce(
      (sum, s) => {
        if (Array.isArray(s.commissionAmount)) {
          return sum + s.commissionAmount.reduce((a, b) => a + Number(b), 0);
        }
        return sum + Number(s.commissionAmount || 0);
      },
      0
    );
    const aov = count > 0 ? Math.round(totalServiceRevenue / count) : 0;

    return {
      count,
      totalServiceRevenue,
      estimatedCommission,
      aov,
    };
  }, [completedServices]);

  // Dữ liệu cho Biểu đồ Doanh thu (ApexCharts Area Chart)
  const chartData = useMemo(() => {
    const [start, end] = currentRange;
    const diffDays = end.diff(start, "day") + 1;

    const daysList: string[] = [];
    const revenueByDay: Record<string, number> = {};
    const commissionByDay: Record<string, number> = {};

    for (let i = 0; i < diffDays; i++) {
      const d = start.add(i, "day").format("YYYY-MM-DD");
      daysList.push(dayjs(d).format("DD/MM"));
      revenueByDay[d] = 0;
      commissionByDay[d] = 0;
    }

    completedServices.forEach((s) => {
      const dateStr = s.completedAt.slice(0, 10);
      if (revenueByDay[dateStr] !== undefined) {
        let rev = 0;
        let comm = 0;
        if (Array.isArray(s.servicePrice)) {
          rev = s.servicePrice.reduce((a, b) => a + Number(b), 0);
        } else {
          rev = Number(s.servicePrice || 0);
        }
        
        if (Array.isArray(s.commissionAmount)) {
          comm = s.commissionAmount.reduce((a, b) => a + Number(b), 0);
        } else {
          comm = Number(s.commissionAmount || 0);
        }

        revenueByDay[dateStr] += rev;
        commissionByDay[dateStr] += comm;
      }
    });

    const seriesRevenue = Object.values(revenueByDay).map((val) =>
      Math.round(val / 1000)
    );
    const seriesCommission = Object.values(commissionByDay).map((val) =>
      Math.round(val / 1000)
    );

    return {
      categories: daysList,
      series: [
        {
          name: t("Tổng doanh thu dịch vụ (nghìn VNĐ)", "Total Service Revenue (thousand VND)"),
          data: seriesRevenue,
        },
        {
          name: t("Thu nhập hoa hồng (nghìn VNĐ)", "Commission Income (thousand VND)"),
          data: seriesCommission,
        },
      ],
    };
  }, [completedServices, currentRange, t]);

  const chartOptions: ApexOptions = useMemo(
    () => ({
      chart: {
        type: "area",
        height: 320,
        toolbar: { show: false },
        zoom: { enabled: false },
        fontFamily: "Inter, sans-serif",
      },
      colors: ["#15803d", "#f59e0b"],
      dataLabels: { enabled: false },
      stroke: { curve: "smooth", width: [3, 3] },
      fill: {
        type: "gradient",
        gradient: {
          shadeIntensity: 1,
          opacityFrom: 0.45,
          opacityTo: 0.05,
          stops: [0, 90, 100],
        },
      },
      xaxis: {
        categories: chartData.categories,
        labels: {
          style: { colors: "#64748b", fontSize: "12px", fontWeight: 600 },
        },
      },
      yaxis: {
        labels: {
          style: { colors: "#64748b", fontSize: "12px" },
          formatter: (val) => `${val.toLocaleString(lang === "en" ? "en-US" : "vi-VN")}k`,
        },
      },
      tooltip: {
        y: {
          formatter: (val) => `${(val * 1000).toLocaleString(lang === "en" ? "en-US" : "vi-VN")} ${t("đ", "VND")}`,
        },
      },
      legend: {
        position: "top",
        horizontalAlign: "right",
        fontWeight: 600,
      },
      grid: {
        borderColor: "#f1f5f9",
      },
    }),
    [chartData, lang, t]
  );

  // Cột bảng lịch sử giao dịch ca phục vụ
  const columns: ColumnsType<any> = [
    {
      title: t("Mã đặt lịch", "Booking Code"),
      key: "code",
      width: 150,
      render: (_, record) => {
        return (
          <div>
            <Tag color="blue" style={{ fontWeight: 700, margin: 0 }}>
              {record.bookingCode}
            </Tag>
            <div style={{ fontSize: 12, color: "#64748b", marginTop: 4 }}>
              <CalendarOutlined style={{ marginRight: 4 }} />
              {dayjs(record.completedAt).format("DD/MM/YYYY")}
            </div>
          </div>
        );
      },
    },
    {
      title: t("Dịch vụ đã hoàn thành", "Completed Services"),
      key: "services",
      render: (_, record) => {
        return (
          <div>
            <div style={{ fontWeight: 600, color: "#0f172a", fontSize: 13 }}>
              {Array.isArray(record.serviceName) ? record.serviceName.join(", ") : record.serviceName}
            </div>
            <Tag
              color="success"
              icon={<CheckCircleFilled />}
              style={{ marginTop: 4, fontWeight: 600, fontSize: 11 }}
            >
              {t("Hoàn thành", "Completed")}
            </Tag>
          </div>
        );
      },
    },
    {
      title: t("Giá dịch vụ", "Service Price"),
      key: "total_amount",
      align: "right",
      width: 160,
      render: (_, record) => {
        return (
          <div style={{ fontWeight: 700, color: "#1e293b", fontSize: 14 }}>
            {formatVND(
              Array.isArray(record.servicePrice)
                ? record.servicePrice.reduce((a, b) => a + Number(b), 0)
                : Number(record.servicePrice)
            )}
          </div>
        );
      },
    },
    {
      title: t("Hoa hồng nhận được", "Commission Earned"),
      key: "commission",
      align: "right",
      width: 170,
      render: (_, record) => {
        return (
          <div>
            <div style={{ fontWeight: 800, color: "#15803d", fontSize: 15 }}>
              + {formatVND(
                Array.isArray(record.commissionAmount)
                  ? record.commissionAmount.reduce((a, b) => a + Number(b), 0)
                  : Number(record.commissionAmount)
              )}
            </div>
            <div style={{ fontSize: 11, color: "#64748b" }}>
              ({Array.isArray(record.commissionRate) ? record.commissionRate.join("%, ") : record.commissionRate}% {t("dịch vụ", "of service")})
            </div>
          </div>
        );
      },
    },
  ];

  // Hàm xuất báo cáo ra file CSV
  const handleExportCSV = () => {
    if (completedServices.length === 0) return;
    const headers = [
      t("Ma dat lich", "Booking Code"),
      t("Ngay phuc vu", "Service Date"),
      t("Ten dich vu", "Service Name"),
      t("Gia dich vu (VND)", "Service Price (VND)"),
      t("Ti le hoa hong (%)", "Commission Rate (%)"),
      t("Hoa hong tho (VND)", "Barber Commission (VND)"),
    ];

    const rows = completedServices.map((b) => {
      const sName = Array.isArray(b.serviceName) ? `"${b.serviceName.join(", ")}"` : `"${b.serviceName}"`;
      const sPrice = Array.isArray(b.servicePrice) ? b.servicePrice.reduce((a, val) => a + Number(val), 0) : Number(b.servicePrice);
      const cRate = Array.isArray(b.commissionRate) ? `"${b.commissionRate.join("%, ")}%"` : `"${b.commissionRate}%"`;
      const cAmount = Array.isArray(b.commissionAmount) ? b.commissionAmount.reduce((a, val) => a + Number(val), 0) : Number(b.commissionAmount);

      return [b.bookingCode, b.completedAt, sName, sPrice, cRate, cAmount].join(",");
    });

    const csvContent =
      "data:text/csv;charset=utf-8,\uFEFF" +
      [headers.join(","), ...rows].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute(
      "download",
      `barber-revenue-report_${dayjs().format("YYYYMMDD_HHmm")}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (isLoading) {
    return (
      <div style={{ textAlign: "center", padding: "100px 0" }}>
        <Spin size="large" tip={t("Đang tải dữ liệu doanh thu cá nhân...", "Loading personal revenue data...")} />
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ maxWidth: 1150, margin: "20px auto" }}>
        <Alert
          type="error"
          message={t("Không thể tải dữ liệu doanh thu", "Unable to load revenue data")}
          description={t(
            "Đã xảy ra lỗi khi kết nối tới máy chủ. Vui lòng kiểm tra lại đường truyền.",
            "An error occurred while connecting to the server. Please check your connection."
          )}
          showIcon
        />
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 1150, margin: "0 auto", paddingBottom: 40 }}>
      {/* 1. HEADER BANNER & BỘ LỌC THỜI GIAN */}
      <div
        style={{
          background: "#fff",
          borderRadius: 14,
          boxShadow: "0 4px 18px rgba(0,0,0,0.05)",
          border: "1px solid #e2e8f0",
          padding: "18px 24px",
          marginBottom: 20,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 16,
        }}
      >
        <div>
          <Title level={4} style={{ margin: 0, fontWeight: 800, color: "#1e293b" }}>
            {t("Quản Lý Doanh Thu Cá Nhân", "Personal Revenue Management")}
          </Title>
          <Text type="secondary">
            {t(
              "Theo dõi tổng thu nhập, hiệu suất phục vụ và hoa hồng theo dịch vụ",
              "Track total income, service performance, and per-service commission"
            )}
          </Text>
        </div>

        {/* Cụm Bộ lọc Thời gian */}
        <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
          <Space>
            <Select
              value={filterType}
              onChange={(val) => setFilterType(val)}
              style={{ width: 140, fontWeight: 600 }}
              options={[
                { label: t("Hôm nay", "Today"), value: "TODAY" },
                { label: t("7 ngày qua", "Last 7 Days"), value: "SEVEN_DAYS" },
                { label: t("Tháng này", "This Month"), value: "THIS_MONTH" },
                { label: t("Khoảng tùy chọn", "Custom Range"), value: "CUSTOM" },
              ]}
            />
            {filterType === "CUSTOM" && (
              <RangePicker
                value={dateRange}
                onChange={(dates) =>
                  dates && dates[0] && dates[1] && setDateRange([dates[0], dates[1]])
                }
                format="DD/MM/YYYY"
                allowClear={false}
                style={{ width: 230 }}
              />
            )}
          </Space>
        </div>
      </div>

      {/* 2. 4 THẺ KPI THỐNG KÊ DOANH THU (KPI CARDS) */}
      <Row gutter={[16, 16]} style={{ marginBottom: 20 }}>
        {/* Thẻ 1: Tổng doanh thu dịch vụ */}
        <Col xs={24} sm={12} md={6}>
          <Card
            bordered={false}
            style={{
              borderRadius: 12,
              boxShadow: "0 4px 16px rgba(0,0,0,0.05)",
              borderTop: "4px solid #3b82f6",
              height: "100%",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <Text type="secondary" style={{ fontWeight: 600, fontSize: 13 }}>
                {t("DOANH THU DỊCH VỤ", "SERVICE REVENUE")}
              </Text>
              <BarChartOutlined style={{ fontSize: 20, color: "#3b82f6" }} />
            </div>
            <div
              style={{
                fontSize: 24,
                fontWeight: 800,
                color: "#1e3a8a",
                margin: "10px 0 4px",
              }}
            >
              {formatVND(stats.totalServiceRevenue)}
            </div>
            <div style={{ fontSize: 12, color: "#64748b" }}>
              {t("Tổng 100% chi phí khách thanh toán", "100% of total customer service payments")}
            </div>
          </Card>
        </Col>

        {/* Thẻ 2: Thu nhập hoa hồng ước tính */}
        <Col xs={24} sm={12} md={6}>
          <Card
            bordered={false}
            style={{
              borderRadius: 12,
              boxShadow: "0 4px 16px rgba(0,0,0,0.05)",
              borderTop: "4px solid #15803d",
              height: "100%",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <Text type="secondary" style={{ fontWeight: 600, fontSize: 13 }}>
                {t("THU NHẬP HOA HỒNG", "COMMISSION INCOME")}
              </Text>
              <DollarOutlined style={{ fontSize: 20, color: "#15803d" }} />
            </div>
            <div
              style={{
                fontSize: 24,
                fontWeight: 800,
                color: "#166534",
                margin: "10px 0 4px",
              }}
            >
              {formatVND(stats.estimatedCommission)}
            </div>
            <div style={{ fontSize: 12, color: "#16a34a", fontWeight: 600 }}>
              {t("● Tính toán tự động theo dịch vụ", "● Automatically calculated per service")}
            </div>
          </Card>
        </Col>

        {/* Thẻ 3: Tổng số lượt phục vụ hoàn thành */}
        <Col xs={24} sm={12} md={6}>
          <Card
            bordered={false}
            style={{
              borderRadius: 12,
              boxShadow: "0 4px 16px rgba(0,0,0,0.05)",
              borderTop: "4px solid #f59e0b",
              height: "100%",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <Text type="secondary" style={{ fontWeight: 600, fontSize: 13 }}>
                {t("SỐ DỊCH VỤ HOÀN THÀNH", "COMPLETED SERVICES")}
              </Text>
              <UserOutlined style={{ fontSize: 20, color: "#f59e0b" }} />
            </div>
            <div
              style={{
                fontSize: 26,
                fontWeight: 800,
                color: "#d97706",
                margin: "8px 0 4px",
              }}
            >
              {stats.count} <span style={{ fontSize: 15, fontWeight: 600 }}>{t("dịch vụ", "services")}</span>
            </div>
            <div style={{ fontSize: 12, color: "#64748b" }}>
              {t("Dịch vụ đã thanh toán & hoàn tất", "Paid & completed services")}
            </div>
          </Card>
        </Col>

        {/* Thẻ 4: Giá trị trung bình mỗi ca (AOV) */}
        <Col xs={24} sm={12} md={6}>
          <Card
            bordered={false}
            style={{
              borderRadius: 12,
              boxShadow: "0 4px 16px rgba(0,0,0,0.05)",
              borderTop: "4px solid #8b5cf6",
              height: "100%",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <Text type="secondary" style={{ fontWeight: 600, fontSize: 13 }}>
                {t("TRUNG BÌNH CA (AOV)", "AVERAGE ORDER VALUE (AOV)")}
              </Text>
              <RiseOutlined style={{ fontSize: 20, color: "#8b5cf6" }} />
            </div>
            <div
              style={{
                fontSize: 24,
                fontWeight: 800,
                color: "#6d28d9",
                margin: "10px 0 4px",
              }}
            >
              {formatVND(stats.aov)}
            </div>
            <div style={{ fontSize: 12, color: "#64748b" }}>
              {t("Doanh thu trung bình / 1 dịch vụ", "Average revenue per service")}
            </div>
          </Card>
        </Col>
      </Row>

      {/* 3. BIỂU ĐỒ XU HƯỚNG DOANH THU */}
      <Card
        bordered={false}
        style={{
          borderRadius: 14,
          boxShadow: "0 6px 20px rgba(0,0,0,0.05)",
          marginBottom: 20,
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 16,
          }}
        >
          <div>
            <Title level={5} style={{ margin: 0, fontWeight: 800, color: "#1e293b" }}>
              {t("Biểu Đồ Xu Hướng Doanh Thu & Thu Nhập Hoa Hồng", "Revenue & Commission Trend Chart")}
            </Title>
            <Text type="secondary" style={{ fontSize: 13 }}>
              {t(
                "So sánh tổng doanh thu dịch vụ và thu nhập thực tế thợ nhận theo ngày",
                "Compare total service revenue and actual barber earnings by day"
              )}
            </Text>
          </div>
          <Tag color="green" style={{ fontWeight: 600 }}>
            {t("Đơn vị: Nghìn VNĐ (k)", "Unit: Thousand VND (k)")}
          </Tag>
        </div>
        <Chart
          options={chartOptions}
          series={chartData.series}
          type="area"
          height={320}
        />
      </Card>

      {/* 4. BẢNG CHI TIẾT LỊCH SỬ GIAO DỊCH CA HOÀN THÀNH */}
      <div
        style={{
          background: "#fff",
          borderRadius: 14,
          boxShadow: "0 6px 20px rgba(0,0,0,0.05)",
          border: "1px solid #e2e8f0",
          padding: "20px 24px",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 16,
            marginBottom: 16,
          }}
        >
          <div>
            <Title level={5} style={{ margin: 0, fontWeight: 800, color: "#1e293b" }}>
              {t("Lịch Sử Giao Dịch & Hoa Hồng Từng Ca", "Transaction History & Per-Session Commission")}
            </Title>
            <Text type="secondary">
              {t(
                `Danh sách chi tiết ${stats.count} dịch vụ hoàn thành trong khoảng thời gian lọc`,
                `Detailed list of ${stats.count} completed services in the selected period`
              )}
            </Text>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
            <Button
              type="primary"
              icon={<DownloadOutlined />}
              onClick={handleExportCSV}
              disabled={completedServices.length === 0}
              style={{ fontWeight: 600, background: "#15803d", borderColor: "#15803d" }}
            >
              {t("Xuất báo cáo (CSV)", "Export Report (CSV)")}
            </Button>
          </div>
        </div>

        {/* Bảng dữ liệu */}
        {completedServices.length > 0 ? (
          <Table
            columns={columns}
            dataSource={completedServices}
            rowKey="id"
            pagination={{ pageSize: 8, showSizeChanger: false }}
            bordered={false}
          />
        ) : (
          <div style={{ padding: "60px 0" }}>
            <Empty
              description={
                <span style={{ fontSize: 15, color: "#64748b" }}>
                  {t(
                    "Chưa có ca phục vụ hoàn thành nào trong khoảng thời gian được lọc.",
                    "No completed service sessions found in the selected period."
                  )}
                </span>
              }
            />
          </div>
        )}
      </div>
    </div>
  );
}
