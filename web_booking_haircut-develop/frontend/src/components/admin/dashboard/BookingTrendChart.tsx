import { useMemo } from "react";
import Chart from "react-apexcharts";
import type { ApexOptions } from "apexcharts";
import dayjs from "dayjs";
import { useLanguage } from "../../../contexts/LanguageContext";

export default function BookingTrendChart({ trendData = [] }: { trendData?: { date: string; count: number }[] }) {
  const { lang, t } = useLanguage();
  const series = useMemo(() => {
    const data = trendData.map((d) => d.count);
    return [
      { name: t("Số lượng Booking", "Bookings"), data }
    ];
  }, [trendData, t]);

  const options: ApexOptions = useMemo(() => {
    const categories = trendData.map((d) => d.date);
    return {
      chart: {
        type: "bar",
        fontFamily: "'Plus Jakarta Sans', sans-serif",
        height: 350,
        toolbar: { show: false },
      },
      colors: ["#5D87FF"],
      plotOptions: {
        bar: {
          horizontal: false,
          columnWidth: "55%",
          borderRadius: 4,
          borderRadiusApplication: "end",
        },
      },
      dataLabels: { enabled: false },
      stroke: {
        show: true,
        width: 2,
        colors: ["transparent"],
      },
      grid: {
        borderColor: "rgba(0,0,0,0.1)",
        strokeDashArray: 3,
      },
      xaxis: {
        type: "datetime",
        categories: categories,
        labels: {
          format: "dd/MM",
          datetimeUTC: false,
        },
      },
      yaxis: {
        labels: {
          formatter: (value) => value.toString(),
        },
      },
      fill: { opacity: 1 },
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
      <div className="card w-100 h-100 mb-0">
        <div className="card-body p-4">
          <h5 className="card-title fw-semibold mb-4">{t("Booking theo thời gian", "Bookings Over Time")}</h5>
          <div className="d-flex align-items-center justify-content-center" style={{ height: 280 }}>
            <p className="text-muted">{t("Không có dữ liệu", "No data")}</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="card w-100 h-100 mb-0">
      <div className="card-body p-4">
        <h5 className="card-title fw-semibold mb-4">{t("Booking theo thời gian", "Bookings Over Time")}</h5>
        <Chart key={lang} options={options} series={series} type="bar" height={300} />
      </div>
    </div>
  );
}
