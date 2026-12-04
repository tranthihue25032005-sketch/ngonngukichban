import { useState, useMemo } from "react";
import { Select, Button, Typography, Modal, Alert, message, Tag, Space } from "antd";
import {
  LeftOutlined,
  RightOutlined,
  CheckCircleFilled,
  CloseCircleFilled,
  CalendarOutlined,
  LockOutlined,
  UserOutlined,
  WarningOutlined,
} from "@ant-design/icons";
import dayjs from "dayjs";
import { useLanguage } from "../../contexts/LanguageContext";

const { Text } = Typography;

// Mảng Thiên Can và Địa Chi để tính Can Chi chuẩn lịch Việt Nam
const CAN_LIST = ["Giáp", "Ất", "Bính", "Đinh", "Mậu", "Kỷ", "Canh", "Tân", "Nhâm", "Quý"];
const CHI_LIST = ["Tý", "Sửu", "Dần", "Mão", "Thìn", "Tỵ", "Ngọ", "Mùi", "Thân", "Dậu", "Tuất", "Hợi"];
const CAN_LIST_EN = ["Wood", "Wood", "Fire", "Fire", "Earth", "Earth", "Metal", "Metal", "Water", "Water"];
const CHI_LIST_EN = ["Rat", "Ox", "Tiger", "Cat", "Dragon", "Snake", "Horse", "Goat", "Monkey", "Rooster", "Dog", "Pig"];
const EN_MONTHS_FULL = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
const EN_MONTHS_SHORT = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

// Mốc chuẩn: 01/07/2026 là ngày Bính Tý (Can=2 "Bính", Chi=0 "Tý")
const REF_DATE = dayjs("2026-07-01");
const REF_CAN = 2; // Bính
const REF_CHI = 0; // Tý

// Danh sách ngày lễ/kỷ niệm tiêu biểu
const SPECIAL_HOLIDAYS: Record<string, { vi: string; en: string }> = {
  "07-11": { vi: "Ngày dân số thế giới", en: "World Population Day" },
  "07-27": { vi: "Ngày Thương binh liệt sĩ", en: "War Invalids & Martyrs Day" },
  "07-28": { vi: "Ngày thành lập công đoàn VN", en: "Vietnam Trade Union Day" },
  "09-02": { vi: "Quốc khánh", en: "National Day" },
  "04-30": { vi: "Giải phóng miền Nam", en: "Reunification Day" },
  "05-01": { vi: "Quốc tế lao động", en: "International Workers' Day" },
};

// Các ngày mẫu có chấm xanh (Hoàng đạo mặc định)
const HOANG_DAO_DAYS = [2, 3, 4, 9, 10, 16, 17, 18, 23, 24, 28, 30];

// Dữ liệu mẫu: Danh sách ngày đồng nghiệp đã đăng ký Nghỉ trước (trong 2 tuần 03/08 - 16/08/2026)
const COLLEAGUE_OFF_DAYS: Record<string, { barberName: string }> = {
  "2026-08-05": { barberName: "Tuấn Barber" },
  "2026-08-11": { barberName: "Hùng Barber" },
  "2026-08-14": { barberName: "Tuấn Barber" },
};

// Hàm tính Can Chi cho ngày bất kỳ
function getCanChi(date: dayjs.Dayjs, lang: "vi" | "en" = "vi"): string {
  const diffDays = date.startOf("day").diff(REF_DATE, "day");
  const canIdx = ((REF_CAN + diffDays) % 10 + 10) % 10;
  const chiIdx = ((REF_CHI + diffDays) % 12 + 12) % 12;
  return lang === "en"
    ? `${CAN_LIST_EN[canIdx]} ${CHI_LIST_EN[chiIdx]}`
    : `${CAN_LIST[canIdx]} ${CHI_LIST[chiIdx]}`;
}

