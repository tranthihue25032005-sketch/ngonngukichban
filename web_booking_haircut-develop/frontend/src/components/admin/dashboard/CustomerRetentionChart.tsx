import { useMemo } from "react";
import Chart from "react-apexcharts";
import type { ApexOptions } from "apexcharts";
import { useLanguage } from "../../../contexts/LanguageContext";

interface CustomerRetentionChartProps {
  stats?: {
    total: number;
    new: number;
    returning: number;
  };
}

export default function CustomerRetentionChart({ stats }: CustomerRetentionChartProps) {
  const { lang, t } = useLanguage();
  const series = useMemo(() => {
    return [
      stats?.new || 0,
      stats?.returning || 0,
    ];
  }, [stats]);

  const options: ApexOptions = useMemo(() => {
    return {
      chart: {
        type: "donut",
        fontFamily: "'Plus Jakarta Sans', sans-serif",
      },
      labels: [t("Khách hàng mới", "New Customers"), t("Khách quay lại", "Returning Customers")],
      colors: ["#5D87FF", "#FFAE1F"],
      plotOptions: {
        pie: {
          donut: {
            size: "75%",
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
                label: t("Tổng khách", "Total Customers"),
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
      },
      tooltip: {
        theme: "light",
        fillSeriesColor: false,
      },
    };
  }, [t]);

  const total = series.reduce((a, b) => a + b, 0);

  return (
    <div className="card w-100">
      <div className="card-body p-4">
        <h5 className="card-title fw-semibold mb-4">{t("Tỷ lệ Khách hàng", "Customer Retention")}</h5>
        {total > 0 ? (
          <div className="d-flex align-items-center justify-content-center">
            <Chart key={lang} options={options} series={series} type="donut" height={280} />
          </div>
        ) : (
          <div className="d-flex align-items-center justify-content-center" style={{ height: 280 }}>
            <p className="text-muted">{t("Không có dữ liệu", "No data")}</p>
          </div>
        )}
      </div>
    </div>
  );
}
