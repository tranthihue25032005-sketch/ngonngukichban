import DashboardStatsRow from "../../../components/admin/dashboard/DashboardStatsRow";
import SalesOverviewChart from "../../../components/admin/dashboard/SalesOverviewChart";
import TopServicesCard from "../../../components/admin/dashboard/TopServicesCard";
import BarberStatsCard from "../../../components/admin/dashboard/BarberStatsCard";
import BookingStatusChart from "../../../components/admin/dashboard/BookingStatusChart";
import CustomerRetentionChart from "../../../components/admin/dashboard/CustomerRetentionChart";
import BookingTrendChart from "../../../components/admin/dashboard/BookingTrendChart";
import RevenueByServiceChart from "../../../components/admin/dashboard/RevenueByServiceChart";
import PeakHoursChart from "../../../components/admin/dashboard/PeakHoursChart";
import { Dropdown, DatePicker, Space } from "antd";
import { useDashboardMetrics } from "../../../hooks/useRevenue";
import dayjs from "dayjs";
import { useState } from "react";
import { useLanguage } from "../../../contexts/LanguageContext";

const { RangePicker } = DatePicker;

export default function DashboardPage() {
  const { t } = useLanguage();
  const [filterType, setFilterType] = useState<"today" | "7days" | "thisWeek" | "thisMonth" | "all" | "custom">("thisMonth");
  const [customRange, setCustomRange] = useState<[string, string] | null>(null);

  const getDates = () => {
    switch (filterType) {
      case "today":
        return {
          startDate: dayjs().format("YYYY-MM-DD"),
          endDate: dayjs().format("YYYY-MM-DD"),
        };
      case "7days":
        return {
          startDate: dayjs().subtract(7, "day").format("YYYY-MM-DD"),
          endDate: dayjs().format("YYYY-MM-DD"),
        };
      case "thisWeek":
        return {
          startDate: dayjs().startOf("week").format("YYYY-MM-DD"),
          endDate: dayjs().endOf("week").format("YYYY-MM-DD"),
        };
      case "thisMonth":
        return {
          startDate: dayjs().startOf("month").format("YYYY-MM-DD"),
          endDate: dayjs().endOf("month").format("YYYY-MM-DD"),
        };
      case "custom":
        return {
          startDate: customRange?.[0],
          endDate: customRange?.[1],
        };
      default:
        return { startDate: undefined, endDate: undefined };
    }
  };

  const { data: metrics } = useDashboardMetrics(getDates());

  const getFilterLabel = () => {
    switch (filterType) {
      case "today": return t("Hôm nay", "Today");
      case "7days": return t("7 ngày qua", "Last 7 days");
      case "thisWeek": return t("Tuần này", "This week");
      case "thisMonth": return t("Tháng này", "This month");
      case "all": return t("Tất cả thời gian", "All time");
      case "custom": return t("Tùy chọn", "Custom");
    }
  };

  return (
    <>
      <div className="row">
        <div className="col-12">
          <div className="d-flex align-items-center justify-content-between my-2">
            <div>
              <h2 className="fw-semibold mb-1">Dashboard</h2>
              <p className="text-muted mb-0">{t("Tổng quan hoạt động của tiệm", "Overview of barbershop operations")}</p>
            </div>
            <Space>
              {filterType === "custom" && (
                <RangePicker 
                  format="DD/MM/YYYY"
                  onChange={(_, dateStrings) => {
                    if (dateStrings[0] && dateStrings[1]) {
                      setCustomRange([
                        dayjs(dateStrings[0], "DD/MM/YYYY").format("YYYY-MM-DD"),
                        dayjs(dateStrings[1], "DD/MM/YYYY").format("YYYY-MM-DD")
                      ]);
                    } else {
                      setCustomRange(null);
                    }
                  }}
                  allowClear={false}
                />
              )}
              <Dropdown 
                menu={{
                  items: [
                    { key: "today", label: t("Hôm nay", "Today") },
                    { key: "7days", label: t("7 ngày qua", "Last 7 days") },
                    { key: "thisWeek", label: t("Tuần này", "This week") },
                    { key: "thisMonth", label: t("Tháng này", "This month") },
                    { key: "all", label: t("Tất cả thời gian", "All time") },
                    { key: "custom", label: t("Khoảng thời gian", "Date range") },
                  ],
                  onClick: (e) => setFilterType(e.key as any)
                }} 
                trigger={['click']} 
                placement="bottomRight"
              >
                <button
                  className="btn btn-outline-primary d-flex align-items-center gap-2"
                  type="button"
                >
                  <i className="ti ti-calendar"></i>
                  <span>{getFilterLabel()}</span>
                  <i className="ti ti-chevron-down ms-1"></i>
                </button>
              </Dropdown>
            </Space>
          </div>
        </div>
      </div>

      {/* Row 1: KPI Cards */}
      <DashboardStatsRow metrics={metrics} />

      {/* Row 2: SalesOverviewChart & BookingStatusChart */}
      <div className="row mt-4">
        <div className="col-lg-8 d-flex align-items-stretch">
          <div className="card w-100 mb-0 h-100">
            <div className="card-body">
              <div className="d-flex align-items-center justify-content-between mb-3">
                <div>
                  <h5 className="card-title fw-semibold mb-0">{t("Doanh thu theo thời gian", "Revenue Over Time")}</h5>
                  <p className="text-muted fs-2 mb-0">{t("Xu hướng doanh thu theo thời gian", "Revenue trend over time")}</p>
                </div>
              </div>
              <SalesOverviewChart trendData={metrics?.revenue?.trend} />
            </div>
          </div>
        </div>
        <div className="col-lg-4 d-flex align-items-stretch">
          <BookingStatusChart stats={metrics?.bookingStats} />
        </div>
      </div>

      {/* Row 3: BookingTrendChart & RevenueByServiceChart */}
      <div className="row mt-4">
        <div className="col-lg-7 d-flex align-items-stretch">
          <BookingTrendChart trendData={metrics?.bookingTrend} />
        </div>
        <div className="col-lg-5 d-flex align-items-stretch">
          <RevenueByServiceChart data={metrics?.revenueByService} />
        </div>
      </div>

      {/* Row 4: CustomerRetentionChart & PeakHoursChart */}
      <div className="row mt-4">
        <div className="col-lg-4 d-flex align-items-stretch">
          <CustomerRetentionChart stats={metrics?.customerStats} />
        </div>
        <div className="col-lg-8 d-flex align-items-stretch">
          <PeakHoursChart data={metrics?.peakHours} />
        </div>
      </div>

      {/* Row 5: BarberStatsCard */}
      <div className="row mt-4">
        <div className="col-12 d-flex align-items-stretch">
          <BarberStatsCard barberStats={metrics?.barberStats} />
        </div>
      </div>

      {/* Row 6: TopServicesCard */}
      <div className="row mt-4">
        <div className="col-12 d-flex align-items-stretch">
          <TopServicesCard topServices={metrics?.topServices} />
        </div>
      </div>
    </>
  );
}