// Hàm tính Ngày Âm lịch mô phỏng chính xác theo hình lịch tháng 07/2026
function getLunarDayText(date: dayjs.Dayjs): { text: string; isFirstDay: boolean } {
  const dateStr = date.format("YYYY-MM-DD");
  if (dateStr === "2026-07-01") return { text: "17/5", isFirstDay: false };
  if (dateStr === "2026-07-14") return { text: "1/6", isFirstDay: true };

  if (date.year() === 2026 && date.month() === 6) {
    const dayNum = date.date();
    if (dayNum < 14) {
      return { text: String(dayNum + 16), isFirstDay: false };
    }
    return { text: String(dayNum - 13), isFirstDay: false };
  }

  const diff = ((date.diff(dayjs("2026-07-14"), "day") % 30) + 30) % 30;
  const lunarDay = diff + 1;
  if (lunarDay === 1) return { text: "1/" + ((date.month() + 1) % 12 || 12), isFirstDay: true };
  return { text: String(lunarDay), isFirstDay: false };
}

// Hàm tính mốc 2 Tuần Tiếp Theo (Bắt đầu từ Thứ 2 tuần sau đến Chủ nhật của 2 tuần sau = 14 ngày)
function getAllowedNextTwoWeeks(refDate: dayjs.Dayjs) {
  const dayOfWeek = refDate.day(); // 0: CN, 1: T2, ..., 6: T7
  const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  const startOfThisWeek = refDate.add(diffToMonday, "day").startOf("day");
  const startOfNextWeek = startOfThisWeek.add(7, "day").startOf("day");
  const endOfNextTwoWeeks = startOfNextWeek.add(13, "day").endOf("day");
  return { startOfNextWeek, endOfNextTwoWeeks };
}

