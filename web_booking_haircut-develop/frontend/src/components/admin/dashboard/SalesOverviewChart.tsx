import { useMemo } from "react";
import Chart from "react-apexcharts";
import type { ApexOptions } from "apexcharts";
import { useLanguage } from "../../../contexts/LanguageContext";

export default function SalesOverviewChart({ trendData = [] }: { trendData?: { date: string; revenue: number }[] }) {
  const { lang, t } = useLanguage();
  const series = useMemo(() => {
    const revenueData = trendData.map((d) => Math.round(d.revenue / 1000)); // Nghìn VNĐ

    return [
      { name: t("Doanh thu (Nghìn VNĐ)", "Revenue (Thousand VND)"), data: revenueData }
    ];
  }, [trendData, t]);

  const options: ApexOptions = useMemo(() => {
    const categories = trendData.map((d) => d.date);
    return {
      chart: {
        type: "area",
        fontFamily: "'Plus Jakarta Sans', sans-serif",
        height: 350,
        toolbar: { show: false },
      },
      colors: ["#5D87FF"],
      dataLabels: { enabled: false },
      stroke: {
        curve: "smooth",
        width: 2,
      },
      grid: {
        borderColor: "rgba(0,0,0,0.1)",
        strokeDashArray: 3,
      },
      xaxis: {
        type: "datetime",
        categories: categories,
        labels: {
          format: "dd/MM/yyyy",
          datetimeUTC: false,
        },
      },
      yaxis: {
        labels: {
          formatter: (value) => value.toLocaleString("vi-VN"),
        },
      },
      fill: {
        type: "gradient",
        gradient: {
          shadeIntensity: 1,
          opacityFrom: 0.4,
          opacityTo: 0.1,
          stops: [0, 90, 100],
        },
      },
      tooltip: {
        theme: "light",
        x: {
          format: "dd/MM/yyyy",
        },
      },
      legend: {
        position: "top",
        horizontalAlign: "left",
      },
    };
  }, [trendData]);

  if (!trendData || trendData.length === 0) {
    return (
      <div className="d-flex align-items-center justify-content-center" style={{ height: 350 }}>
        <p className="text-muted">{t("Không có dữ liệu trong khoảng thời gian này", "No data for this period")}</p>
      </div>
    );
  }

  return (
    <Chart key={lang} options={options} series={series} type="area" height={350} />
  );
}
