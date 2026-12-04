import { useMemo } from "react";
import Chart from "react-apexcharts";
import type { ApexOptions } from "apexcharts";
import { useRevenueStatistics } from "../../../hooks/useRevenue";
import { useLanguage } from "../../../contexts/LanguageContext";

export default function MonthlyEarningsChart() {
  const { lang, t } = useLanguage();
  const { data: revenueStats = [] } = useRevenueStatistics({ groupBy: 'month' });

  const series = useMemo(() => [
    {
      name: t("Thu nhập", "Earnings"),
      data: revenueStats.map((r) => Math.round(r.totalRevenue / 1000000)),
    },
  ], [revenueStats, t]);

  const options: ApexOptions = {
    chart: {
      type: "area",
      fontFamily: "'Plus Jakarta Sans', sans-serif",
      sparkline: { enabled: true },
    },
    stroke: { curve: "smooth", width: 2 },
    fill: {
      type: "gradient",
      gradient: {
        shadeIntensity: 1,
        opacityFrom: 0.5,
        opacityTo: 0,
        stops: [0, 90, 100],
      },
    },
    colors: ["#49BEFF"],
    tooltip: {
      theme: "light",
      x: { show: false },
      y: { formatter: (val: number) => `${val} ${t("triệu", "M")}` },
    },
  };

  return <Chart key={lang} options={options} series={series} type="area" height={60} />;
}
