import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import { bookingService } from "../../services/booking.service";
import BookingHistoryCard from "../../components/customer/history/BookingHistoryCard";
import { IBookingWithRelations } from "../../types/booking.type";
import { DatePicker, Pagination } from "antd";
import { Dayjs } from "dayjs";
import { useLanguage } from "../../contexts/LanguageContext";
import Atelier3DScene from "../../components/customer/Atelier3DScene";
import "../../assets/account-theme.css";

type TabType = "ALL" | "UPCOMING" | "COMPLETED" | "CANCELLED";

export default function HistoryPage() {
const { user } = useAuth();
  const { t } = useLanguage();
  const [activeTab, setActiveTab] = useState<TabType>("ALL");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(5);
  const [dateRange, setDateRange] = useState<[Dayjs | null, Dayjs | null] | null>(
    null
  );
  const navigate = useNavigate();

  const getStatusParam = (tab: TabType) => {
    if (tab === "UPCOMING") return "upcoming";
    if (tab === "COMPLETED") return "completed";
    if (tab === "CANCELLED") return "cancelled";
    return undefined; // ALL
  };

  // Fetch lịch sử của user với phân trang + lọc thời gian
  const { data: pagedResult, isLoading } = useQuery({
    queryKey: [
      "customerBookingsPaged",
      user?.id,
      activeTab,
      page,
      limit,
      dateRange ? dateRange[0]?.format("YYYY-MM-DD") : null,
      dateRange ? dateRange[1]?.format("YYYY-MM-DD") : null,
    ],
    queryFn: () =>
      bookingService.getCustomerBookingsPaged({
        status: getStatusParam(activeTab),
        page,
        limit,
        dateFrom:
          dateRange && dateRange[0]
            ? dateRange[0].format("YYYY-MM-DD")
            : undefined,
        dateTo:
          dateRange && dateRange[1]
            ? dateRange[1].format("YYYY-MM-DD")
            : undefined,
      }),
    enabled: !!user,
  });

  const bookings = (pagedResult?.data || []).slice().sort((a, b) => {
    const dateComp = (b.bookingDate || "").localeCompare(a.bookingDate || "");
    if (dateComp !== 0) return dateComp;
    const timeComp = (b.startTime || "").localeCompare(a.startTime || "");
    if (timeComp !== 0) return timeComp;
    return (b.id || 0) - (a.id || 0);
  });
  const total = pagedResult?.pagination?.total || 0;

  const handleTabChange = (tab: TabType) => {
    setActiveTab(tab);
    setPage(1);
  };

  const handleDateChange = (dates: any) => {
    setDateRange(dates);
    setPage(1);
  };

  const handleClearDate = () => {
    setDateRange(null);
    setPage(1);
  };

  const handleOpenDetail = (booking: IBookingWithRelations) => {
    navigate(`/user/history/${booking.id}`);
  };

  return (
    <div className="vf-subpage-root vf-account-page">
      <Atelier3DScene variant="contact" />

      <div className="vf-subpage-content">
        <section className="vf-subpage-hero">
          <div className="vf-subpage-container">
            <div className="vf-subpage-hero-inner">
              <div className="vf-3d-eyebrow">{t("LỊCH HẸN · VINTAGE FADE", "APPOINTMENTS · VINTAGE FADE")}</div>
              <h1 className="vf-3d-headline">
                {t("Lịch sử", "Booking")}
                <br />
                <em>{t("đặt lịch", "history")}</em>
              </h1>
              <p className="vf-3d-lead">
                {t("Theo dõi mọi lịch hẹn, thanh toán cọc và xem lại những lần chăm sóc của bạn.", "Track every appointment, pay deposits and revisit your past grooming sessions.")}
              </p>
            </div>
          </div>
        </section>

        <div className="vf-subpage-body">
          <div className="vf-subpage-container">
            <div className="vf-glass-panel vf-account-panel" style={{ marginBottom: 70 }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: "16px",
                  marginBottom: "26px",
                }}
              >
                <div className="vf-history-tabs">
                  {([
                    ["ALL", t("Tất cả", "All")],
                    ["UPCOMING", t("Sắp diễn ra", "Upcoming")],
                    ["COMPLETED", t("Đã hoàn thành", "Completed")],
                    ["CANCELLED", t("Đã hủy", "Cancelled")],
                  ] as [TabType, string][]).map(([key, label]) => (
                    <button
                      key={key}
                      className={`history-tab-btn ${activeTab === key ? "active" : ""}`}
                      onClick={() => handleTabChange(key)}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <div className="vf-history-filter">
                  <span className="vf-history-filter-label">{t("Lọc ngày:", "Filter by date:")}</span>
                  <DatePicker.RangePicker
                    value={dateRange}
                    onChange={handleDateChange}
                    format="DD/MM/YYYY"
                    placeholder={[t("Từ ngày", "From date"), t("Đến ngày", "To date")]}
                  />
                  {dateRange && (
                    <button type="button" onClick={handleClearDate} className="vf-ghost-btn">
                      {t("Xóa lọc", "Clear filter")}
                    </button>
                  )}
                </div>
              </div>

              {isLoading ? (
                <div style={{ textAlign: "center", padding: "60px 0", color: "rgba(255,255,255,0.6)" }}>
                  {t("Đang tải dữ liệu lịch hẹn...", "Loading your appointments...")}
                </div>
              ) : bookings.length === 0 ? (
                <div className="history-empty">
                  <div className="history-empty-icon">
                    <i className="ti-calendar"></i>
                  </div>
                  <p className="history-empty-text">
                    {dateRange
                      ? t("Không tìm thấy lịch hẹn nào trong khoảng thời gian đã chọn.", "No appointments found in the selected date range.")
                      : t("Bạn chưa có lịch hẹn nào ở đây.", "You don't have any appointments here yet.")}
                  </p>
                  <a href="/booking" className="vf-gold-btn">
                    {t("Đặt lịch ngay", "Book Now")}
                    <i className="ti-arrow-right" />
                  </a>
                </div>
              ) : (
                <>
                  <div className="history-list">
                    {bookings.map((b) => (
                      <BookingHistoryCard
                        key={b.id}
                        booking={b}
                        onClick={() => handleOpenDetail(b)}
                      />
                    ))}
                  </div>

                  {total > 0 && (
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "center",
                        alignItems: "center",
                        marginTop: "32px",
                      }}
                    >
                      <Pagination
                        current={page}
                        pageSize={limit}
                        total={total}
                        onChange={(newPage, newPageSize) => {
                          setPage(newPage);
                          setLimit(newPageSize > 20 ? 20 : newPageSize);
                        }}
                        showSizeChanger
                        pageSizeOptions={["5", "10", "15", "20"]}
                        showTotal={(tot, range) =>
                          t(`${range[0]}-${range[1]} trong tổng số ${tot} lịch hẹn`, `${range[0]}-${range[1]} of ${tot} appointments`)
                        }
                      />
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
