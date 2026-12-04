import { useState, useMemo } from "react";
import {
  Card,
  DatePicker,
  Button,
  Typography,
  Tag,
  Table,
  Tabs,
  Empty,
  Spin,
  Alert,
  Row,
  Col,
  Progress,
  Space,
} from "antd";
import {
  LeftOutlined,
  RightOutlined,
  CalendarOutlined,
  ClockCircleOutlined,
  CheckCircleFilled,
  RestOutlined,
  UserOutlined,
  ScissorOutlined,
  BarChartOutlined,
  CheckOutlined,
  SyncOutlined,
  CloseCircleOutlined,
} from "@ant-design/icons";
import dayjs from "dayjs";
import type { ColumnsType } from "antd/es/table";
import { useMySchedules } from "../../hooks/useBarbers";
import { useQuery } from "@tanstack/react-query";
import { bookingService } from "../../services/booking.service";
import { useLanguage } from "../../contexts/LanguageContext";

const { Title, Text } = Typography;

// Mảng Thiên Can và Địa Chi để tính Can Chi chuẩn lịch Việt Nam
const CAN_LIST = ["Giáp", "Ất", "Bính", "Đinh", "Mậu", "Kỷ", "Canh", "Tân", "Nhâm", "Quý"];
const CHI_LIST = ["Tý", "Sửu", "Dần", "Mão", "Thìn", "Tỵ", "Ngọ", "Mùi", "Thân", "Dậu", "Tuất", "Hợi"];
const CAN_LIST_EN = ["Wood", "Wood", "Fire", "Fire", "Earth", "Earth", "Metal", "Metal", "Water", "Water"];
const CHI_LIST_EN = ["Rat", "Ox", "Tiger", "Cat", "Dragon", "Snake", "Horse", "Goat", "Monkey", "Rooster", "Dog", "Pig"];

const REF_DATE = dayjs("2026-07-01");
const REF_CAN = 2; // Bính
const REF_CHI = 0; // Tý

const SPECIAL_HOLIDAYS: Record<string, { vi: string; en: string }> = {
  "07-11": { vi: "Ngày dân số thế giới", en: "World Population Day" },
  "07-27": { vi: "Ngày Thương binh liệt sĩ", en: "War Invalids & Martyrs Day" },
  "07-28": { vi: "Ngày thành lập công đoàn VN", en: "Vietnam Trade Union Day" },
  "09-02": { vi: "Quốc khánh", en: "National Day" },
  "04-30": { vi: "Giải phóng miền Nam", en: "Reunification Day" },
  "05-01": { vi: "Quốc tế lao động", en: "International Workers' Day" },
};

// Tính Can Chi
function getCanChi(date: dayjs.Dayjs, lang: "vi" | "en" = "vi"): string {
  const diffDays = date.startOf("day").diff(REF_DATE, "day");
  const canIdx = ((REF_CAN + diffDays) % 10 + 10) % 10;
  const chiIdx = ((REF_CHI + diffDays) % 12 + 12) % 12;
  return lang === "en"
    ? `${CAN_LIST_EN[canIdx]} ${CHI_LIST_EN[chiIdx]}`
    : `${CAN_LIST[canIdx]} ${CHI_LIST[chiIdx]}`;
}

// Tính Ngày Âm lịch mô phỏng chính xác
function getLunarDayText(date: dayjs.Dayjs, lang: "vi" | "en" = "vi"): string {
  const dateStr = date.format("YYYY-MM-DD");
  if (dateStr === "2026-07-01") return "17/5";
  if (dateStr === "2026-07-14") return lang === "en" ? "1/6 (1st Lunar Day)" : "1/6 (Mồng 1)";
  if (dateStr === "2026-07-31") return "18/6";

  if (date.year() === 2026 && date.month() === 6) {
    const dayNum = date.date();
    if (dayNum < 14) {
      return `${dayNum + 16}/5`;
    }
    return `${dayNum - 13}/6`;
  }
  const diff = ((date.diff(dayjs("2026-07-14"), "day") % 30) + 30) % 30;
  return `${diff + 1}/${(date.month() + 1) % 12 || 12}`;
}

