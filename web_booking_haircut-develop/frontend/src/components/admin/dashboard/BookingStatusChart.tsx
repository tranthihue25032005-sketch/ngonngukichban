import { useMemo } from "react";
import Chart from "react-apexcharts";
import type { ApexOptions } from "apexcharts";
import { useLanguage } from "../../../contexts/LanguageContext";

interface BookingStatusChartProps {
  stats?: {
    completed: number;
    cancelled: number;
    pendingConfirmation: number;
    confirmed: number;
    checkedIn: number;
    inProgress: number;
    noShow: number;
  };
}

export default function BookingStatusChart({ stats }: BookingStatusChartProps) {
  const { lang, t } = useLanguage();
  const series = useMemo(() => {
    return [
      stats?.completed || 0,
      stats?.pendingConfirmation || 0,
      stats?.confirmed || 0,
      stats?.checkedIn || 0,
      stats?.inProgress || 0,
      stats?.cancelled || 0,
      stats?.noShow || 0,
    ];
  }, [stats]);

  const options: ApexOptions = useMemo(() => {
    return {
      chart: {
        type: "donut",
        fontFamily: "'Plus Jakarta Sans', sans-serif",
      },
      labels: [
        t("Hoàn thành", "Completed"),
        t("Chờ xác nhận", "Pending Confirmation"),
        t("Đã xác nhận", "Confirmed"),
        t("Đã check-in", "Checked In"),
        t("Đang thực hiện", "In Progress"),
        t("Đã hủy", "Cancelled"),
        t("Không đến", "No-show"),
      ],
      colors: ["#13DEB9", "#FFAE1F", "#5D87FF", "#49BEFF", "#7B8FF3", "#FA896B", "#FF6692"],
      plotOptions: {
        pie: {
          donut: {
            size: "65%",
            labels: {
              show: true,
              name: {
                show: true,
                fontSize: "14px",
                color: "#5a6a85",
              },
              value: {
                show: true,
                fontSize: "24px",
                fontWeight: 600,
                color: "#2A3547",
              },
              total: {
                show: true,
                showAlways: true,
                label: t("Tổng cộng", "Total"),
                fontSize: "14px",
                color: "#5a6a85",
                formatter: function (w) {
                  return w.globals.seriesTotals.reduce((a: number, b: number) => a + b, 0);
                }
              }
            }
          }
        }
      },
      dataLabels: {
        enabled: false,
      },
      stroke: {
        show: false,
      },
      legend: {
        show: true,
        position: "bottom",
        formatter: function(seriesName, opts) {
          return `${seriesName} - ${opts.w.globals.series[opts.seriesIndex]}`;
        },
        itemMargin: {
          horizontal: 5,
          vertical: 5
        }
      },
      tooltip: {
        theme: "light",
        fillSeriesColor: false,
      },
    };
  }, [t]);

  const total = series.reduce((a, b) => a + b, 0);

  return (
    <div className="card w-100 h-100 mb-0">
      <div className="card-body">
        <div className="d-flex align-items-center justify-content-between mb-3">
          <div>
            <h5 className="card-title fw-semibold mb-0">{t("Trạng thái Lịch hẹn", "Booking Status")}</h5>
            <p className="text-muted fs-2 mb-0">{t("Tỷ lệ các trạng thái", "Status breakdown")}</p>
          </div>
        </div>
        {total > 0 ? (
          <div className="d-flex align-items-center justify-content-center">
            <Chart key={lang} options={options} series={series} type="donut" height={330} />
          </div>
        ) : (
          <div className="d-flex align-items-center justify-content-center" style={{ height: 330 }}>
            <p className="text-muted">{t("Không có dữ liệu", "No data")}</p>
          </div>
        )}
      </div>
    </div>
  );
}