export default function BarberSchedulePage() {
  const { t, lang } = useLanguage();
  const [currentMonth, setCurrentMonth] = useState(dayjs().year(2026).month(6)); // Mặc định tháng 07/2026

  // Chế độ đăng ký lịch làm việc
  const [isRegistering, setIsRegistering] = useState(false);

  // Bản đồ trạng thái của ngày: "work" (Làm việc) | "off" (Nghỉ)
  const [workStatusMap, setWorkStatusMap] = useState<Record<string, "work" | "off">>({});

  // Modal chọn trạng thái cho ngày
  const [selectedDay, setSelectedDay] = useState<dayjs.Dayjs | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Mốc chuẩn của lịch mẫu: 28/07/2026 -> 2 Tuần tiếp theo từ Thứ 2 (03/08/2026) đến Chủ nhật (16/08/2026)
  const allowedRange = useMemo(() => {
    const anchorDate = dayjs("2026-07-28");
    return getAllowedNextTwoWeeks(anchorDate);
  }, []);

  // Tính số ngày nghỉ hiện tại đã chọn trong hạn mức 2 ngày
  const currentOffCount = useMemo(() => {
    return Object.values(workStatusMap).filter((v) => v === "off").length;
  }, [workStatusMap]);

  // Tính số ngày đi làm trong 2 tuần (14 ngày trừ số ngày nghỉ)
  const currentWorkCount = useMemo(() => {
    return 14 - currentOffCount;
  }, [currentOffCount]);

  // Tạo lưới ngày của tháng được chọn (gồm ngày bù trước và sau cho đủ 7 cột)
  const calendarDays = useMemo(() => {
    const startOfMonth = currentMonth.startOf("month");
    const endOfMonth = currentMonth.endOf("month");

    const firstDayWeekIndex = (startOfMonth.day() + 6) % 7;
    const totalDaysInMonth = endOfMonth.date();

    const days: Array<{
      date: dayjs.Dayjs;
      isCurrentMonth: boolean;
      dayNumber: number;
    }> = [];

    for (let i = firstDayWeekIndex - 1; i >= 0; i--) {
      const d = startOfMonth.subtract(i + 1, "day");
      days.push({ date: d, isCurrentMonth: false, dayNumber: d.date() });
    }

    for (let i = 1; i <= totalDaysInMonth; i++) {
      const d = startOfMonth.date(i);
      days.push({ date: d, isCurrentMonth: true, dayNumber: i });
    }

    const remainingCells = (7 - (days.length % 7)) % 7;
    for (let i = 1; i <= remainingCells; i++) {
      const d = endOfMonth.add(i, "day");
      days.push({ date: d, isCurrentMonth: false, dayNumber: d.date() });
    }

    return days;
  }, [currentMonth]);

  const handlePrevMonth = () => {
    setCurrentMonth((prev) => prev.subtract(1, "month"));
  };

  const handleNextMonth = () => {
    setCurrentMonth((prev) => prev.add(1, "month"));
  };

  const handleToggleRegisterMode = () => {
    setIsRegistering((prev) => !prev);
  };

  const isDateInAllowedRange = (d: dayjs.Dayjs) => {
    const dateVal = d.startOf("day").valueOf();
    return (
      dateVal >= allowedRange.startOfNextWeek.valueOf() &&
      dateVal <= allowedRange.endOfNextTwoWeeks.valueOf()
    );
  };

  const handleDayClick = (item: {
    date: dayjs.Dayjs;
    isCurrentMonth: boolean;
  }) => {
    if (!isRegistering) return;

    // Kiểm tra có nằm trong 2 Tuần Tiếp Theo (Thứ 2 đến Chủ nhật) hay không
    if (!isDateInAllowedRange(item.date)) {
      message.warning(
        t(
          `Bạn chỉ được phép đăng ký trong 2 tuần tiếp theo (từ Thứ 2, ${allowedRange.startOfNextWeek.format(
            "DD/MM/YYYY"
          )} đến Chủ nhật, ${allowedRange.endOfNextTwoWeeks.format("DD/MM/YYYY")})!`,
          `You can only register within the next 2 weeks (from Monday, ${allowedRange.startOfNextWeek.format(
            "DD/MM/YYYY"
          )} to Sunday, ${allowedRange.endOfNextTwoWeeks.format("DD/MM/YYYY")})!`
        )
      );
      return;
    }

    setSelectedDay(item.date);
    setIsModalOpen(true);
  };

  const handleSelectStatus = (status: "work" | "off") => {
    if (!selectedDay) return;
    const dateStr = selectedDay.format("YYYY-MM-DD");
    const colleagueOff = COLLEAGUE_OFF_DAYS[dateStr];

    // Kiểm tra điều kiện 1: Nếu chọn NGHỈ mà đồng nghiệp đã đăng ký nghỉ ngày này trước -> KHÔNG CHO PHÉP NGHỈ TRÙNG
    if (status === "off" && colleagueOff) {
      message.error(
        t(
          `Không thể đăng ký nghỉ! Đồng nghiệp (${colleagueOff.barberName}) đã đăng ký nghỉ ngày này. Tiệm không cho phép nghỉ trùng!`,
          `Cannot request day off! Your colleague (${colleagueOff.barberName}) has already requested off on this day. Overlapping days off are not allowed!`
        )
      );
      return;
    }

    // Kiểm tra điều kiện 2: Chỉ được nghỉ tối đa 2 ngày trong 2 tuần
    if (
      status === "off" &&
      workStatusMap[dateStr] !== "off" &&
      currentOffCount >= 2
    ) {
      message.warning(
        t(
          `Bạn đã dùng hết hạn mức nghỉ 2 ngày trong 2 tuần (Đã chọn nghỉ ${currentOffCount}/2 ngày)! Hãy hủy nghỉ ở ngày khác trước.`,
          `You have used your 2-day off limit for these 2 weeks (${currentOffCount}/2 days selected)! Please cancel another day off first.`
        )
      );
      return;
    }

    setWorkStatusMap((prev) => ({
      ...prev,
      [dateStr]: status,
    }));
    setIsModalOpen(false);
  };

  const handleClearStatus = () => {
    if (!selectedDay) return;
    const dateStr = selectedDay.format("YYYY-MM-DD");
    setWorkStatusMap((prev) => {
      const next = { ...prev };
      delete next[dateStr];
      return next;
    });
    setIsModalOpen(false);
  };

  const selectedDateStr = selectedDay?.format("YYYY-MM-DD") || "";
  const colleagueInfoForSelectedDay = COLLEAGUE_OFF_DAYS[selectedDateStr];

  return (
    <div style={{ maxWidth: 1050, margin: "0 auto", paddingBottom: 40 }}>
      {/* Thông báo hướng dẫn & Hạn mức ngày nghỉ khi bật chế độ đăng ký */}
      {isRegistering && (
        <Alert
          message={
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 8 }}>
              <span style={{ fontWeight: 700, fontSize: 15 }}>
                {t("Chế độ Đăng ký làm việc — 2 Tuần tiếp theo", "Schedule Registration Mode — Next 2 Weeks")}
              </span>
              <Space>
                <Tag color={currentOffCount >= 2 ? "red" : "orange"} style={{ fontWeight: 700, fontSize: 13, padding: "2px 8px" }}>
                  {t(`Hạn mức nghỉ: ${currentOffCount} / 2 ngày`, `Days off quota: ${currentOffCount} / 2 days`)}
                </Tag>
              </Space>
            </div>
          }
          description={
            <div style={{ marginTop: 6, fontSize: 13, lineHeight: 1.5 }}>
              <div>
                • <Text strong>{t("Phạm vi mở:", "Open window:")}</Text>{" "}
                {t(
                  `Từ Thứ 2 (${allowedRange.startOfNextWeek.format("DD/MM/YYYY")}) đến Chủ nhật (${allowedRange.endOfNextTwoWeeks.format("DD/MM/YYYY")}).`,
                  `From Monday (${allowedRange.startOfNextWeek.format("DD/MM/YYYY")}) to Sunday (${allowedRange.endOfNextTwoWeeks.format("DD/MM/YYYY")}).`
                )}
              </div>
              <div>
                • <Text strong>{t("Quy định nghỉ phép:", "Leave policy:")}</Text>{" "}
                {t("Chỉ được phép nghỉ tối đa ", "You may take up to ")}
                <Text strong style={{ color: "#dc2626" }}>{t("2 ngày", "2 days")}</Text>
                {t(" trong 2 tuần này. ", " off during these 2 weeks. ")}
                <Text underline>{t("Không được đăng ký nghỉ trùng", "Overlapping days off are not allowed")}</Text>
                {t(" với ngày mà đồng nghiệp đã đăng ký trước.", " with dates already booked off by colleagues.")}
              </div>
            </div>
          }
          type="info"
          showIcon
          style={{
            marginBottom: 16,
            borderRadius: 8,
            border: "1px solid #93c5fd",
            background: "#eff6ff",
          }}
        />
      )}

      {/* Khung Giao Diện Lịch Chấm Công Chuẩn Việt Nam */}
      <div
        style={{
          background: "#fff",
          borderRadius: 12,
          boxShadow: "0 6px 20px rgba(0,0,0,0.06)",
          border: "1px solid #e2e8f0",
          overflow: "hidden",
        }}
      >
        {/* HEADER XANH LÁ CHUẨN GIAO DIỆN */}
        <div
          style={{
            background: "#28a745",
            padding: "16px 24px",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 16,
            color: "#fff",
          }}
        >
          {/* Nút lùi/tới và Tiêu đề tháng */}
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <Button
              shape="circle"
              icon={<LeftOutlined style={{ fontWeight: 800, color: "#28a745" }} />}
              onClick={handlePrevMonth}
              style={{
                background: "#fff",
                border: "none",
                width: 36,
                height: 36,
                boxShadow: "0 2px 6px rgba(0,0,0,0.15)",
              }}
            />
            <h2
              style={{
                color: "#fff",
                margin: 0,
                fontSize: 24,
                fontWeight: 800,
                textTransform: "uppercase",
                letterSpacing: 0.5,
              }}
            >
              {t(
                `THÁNG ${currentMonth.format("MM - YYYY")}`,
                `${EN_MONTHS_FULL[currentMonth.month()]} - ${currentMonth.format("YYYY")}`
              )}
            </h2>
            <Button
              shape="circle"
              icon={<RightOutlined style={{ fontWeight: 800, color: "#28a745" }} />}
              onClick={handleNextMonth}
              style={{
                background: "#fff",
                border: "none",
                width: 36,
                height: 36,
                boxShadow: "0 2px 6px rgba(0,0,0,0.15)",
              }}
            />
          </div>

          {/* Chọn nhanh tháng, năm và Nút Đăng ký làm việc / Hoàn tất */}
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <Select
              value={currentMonth.month() + 1}
              onChange={(val) => setCurrentMonth((prev) => prev.month(val - 1))}
              style={{ width: 110 }}
              options={Array.from({ length: 12 }, (_, i) => ({
                label: t(`Tháng ${i + 1}`, EN_MONTHS_SHORT[i]),
                value: i + 1,
              }))}
            />
            <Select
              value={currentMonth.year()}
              onChange={(val) => setCurrentMonth((prev) => prev.year(val))}
              style={{ width: 95 }}
              options={[2025, 2026, 2027].map((y) => ({
                label: String(y),
                value: y,
              }))}
            />
            <Button
              type="primary"
              onClick={handleToggleRegisterMode}
              style={{
                background: isRegistering ? "#fb8c00" : "#1e7e34",
                borderColor: isRegistering ? "#fb8c00" : "#1e7e34",
                fontWeight: 700,
                padding: "0 20px",
                height: 32,
                boxShadow: isRegistering
                  ? "0 0 10px rgba(251, 140, 0, 0.6)"
                  : undefined,
              }}
            >
              {isRegistering
                ? t("✓ Hoàn tất đăng ký", "✓ Finish Registration")
                : t("Đăng ký làm việc", "Register Schedule")}
            </Button>
          </div>
        </div>

        {/* TIÊU ĐỀ 7 THỨ TRONG TUẦN (Từ Thứ 2 đến Chủ nhật) */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(7, 1fr)",
            background: "#f8fafc",
            borderBottom: "1px solid #e2e8f0",
          }}
        >
          {[
            t("Thứ hai", "Monday"),
            t("Thứ ba", "Tuesday"),
            t("Thứ tư", "Wednesday"),
            t("Thứ năm", "Thursday"),
            t("Thứ sáu", "Friday"),
            t("Thứ bảy", "Saturday"),
            t("Chủ nhật", "Sunday"),
          ].map(
            (dayName, idx) => (
              <div
                key={idx}
                style={{
                  padding: "12px 8px",
                  textAlign: "center",
                  fontWeight: 600,
                  fontSize: 15,
                  color: idx >= 5 ? "#dc2626" : "#475569",
                  borderRight: idx < 6 ? "1px solid #e2e8f0" : "none",
                }}
              >
                {dayName}
              </div>
            )
          )}
        </div>

        {/* LƯỚI NGÀY TRONG THÁNG */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(7, 1fr)",
            borderBottom: "1px solid #e2e8f0",
          }}
        >
          {calendarDays.map((item, index) => {
            const dateStr = item.date.format("YYYY-MM-DD");
            const status = workStatusMap[dateStr]; // "work" hoặc "off"
            const colleagueOff = COLLEAGUE_OFF_DAYS[dateStr]; // Thông tin đồng nghiệp nghỉ

            // Kiểm tra ngày có trong phạm vi 2 Tuần Tiếp Theo hay không
            const isAllowed = isDateInAllowedRange(item.date);

            // Nổi bật ngày 28/07 như trong hình
            const isHighlighted =
              dateStr === "2026-07-28" && currentMonth.year() === 2026;
            const isHoangDao =
              item.isCurrentMonth && HOANG_DAO_DAYS.includes(item.dayNumber);
            const isWeekend = item.date.day() === 0 || item.date.day() === 6;
            const canChi = getCanChi(item.date, lang);
            const lunarObj = getLunarDayText(item.date);
            const holidayObj = SPECIAL_HOLIDAYS[item.date.format("MM-DD")];
            const holidayText = holidayObj ? t(holidayObj.vi, holidayObj.en) : undefined;

            const isRightEdge = (index + 1) % 7 === 0;

            // Màu nền và màu viền theo trạng thái Làm việc hay Nghỉ
            let cellBg = !item.isCurrentMonth
              ? "#f8fafc"
              : isHighlighted
              ? "#fff8e1"
              : "#fff";
            let cellBorder = isHighlighted ? "2px solid #fb8c00" : undefined;

            if (status === "work") {
              cellBg = "#f0fdf4";
              cellBorder = "2px solid #22c55e";
            } else if (status === "off") {
              cellBg = "#fef2f2";
              cellBorder = "2px solid #ef4444";
            }

            // Khi ở chế độ đăng ký, các ngày nằm ngoài 2 Tuần Tiếp Theo sẽ bị mờ đi
            const isDimmed = isRegistering && !isAllowed;
            if (isDimmed) {
              cellBg = "#f1f5f9";
            }

            return (
              <div
                key={dateStr}
                onClick={() => handleDayClick(item)}
                style={{
                  minHeight: 140,
                  padding: "10px 14px",
                  background: cellBg,
                  borderRight: !isRightEdge ? "1px solid #e2e8f0" : "none",
                  borderBottom: "1px solid #e2e8f0",
                  border: cellBorder,
                  cursor: isRegistering
                    ? isAllowed
                      ? "pointer"
                      : "not-allowed"
                    : "default",
                  opacity: isDimmed ? 0.45 : 1,
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  position: "relative",
                  transition: "all 0.15s",
                }}
              >
                {/* Dòng trên cùng: Số ngày Dương + Số ngày Âm & Dấu chấm */}
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "flex-start",
                  }}
                >
                  <span
                    style={{
                      fontSize: 26,
                      fontWeight: 800,
                      lineHeight: 1,
                      color: !item.isCurrentMonth
                        ? "#cbd5e1"
                        : holidayText || isWeekend
                        ? "#dc2626"
                        : "#1e293b",
                    }}
                  >
                    {item.dayNumber < 10 ? `0${item.dayNumber}` : item.dayNumber}
                  </span>

                  {/* Góc phải trên: Ngày âm & chấm Hoàng đạo hoặc biểu tượng khóa */}
                  <div style={{ textAlign: "right", lineHeight: 1.2 }}>
                    {isDimmed ? (
                      <LockOutlined
                        style={{ fontSize: 14, color: "#94a3b8" }}
                        title={t("Ngoài phạm vi 2 tuần tiếp theo", "Outside the next 2-week window")}
                      />
                    ) : (
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "flex-end",
                          gap: 4,
                        }}
                      >
                        <span
                          style={{
                            width: 6,
                            height: 6,
                            borderRadius: "50%",
                            background:
                              status === "work"
                                ? "#22c55e"
                                : status === "off"
                                ? "#ef4444"
                                : isHoangDao
                                ? "#28a745"
                                : "#94a3b8",
                            display: "inline-block",
                          }}
                        />
                        <span
                          style={{
                            fontSize: 14,
                            color: lunarObj.isFirstDay ? "#dc2626" : "#64748b",
                            fontWeight: 600,
                          }}
                        >
                          {lunarObj.text}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Dòng giữa: Ngày Lễ & Can Chi */}
                <div style={{ marginTop: 8 }}>
                  {lunarObj.isFirstDay && (
                    <div
                      style={{
                        fontSize: 11,
                        color: "#dc2626",
                        fontWeight: 700,
                        marginBottom: 2,
                      }}
                    >
                      {t("Ngày mồng 1", "1st Lunar Day")}
                    </div>
                  )}

                  {holidayText && (
                    <div
                      style={{
                        fontSize: 11,
                        color: "#dc2626",
                        fontWeight: 700,
                        lineHeight: 1.2,
                        marginBottom: 4,
                      }}
                    >
                      {holidayText}
                    </div>
                  )}

                  <div
                    style={{
                      fontSize: 13,
                      color: !item.isCurrentMonth ? "#cbd5e1" : "#64748b",
                    }}
                  >
                    {canChi}
                  </div>
                </div>

                {/* Dòng dưới cùng: Hiển thị Badge "Làm việc", "Nghỉ", Đồng nghiệp nghỉ hoặc mở đăng ký */}
                <div
                  style={{
                    marginTop: 6,
                    display: "flex",
                    flexDirection: "column",
                    gap: 4,
                  }}
                >
                  {colleagueOff && item.isCurrentMonth && (
                    <div
                      style={{
                        background: "#fff7ed",
                        color: "#c2410c",
                        border: "1px solid #ffedd5",
                        padding: "2px 6px",
                        borderRadius: 4,
                        fontSize: 10,
                        fontWeight: 700,
                        display: "flex",
                        alignItems: "center",
                        gap: 3,
                      }}
                      title={t(
                        `${colleagueOff.barberName} đã đăng ký nghỉ ngày này`,
                        `${colleagueOff.barberName} has registered a day off on this date`
                      )}
                    >
                      <UserOutlined />
                      <span>{t(`${colleagueOff.barberName} nghỉ`, `${colleagueOff.barberName} off`)}</span>
                    </div>
                  )}

                  {status === "work" && (
                    <div
                      style={{
                        background: "#dcfce7",
                        color: "#15803d",
                        border: "1px solid #bbf7d0",
                        padding: "2px 8px",
                        borderRadius: 6,
                        fontSize: 12,
                        fontWeight: 700,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: 5,
                      }}
                    >
                      <CheckCircleFilled />
                      <span>{t("Làm việc", "Working")}</span>
                    </div>
                  )}

                  {status === "off" && (
                    <div
                      style={{
                        background: "#fee2e2",
                        color: "#dc2626",
                        border: "1px solid #fecaca",
                        padding: "2px 8px",
                        borderRadius: 6,
                        fontSize: 12,
                        fontWeight: 700,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: 5,
                      }}
                    >
                      <CloseCircleFilled />
                      <span>{t("Nghỉ", "Day Off")}</span>
                    </div>
                  )}

                  {!status && isRegistering && isAllowed && !colleagueOff && (
                    <div
                      style={{
                        background: "#f0fdf4",
                        color: "#166534",
                        border: "1px dashed #22c55e",
                        padding: "1px 6px",
                        borderRadius: 4,
                        fontSize: 11,
                        textAlign: "center",
                      }}
                    >
                      {t("Mở đăng ký", "Open")}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* FOOTER CHÚ THÍCH */}
        <div
          style={{
            padding: "14px 24px",
            background: "#fff",
            display: "flex",
            alignItems: "center",
            gap: 24,
            fontSize: 14,
            color: "#475569",
            flexWrap: "wrap",
          }}
        >
          <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span
              style={{
                width: 10,
                height: 10,
                borderRadius: "50%",
                background: "#28a745",
                display: "inline-block",
              }}
            />
            <Text strong style={{ color: "#166534", fontSize: 15 }}>
              {t(`Số ngày đi làm: ${currentWorkCount} ngày`, `Working days: ${currentWorkCount} days`)}
            </Text>
          </span>

          <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span
              style={{
                width: 10,
                height: 10,
                borderRadius: "50%",
                background: "#ef4444",
                display: "inline-block",
              }}
            />
            <Text strong style={{ color: "#991b1b", fontSize: 15 }}>
              {t(`Số ngày nghỉ: ${currentOffCount} / 2 ngày`, `Days off: ${currentOffCount} / 2 days`)}
            </Text>
          </span>

          <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span
              style={{
                width: 12,
                height: 12,
                background: "#fff7ed",
                border: "1px solid #c2410c",
                display: "inline-block",
                borderRadius: 2,
              }}
            />
            <Text style={{ color: "#c2410c", fontWeight: 600 }}>
              {t("Đồng nghiệp nghỉ (Không thể nghỉ trùng)", "Colleague off (No overlapping leave)")}
            </Text>
          </span>

          <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <LockOutlined style={{ color: "#94a3b8" }} />
            <Text type="secondary">{t("Ngoài phạm vi 2 tuần tiếp theo", "Outside the next 2-week window")}</Text>
          </span>
        </div>
      </div>

      {/* MODAL CHỌN LÀM VIỆC HOẶC NGHỈ */}
      <Modal
        title={
          selectedDay && (
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <CalendarOutlined style={{ color: "#28a745", fontSize: 20 }} />
              <span style={{ fontWeight: 700, fontSize: 18 }}>
                {t(
                  `Chọn trạng thái — Ngày ${selectedDay.format("DD/MM/YYYY")}`,
                  `Select Status — ${selectedDay.format("DD/MM/YYYY")}`
                )}
              </span>
            </div>
          )
        }
        open={isModalOpen}
        onCancel={() => setIsModalOpen(false)}
        footer={[
          workStatusMap[selectedDay?.format("YYYY-MM-DD") || ""] ? (
            <Button key="clear" onClick={handleClearStatus}>
              {t("Xóa lựa chọn", "Clear Selection")}
            </Button>
          ) : null,
          <Button key="cancel" onClick={() => setIsModalOpen(false)}>
            {t("Đóng", "Close")}
          </Button>,
        ]}
        centered
        width={450}
      >
        {selectedDay && (
          <div style={{ paddingTop: 12 }}>
            {/* Cảnh báo nếu đồng nghiệp đã nghỉ ngày này */}
            {colleagueInfoForSelectedDay && (
              <Alert
                message={t("Đồng nghiệp đã đăng ký nghỉ ngày này", "A colleague has already taken this day off")}
                description={t(
                  `Đồng nghiệp "${colleagueInfoForSelectedDay.barberName}" đã nghỉ ngày này trước đó. Theo quy định tiệm, bạn không thể chọn NGHỈ trùng ngày.`,
                  `Colleague "${colleagueInfoForSelectedDay.barberName}" has already booked this day off. Per shop policy, overlapping days off are not permitted.`
                )}
                type="warning"
                showIcon
                icon={<WarningOutlined style={{ color: "#d97706" }} />}
                style={{
                  marginBottom: 16,
                  borderRadius: 8,
                  border: "1px solid #fde68a",
                  background: "#fffbeb",
                }}
              />
            )}

            <div
              style={{
                background: "#f8fafc",
                padding: "10px 14px",
                borderRadius: 8,
                marginBottom: 20,
                color: "#475569",
                fontSize: 14,
              }}
            >
              {t("Ngày ", "Date ")}
              <Text strong>{selectedDay.format("DD/MM/YYYY")}</Text> (
              {getCanChi(selectedDay, lang)}) —{" "}
              {t(
                "Bạn muốn đăng ký làm việc hay xin nghỉ trong ngày này?",
                "Would you like to register to work or request a day off on this date?"
              )}
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: 16,
              }}
            >
              {/* Lựa chọn 1: Làm việc */}
              <div
                onClick={() => handleSelectStatus("work")}
                style={{
                  border: "2px solid #22c55e",
                  background: "#f0fdf4",
                  borderRadius: 12,
                  padding: "20px 16px",
                  textAlign: "center",
                  cursor: "pointer",
                  transition: "all 0.2s",
                }}
              >
                <CheckCircleFilled
                  style={{ fontSize: 36, color: "#16a34a", marginBottom: 8 }}
                />
                <div
                  style={{
                    fontSize: 17,
                    fontWeight: 800,
                    color: "#166534",
                    marginBottom: 4,
                  }}
                >
                  {t("Làm việc", "Work")}
                </div>
                <div style={{ fontSize: 12, color: "#15803d" }}>
                  {t("Đăng ký ca làm tại tiệm", "Register work shift at shop")}
                </div>
              </div>

              {/* Lựa chọn 2: Nghỉ */}
              <div
                onClick={() => handleSelectStatus("off")}
                style={{
                  border:
                    colleagueInfoForSelectedDay || currentOffCount >= 2
                      ? "2px solid #cbd5e1"
                      : "2px solid #ef4444",
                  background:
                    colleagueInfoForSelectedDay || currentOffCount >= 2
                      ? "#f1f5f9"
                      : "#fef2f2",
                  borderRadius: 12,
                  padding: "20px 16px",
                  textAlign: "center",
                  cursor: "pointer",
                  opacity:
                    colleagueInfoForSelectedDay ||
                    (workStatusMap[selectedDateStr] !== "off" &&
                      currentOffCount >= 2)
                      ? 0.55
                      : 1,
                  transition: "all 0.2s",
                }}
              >
                <CloseCircleFilled
                  style={{
                    fontSize: 36,
                    color:
                      colleagueInfoForSelectedDay || currentOffCount >= 2
                        ? "#64748b"
                        : "#dc2626",
                    marginBottom: 8,
                  }}
                />
                <div
                  style={{
                    fontSize: 17,
                    fontWeight: 800,
                    color:
                      colleagueInfoForSelectedDay || currentOffCount >= 2
                        ? "#475569"
                        : "#991b1b",
                    marginBottom: 4,
                  }}
                >
                  {t("Nghỉ", "Day Off")}{" "}
                  {currentOffCount >= 2 && workStatusMap[selectedDateStr] !== "off"
                    ? t("(Hết phép)", "(Limit reached)")
                    : ""}
                </div>
                <div style={{ fontSize: 12, color: "#b91c1c" }}>
                  {colleagueInfoForSelectedDay
                    ? t("Đồng nghiệp đã nghỉ", "Colleague already off")
                    : t("Đăng ký nghỉ ngày này", "Request day off for this date")}
                </div>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
