
import { formatVND } from "../../../lib/helper";
import { useLanguage } from "../../../contexts/LanguageContext";

interface StatCardProps {
  title: string;
  value: string | number;
  suffix?: string;
  icon: string;
  color: string;
  trend?: { value: number; isUp: boolean };
}

function StatCard({ title, value, suffix, icon, color, trend }: StatCardProps) {
  const { t } = useLanguage();
  return (
    <div className="card">
      <div className="card-body">
        <div className="d-flex align-items-center gap-3">
          <span
            className={`btn-square bg-${color}-subtle text-${color} fs-6 rounded-circle d-flex align-items-center justify-content-center`}
            style={{ width: 56, height: 56, minWidth: 56 }}
          >
            <i className={`ti ${icon} fs-5`}></i>
          </span>
          <div>
            <p className="mb-1 text-muted fs-3 fw-semibold">{title}</p>
            <h4
              className="fw-bold mb-0"
              style={{
                fontSize: "1.5rem",
                lineHeight: "1",
                letterSpacing: "-0.02em",
                fontVariantNumeric: "tabular-nums",
                fontFamily:
                  'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
              }}
            >
              {value}
              {suffix && (
                <span
                  className="fs-3 fw-normal ms-1"
                  style={{ letterSpacing: "-0.02em" }}
                >
                  {suffix}
                </span>
              )}
            </h4>
            {trend && (
              <span className={`fs-2 fw-semibold text-${trend.isUp ? "success" : "danger"}`}>
                <i className={`ti ti-arrow-${trend.isUp ? "up" : "down"}`}></i>
                {trend.value}%
                <span className="text-muted fw-normal ms-1">{t("so với kỳ trước", "vs previous period")}</span>
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function DashboardStatsRow({ metrics }: { metrics: any }) {
  const { t } = useLanguage();
  return (
    <div className="row">
      <div className="col-sm-6 col-lg-3">
        <StatCard
          title={t("Doanh thu", "Revenue")}
          value={formatVND(metrics?.revenue?.total || 0)}
          icon="ti-wallet"
          color="success"
        />
      </div>
      <div className="col-sm-6 col-lg-3">
        <StatCard
          title={t("Tổng Booking", "Total Bookings")}
          value={metrics?.bookingStats?.total || 0}
          icon="ti-calendar"
          color="primary"
        />
      </div>
      <div className="col-sm-6 col-lg-3">
        <StatCard
          title={t("Hoàn thành", "Completed")}
          value={metrics?.bookingStats?.completed || 0}
          icon="ti-check"
          color="info"
        />
      </div>
      <div className="col-sm-6 col-lg-3">
        <StatCard
          title={t("Đã hủy", "Cancelled")}
          value={metrics?.bookingStats?.cancelled || 0}
          icon="ti-x"
          color="danger"
        />
      </div>
    </div>
  );
}
