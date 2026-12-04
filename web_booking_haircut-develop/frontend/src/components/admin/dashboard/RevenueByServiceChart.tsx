import { useMemo } from "react";
import Chart from "react-apexcharts";
import type { ApexOptions } from "apexcharts";
import { useLanguage } from "../../../contexts/LanguageContext";

export default function RevenueByServiceChart({ data = [] }: { data?: { name: string; revenue: number }[] }) {
  const { lang, t } = useLanguage();
  const series = useMemo(() => {
    return [
      {
        name: t("Doanh thu (VNĐ)", "Revenue (VND)"),
        data: data.map((d) => d.revenue)
      }
    ];
  }, [data, t]);

  const options: ApexOptions = useMemo(() => {
    const categories = data.map((d) => d.name);
    return {
      chart: {
        type: "bar",
        fontFamily: "'Plus Jakarta Sans', sans-serif",
        height: 350,
        toolbar: { show: false },
      },
      colors: ["#13DEB9"],
      plotOptions: {
        bar: {
          horizontal: true,
          borderRadius: 4,
          borderRadiusApplication: "end",
        },
      },
      dataLabels: { 
        enabled: false 
      },
      stroke: {
        show: true,
        width: 1,
        colors: ["transparent"],
      },
      grid: {
        borderColor: "rgba(0,0,0,0.1)",
        strokeDashArray: 3,
      },
      xaxis: {
        categories: categories,
        labels: {
          formatter: (value) => {
             if (typeof value === 'number') {
                return (value / 1000).toLocaleString("vi-VN") + "k";
             }
             return value;
          }
        }
      },
      yaxis: {
         labels: {
            style: {
               cssClass: 'apexcharts-yaxis-label text-truncate'
            }
         }
      },
      fill: { opacity: 1 },
      tooltip: {
        theme: "light",
        y: {
           formatter: (value) => value.toLocaleString("vi-VN") + " đ"
        }
      },
    };
  }, [data]);

  if (!data || data.length === 0) {
    return (
      <div className="card w-100 h-100 mb-0">
        <div className="card-body p-4">
          <h5 className="card-title fw-semibold mb-4">{t("Doanh thu theo dịch vụ", "Revenue by Service")}</h5>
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
        <h5 className="card-title fw-semibold mb-4">{t("Doanh thu theo dịch vụ", "Revenue by Service")}</h5>
        <Chart key={lang} options={options} series={series} type="bar" height={300} />
      </div>
    </div>
  );
}
