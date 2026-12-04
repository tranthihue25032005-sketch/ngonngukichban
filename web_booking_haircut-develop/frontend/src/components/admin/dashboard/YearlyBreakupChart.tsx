import Chart from "react-apexcharts";
import type { ApexOptions } from "apexcharts";
import { useLanguage } from "../../../contexts/LanguageContext";

const numberFont = {
  fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
  fontWeight: 700,
};

export default function YearlyBreakupChart() {
  const { lang, t } = useLanguage();
  const series = [38, 40, 25];

  const options: ApexOptions = {
    chart: { type: "donut", fontFamily: "'Plus Jakarta Sans', sans-serif" },
    colors: ["#5D87FF", "#49BEFF", "#13DEB9"],
    labels: ["2024", "2025", "2026"],
    legend: { show: false },
    dataLabels: { enabled: false },
    plotOptions: {
      pie: {
        donut: {
          size: "75%",
          labels: {
            show: true,
            name: {
              show: true,
              fontSize: "14px",
              fontFamily: "'Plus Jakarta Sans', sans-serif",
              offsetY: -10,
            },
            value: {
              show: true,
              fontSize: "32px",
              ...numberFont,
              offsetY: 5,
              formatter: (val: string) => `${val}%`,
            },
            total: {
              show: true,
              label: t("Doanh Thu", "Revenue"),
              fontSize: "14px",
              fontFamily: "'Plus Jakarta Sans', sans-serif",
              formatter: () => "38%",
            },
          },
        },
      },
    },
  };

  return <Chart key={lang} options={options} series={series} type="donut" height={180} />;
}
