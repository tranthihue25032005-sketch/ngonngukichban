import { useMemo } from "react";
import Chart from "react-apexcharts";
import type { ApexOptions } from "apexcharts";
import { useLanguage } from "../../../contexts/LanguageContext";

export default function PeakHoursChart({ data = [] }: { data?: { hour: number; count: number }[] }) {
  const { lang, t } = useLanguage();
  const series = useMemo(() => {
    // Chúng ta có thể muốn hiển thị từ 8h đến 21h (giờ hoạt động)
    const hours = Array.from({ length: 14 }, (_, i) => i + 8); // 8 -> 21
    const counts = hours.map(h => {
       const found = data.find(d => d.hour === h);
       return found ? found.count : 0;
    });

    return [
      { name: t("Số lượng Booking", "Bookings"), data: counts }
    ];
  }, [data, t]);

  const options: ApexOptions = useMemo(() => {
    const categories = Array.from({ length: 14 }, (_, i) => `${i + 8}h`);
    return {
      chart: {
        type: "bar",
        fontFamily: "'Plus Jakarta Sans', sans-serif",
        height: 350,
        toolbar: { show: false },
      },
      colors: ["#FFAE1F"],
      plotOptions: {
        bar: {
          horizontal: false,
          columnWidth: "50%",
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
        categories: categories,
      },
      yaxis: {
        labels: {
          formatter: (value) => value.toString(),
        },
      },
      fill: { opacity: 1 },
      tooltip: {
        theme: "light",
      },
      legend: {
        position: "top",
        horizontalAlign: "left",
      },
    };
  }, [data]);

  if (!data || data.length === 0) {
    return (
      <div className="card w-100 h-100 mb-0">
        <div className="card-body p-4">
          <h5 className="card-title fw-semibold mb-4">{t("Khung giờ đông khách", "Peak Hours")}</h5>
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
        <h5 className="card-title fw-semibold mb-4">{t("Khung giờ đông khách", "Peak Hours")}</h5>
        <Chart key={lang} options={options} series={series} type="bar" height={300} />
      </div>
    </div>
  );
}