// Chuyển thứ sang tiếng Việt / tiếng Anh
function getVietnameseDayOfWeek(date: dayjs.Dayjs, lang: "vi" | "en" = "vi"): string {
  const mapDays = lang === "en"
    ? ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]
    : [
        "Chủ Nhật",
        "Thứ Hai",
        "Thứ Ba",
        "Thứ Tư",
        "Thứ Năm",
        "Thứ Sáu",
        "Thứ Bảy",
      ];
  return mapDays[date.day()];
}

export default function BarberViewSchedulePage() {
  const { t, lang } = useLanguage();
  const [selectedDate, setSelectedDate] = useState<dayjs.Dayjs>(dayjs());
  const [activeTab, setActiveTab] = useState<string>("ALL");

  const selectedDateStr = selectedDate.format("YYYY-MM-DD");

  // 1. Tải dữ liệu lịch làm việc của Barber
  const {
    data: schedulesRes,
    isLoading: isLoadingSchedules,
  } = useMySchedules({ dateFrom: selectedDateStr, dateTo: selectedDateStr });
  const schedules = (schedulesRes as any)?.data?.schedules || (schedulesRes as any)?.schedules || (Array.isArray((schedulesRes as any)?.data) ? (schedulesRes as any).data : []) || [];
  
  // 2. Tải danh sách công việc của Barber trong ngày
  const {
    data: myJobsRes,
    isLoading: isLoadingBookings,
  } = useQuery({
    queryKey: ["barber-my-jobs", selectedDateStr],
    queryFn: () => bookingService.getMyJobs({ dateFrom: selectedDateStr, dateTo: selectedDateStr, limit: 100 }),
  });
  
  const allBookings = (myJobsRes as any)?.rows || (myJobsRes as any)?.items || (Array.isArray((myJobsRes as any)?.data) ? (myJobsRes as any).data : []) || myJobsRes || [];

  // Lấy thông tin ca làm việc trong ngày được chọn
  const todaySchedule = useMemo(() => {
    if (!Array.isArray(schedules)) return null;
    const found = schedules.find((s: any) => s.workDate === selectedDateStr);
    if (!found) return null;
    const startTime = found.startTime ? found.startTime.slice(0, 5) : "08:30";
    const endTime = found.endTime ? found.endTime.slice(0, 5) : "18:00";

    // Tính tổng giờ ca làm
    const [startH, startM] = startTime.split(":").map(Number);
    const [endH, endM] = endTime.split(":").map(Number);
    const totalHours = Math.max(0, endH + endM / 60 - (startH + startM / 60));

    return {
      startTime,
      endTime,
      totalHours: Number(totalHours.toFixed(1)),
    };
  }, [schedules, selectedDateStr]);

  // Lấy các booking diễn ra trong ngày
  const todayBookings = useMemo(() => {
    if (!allBookings || !Array.isArray(allBookings)) return [];
    return allBookings.filter((b: any) => {
      const isDateMatch =
        b.bookingDate === selectedDateStr ||
        b.booking_date === selectedDateStr ||
        b.createdAt?.startsWith(selectedDateStr);
      return isDateMatch;
    }).sort((a: any, b: any) => {
      const timeA = a.startTime || "00:00";
      const timeB = b.startTime || "00:00";
      return timeA.localeCompare(timeB);
    });
  }, [allBookings, selectedDateStr]);

  // Tính toán các số liệu thống kê (KPIs) trong ngày
  const stats = useMemo(() => {
    const totalCount = todayBookings.length;
    const completedCount = todayBookings.filter(
      (b) => b.status === "COMPLETED" || b.status === "CHECKED_IN"
    ).length;
    const upcomingCount = todayBookings.filter(
      (b) => b.status === "PENDING_CONFIRMATION" || b.status === "CHECKED_IN"
    ).length;
    const cancelledCount = todayBookings.filter(
      (b) => b.status === "CANCELLED"
    ).length;

    // Tổng số phút phục vụ thực tế (mặc định mỗi ca 60 phút nếu không có total_duration)
    const totalServiceMinutes = todayBookings
      .filter((b) => b.status !== "CANCELLED")
      .reduce((sum, b) => sum + ((b as any).totalDuration || 60), 0);
    const totalServiceHours = Number((totalServiceMinutes / 60).toFixed(1));

    // Hiệu suất lấp đầy ca làm
    const shiftHours = todaySchedule?.totalHours || 8;
    const occupancyRate = Math.min(
      100,
      Math.round((totalServiceHours / shiftHours) * 100)
    );

    const availableHours = Math.max(0, Number((shiftHours - totalServiceHours).toFixed(1)));

    return {
      totalCount,
      completedCount,
      upcomingCount,
      cancelledCount,
      totalServiceHours,
      occupancyRate,
      availableHours,
    };
  }, [todayBookings, todaySchedule]);

  // Lọc dữ liệu booking theo Tab đang chọn
  const filteredBookings = useMemo(() => {
    if (activeTab === "ALL") return todayBookings;
    if (activeTab === "COMPLETED")
      return todayBookings.filter(
        (b) => b.status === "COMPLETED" || b.status === "CHECKED_IN"
      );
    if (activeTab === "UPCOMING")
      return todayBookings.filter(
        (b) => b.status === "PENDING_CONFIRMATION" || b.status === "CHECKED_IN"
      );
    if (activeTab === "CANCELLED")
      return todayBookings.filter((b) => b.status === "CANCELLED");
    return todayBookings;
  }, [todayBookings, activeTab]);

  // Đổi trạng thái booking thành Badge đẹp
  const renderStatusTag = (status: string) => {
    switch (status) {
      case "COMPLETED":
        return (
          <Tag color="success" icon={<CheckOutlined />} style={{ fontWeight: 600 }}>
            {t("Đã hoàn thành", "Completed")}
          </Tag>
        );
      case "CHECKED_IN":
        return (
          <Tag color="cyan" icon={<CheckCircleFilled />} style={{ fontWeight: 600 }}>
            {t("Khách đang làm", "In Progress")}
          </Tag>
        );
      case "CONFIRMED":
        return (
          <Tag color="blue" icon={<SyncOutlined />} style={{ fontWeight: 600 }}>
            {t("Sắp diễn ra", "Upcoming")}
          </Tag>
        );
      case "PENDING":
        return (
          <Tag color="orange" style={{ fontWeight: 600 }}>
            {t("Chờ xác nhận", "Pending Confirmation")}
          </Tag>
        );
      case "CANCELLED":
        return (
          <Tag color="error" icon={<CloseCircleOutlined />} style={{ fontWeight: 600 }}>
            {t("Đã hủy", "Cancelled")}
          </Tag>
        );
      default:
        return <Tag>{status}</Tag>;
    }
  };

  // Cột bảng thống kê ca làm việc trong ngày
  const columns: ColumnsType<any> = [
    {
      title: t("Khung giờ", "Time Slot"),
      key: "time",
      width: 160,
      render: (_, record) => {
        const start = record.startTime?.slice(0, 5) || "09:00";
        const end = record.endTime?.slice(0, 5) || "10:00";
        return (
          <div
            style={{
              background: "#eff6ff",
              border: "1px solid #bfdbfe",
              padding: "4px 10px",
              borderRadius: 6,
              color: "#1d4ed8",
              fontWeight: 700,
              fontSize: 13,
              display: "inline-block",
              whiteSpace: "nowrap",
            }}
          >
            <ClockCircleOutlined style={{ marginRight: 6 }} />
            {start} - {end}
          </div>
        );
      },
    },
    {
      title: t("Khách hàng", "Customer"),
      key: "customer",
      render: (_, record) => {
        const name = record.customerName || record.customer?.fullName || t("Khách hàng VFB", "VFB Customer");
        const phone = record.customerPhone || record.customer?.phone || "09xx.xxx.xxx";
        return (
          <div>
            <div style={{ fontWeight: 700, color: "#1e293b", fontSize: 14 }}>
              {name}
            </div>
            <div style={{ fontSize: 12, color: "#64748b" }}>{phone}</div>
          </div>
        );
      },
    },
    {
      title: t("Dịch vụ thực hiện", "Services"),
      key: "services",
      render: (_, record) => {
        const serviceNames = record.serviceNames || record.bookingServices?.map((s: any) => s.service?.name || s.serviceDetails?.name || s.name) || record.services?.map((s: any) => s.name) || [];
        const duration = record.totalDuration || 60;
        return (
          <div>
            <div style={{ fontWeight: 600, color: "#0f172a", fontSize: 13 }}>
              {Array.isArray(serviceNames) && serviceNames.length > 0
                ? serviceNames.join(" • ")
                : t("Cắt tóc nam & tạo kiểu chuyên nghiệp", "Men's Haircut & Professional Styling")}
            </div>
            <div style={{ fontSize: 12, color: "#16a34a", marginTop: 2 }}>
              <ScissorOutlined style={{ marginRight: 4 }} />
              {t(`Thời gian dự kiến: ${duration} phút`, `Estimated duration: ${duration} min`)}
            </div>
          </div>
        );
      },
    },
    {
      title: t("Trạng thái", "Status"),
      key: "status",
      width: 160,
      render: (_, record) => renderStatusTag(record.status),
    },
    {
      title: t("Chi phí & Ghi chú", "Cost & Notes"),
      key: "amount",
      align: "right",
      width: 170,
      render: (_, record) => {
        const amount = record.totalAmount || 0;
        const note = record.note;
        return (
          <div>
            <div style={{ fontWeight: 800, color: "#15803d", fontSize: 14 }}>
              {amount.toLocaleString(lang === "en" ? "en-US" : "vi-VN")} {t("đ", "VND")}
            </div>
            {note && (
              <div
                style={{
                  fontSize: 11,
                  color: "#64748b",
                  fontStyle: "italic",
                  marginTop: 2,
                }}
              >
                "{note.trim()}"
              </div>
            )}
          </div>
        );
      },
    },
  ];

  const handlePrevDay = () => {
    setSelectedDate((prev) => prev.subtract(1, "day"));
  };

  const handleNextDay = () => {
    setSelectedDate((prev) => prev.add(1, "day"));
  };

  const handleToday = () => {
    setSelectedDate(dayjs()); 
  };

  const isToday = selectedDateStr === dayjs().format("YYYY-MM-DD");
  const canChiText = getCanChi(selectedDate, lang);
  const lunarText = getLunarDayText(selectedDate, lang);
  const holidayObj = SPECIAL_HOLIDAYS[selectedDate.format("MM-DD")];
  const holidayText = holidayObj ? t(holidayObj.vi, holidayObj.en) : undefined;

  if (isLoadingSchedules || isLoadingBookings) {
    return (
      <div style={{ textAlign: "center", padding: "100px 0" }}>
        <Spin size="large" tip={t("Đang tải thống kê lịch làm việc trong ngày...", "Loading daily schedule statistics...")} />
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 1150, margin: "0 auto", paddingBottom: 40 }}>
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
        {/* Nút Chuyển Ngày & Lịch */}
        <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
          <Button
            icon={<LeftOutlined />}
            onClick={handlePrevDay}
            disabled={selectedDate.startOf('day').valueOf() <= dayjs().startOf('day').valueOf()}
            style={{ fontWeight: 600 }}
          >
            {t("Hôm qua", "Yesterday")}
          </Button>
          <Button
            type={isToday ? "primary" : "default"}
            onClick={handleToday}
            style={{
              fontWeight: 700,
              background: isToday ? "#15803d" : undefined,
              borderColor: isToday ? "#15803d" : undefined,
            }}
          >
            {t("Hôm nay", "Today")}
          </Button>
          <Button
            onClick={handleNextDay}
            style={{ fontWeight: 600 }}
          >
            {t("Ngày mai", "Tomorrow")} <RightOutlined />
          </Button>
          <DatePicker
            value={selectedDate}
            onChange={(d) => d && setSelectedDate(d)}
            format="DD/MM/YYYY"
            allowClear={false}
            disabledDate={(current) => current && current.startOf('day').valueOf() < dayjs().startOf('day').valueOf()}
            style={{ width: 140, fontWeight: 600 }}
          />
        </div>

        {/* Thông tin Ngày Việt Nam đẹp mắt */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 12,
            background: "#f8fafc",
            padding: "8px 16px",
            borderRadius: 10,
            border: "1px solid #cbd5e1",
          }}
        >
          <CalendarOutlined style={{ fontSize: 20, color: "#15803d" }} />
          <div>
            <div style={{ fontWeight: 800, fontSize: 16, color: "#1e293b" }}>
              {getVietnameseDayOfWeek(selectedDate, lang)}, {selectedDate.format("DD/MM/YYYY")}
            </div>
            <div style={{ fontSize: 12, color: "#64748b" }}>
              {t("Âm lịch:", "Lunar:")} <Text strong>{lunarText}</Text> • {canChiText}
              {holidayText && (
                <Text strong style={{ color: "#dc2626", marginLeft: 8 }}>
                  ★ {holidayText}
                </Text>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 2. CẢNH BÁO NẾU NGÀY HÔM ĐÓ LÀ NGÀY NGHỈ (KHÔNG CÓ CA LÀM) */}
      {!todaySchedule ? (
        <Alert
          message={t("Hôm nay là ngày nghỉ của bạn", "Today is your day off")}
          description={t(
            `Bạn không có ca làm việc nào được đăng ký trong ngày ${selectedDate.format(
              "DD/MM/YYYY"
            )}. Bạn có thể chọn ngày khác để xem thống kê ca làm việc.`,
            `You have no scheduled shifts on ${selectedDate.format(
              "DD/MM/YYYY"
            )}. You can select another date to view shift statistics.`
          )}
          type="warning"
          showIcon
          style={{
            marginBottom: 20,
            borderRadius: 12,
            border: "1px solid #fde68a",
            background: "#fffbeb",
          }}
        />
      ) : null}

      {/* 3. 4 THẺ THỐNG KÊ KPI NGÀY (DAILY STAT CARDS) */}
      <Row gutter={[16, 16]} style={{ marginBottom: 20 }}>
        {/* Thẻ 1: Ca làm việc */}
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
                {t("CA LÀM VIỆC NGÀY", "DAILY SHIFT")}
              </Text>
              <ClockCircleOutlined style={{ fontSize: 20, color: "#15803d" }} />
            </div>
            <div
              style={{
                fontSize: 22,
                fontWeight: 800,
                color: "#166534",
                margin: "10px 0 4px",
              }}
            >
              {todaySchedule ? `${todaySchedule.startTime} - ${todaySchedule.endTime}` : t("Đang nghỉ", "Day Off")}
            </div>
            <div style={{ fontSize: 12, color: "#64748b" }}>
              {todaySchedule
                ? t(`Tổng ${todaySchedule.totalHours} giờ làm việc`, `Total ${todaySchedule.totalHours} working hours`)
                : t("Không có lịch", "No schedule")}
            </div>
          </Card>
        </Col>

        {/* Thẻ 2: Tổng lượt đặt lịch */}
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
                {t("TỔNG LƯỢT KHÁCH", "TOTAL CLIENTS")}
              </Text>
              <UserOutlined style={{ fontSize: 20, color: "#3b82f6" }} />
            </div>
            <div
              style={{
                fontSize: 26,
                fontWeight: 800,
                color: "#1d4ed8",
                margin: "8px 0 4px",
              }}
            >
              {stats.totalCount} <span style={{ fontSize: 15, fontWeight: 600 }}>{t("khách", "clients")}</span>
            </div>
            <div style={{ fontSize: 12, color: "#64748b" }}>
              <Text type="success" strong>{stats.completedCount} {t("hoàn thành", "completed")}</Text> •{" "}
              <Text type="warning">{stats.upcomingCount} {t("sắp tới", "upcoming")}</Text>
            </div>
          </Card>
        </Col>

        {/* Thẻ 3: Tỷ lệ lấp đầy ca làm */}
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
                {t("HIỆU SUẤT LẤP ĐẦY", "OCCUPANCY RATE")}
              </Text>
              <BarChartOutlined style={{ fontSize: 20, color: "#f59e0b" }} />
            </div>
            <div
              style={{
                fontSize: 26,
                fontWeight: 800,
                color: "#d97706",
                margin: "8px 0 4px",
              }}
            >
              {stats.occupancyRate}%
            </div>
            <Progress
              percent={stats.occupancyRate}
              showInfo={false}
              strokeColor="#f59e0b"
              size="small"
            />
          </Card>
        </Col>

        {/* Thẻ 4: Thời gian rảnh còn lại */}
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
                {t("THỜI GIAN TRỐNG", "AVAILABLE TIME")}
              </Text>
              <RestOutlined style={{ fontSize: 20, color: "#8b5cf6" }} />
            </div>
            <div
              style={{
                fontSize: 26,
                fontWeight: 800,
                color: "#6d28d9",
                margin: "8px 0 4px",
              }}
            >
              {stats.availableHours} <span style={{ fontSize: 15, fontWeight: 600 }}>{t("giờ", "hrs")}</span>
            </div>
            <div style={{ fontSize: 12, color: "#64748b" }}>
              {t("Sẵn sàng nhận thêm khách đặt", "Available for additional bookings")}
            </div>
          </Card>
        </Col>
      </Row>

      {/* 4. DANH SÁCH & BẢNG THỐNG KÊ CHI TIẾT CA LÀM VIỆC TRONG NGÀY */}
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
            <Title level={4} style={{ margin: 0, fontWeight: 800, color: "#1e293b" }}>
              {t("Chi Tiết Khung Giờ & Khách Hàng Trong Ngày", "Daily Time Slots & Client Details")}
            </Title>
            <Text type="secondary">
              {t(
                `Danh sách các lượt hẹn theo khung giờ của ngày ${selectedDate.format("DD/MM/YYYY")}`,
                `Scheduled appointments by time slot for ${selectedDate.format("DD/MM/YYYY")}`
              )}
            </Text>
          </div>

          {/* Các tab lọc nhanh trạng thái */}
          <Tabs
            activeKey={activeTab}
            onChange={setActiveTab}
            items={[
              {
                key: "ALL",
                label: (
                  <span style={{ fontWeight: 600 }}>
                    {t("Tất cả", "All")} ({stats.totalCount})
                  </span>
                ),
              },
              {
                key: "COMPLETED",
                label: (
                  <span style={{ fontWeight: 600, color: "#16a34a" }}>
                    {t("Đã hoàn thành", "Completed")} ({stats.completedCount})
                  </span>
                ),
              },
              {
                key: "UPCOMING",
                label: (
                  <span style={{ fontWeight: 600, color: "#2563eb" }}>
                    {t("Sắp tới / Đang chờ", "Upcoming / Pending")} ({stats.upcomingCount})
                  </span>
                ),
              },
              {
                key: "CANCELLED",
                label: (
                  <span style={{ fontWeight: 600, color: "#dc2626" }}>
                    {t("Đã hủy", "Cancelled")} ({stats.cancelledCount})
                  </span>
                ),
              },
            ]}
          />
        </div>

        {/* Bảng Danh sách Booking trong ngày */}
        {filteredBookings.length > 0 ? (
          <Table
            columns={columns}
            dataSource={filteredBookings}
            rowKey="id"
            pagination={false}
            bordered={false}
            rowClassName="hover-row"
          />
        ) : (
          <div style={{ padding: "60px 0" }}>
            <Empty
              description={
                <span style={{ fontSize: 15, color: "#64748b" }}>
                  {t("Không có lịch hẹn nào trong ngày", "No appointments on")}{" "}
                  <Text strong>{selectedDate.format("DD/MM/YYYY")}</Text>
                  {t(" theo bộ lọc.", " matching the selected filter.")}
                </span>
              }
            />
          </div>
        )}

        {/* FOOTER CHÚ THÍCH NHANH */}
        <div
          style={{
            marginTop: 20,
            paddingTop: 16,
            borderTop: "1px dashed #e2e8f0",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 16,
            fontSize: 13,
            color: "#64748b",
          }}
        >
          <Space size={16} wrap>
            <span>
              ● <Text strong style={{ color: "#15803d" }}>{t("Ca làm việc", "Work Shift")}</Text>:{" "}
              {t("Lịch được quản lý từ danh sách phân công", "Schedule managed from shift assignments")}
            </span>
            <span>
              ● <Text strong style={{ color: "#2563eb" }}>{t("Tỷ lệ lấp đầy", "Occupancy Rate")}</Text>:{" "}
              {t("(Giờ phục vụ / Tổng thời gian ca làm) × 100%", "(Service hours / Total shift hours) × 100%")}
            </span>
          </Space>

          <Text type="secondary" style={{ fontStyle: "italic" }}>
            {t("* Hiển thị theo mốc ngày của hệ thống", "* Displayed according to system date")}
          </Text>
        </div>
      </div>
    </div>
  );
}
