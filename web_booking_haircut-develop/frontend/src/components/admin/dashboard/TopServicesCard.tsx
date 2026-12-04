import { useMemo } from "react";
import Chart from "react-apexcharts";
import type { ApexOptions } from "apexcharts";
import { useLanguage } from "../../../contexts/LanguageContext";

export default function TopServicesCard({ topServices = [] }: { topServices?: { name: string; count: number }[] }) {
  const { lang, t } = useLanguage();
  const total = useMemo(() => topServices.reduce((sum, s) => sum + s.count, 0), [topServices]);

  const chartSeries = useMemo(() => topServices.map(s => s.count), [topServices]);
  const chartLabels = useMemo(() => topServices.map(s => s.name), [topServices]);

  const options: ApexOptions = useMemo(() => {
    return {
      chart: {
        type: "donut",
        fontFamily: "'Plus Jakarta Sans', sans-serif",
      },
      labels: chartLabels,
      colors: ["#5D87FF", "#7B8FF3", "#13DEB9", "#FFAE1F", "#FA896B"],
      plotOptions: {
        pie: {
          donut: {
            size: "70%",
            labels: {
              show: true,
              name: {
                show: true,
                fontSize: "13px",
                color: "#5a6a85",
              },
              value: {
                show: true,
                fontSize: "20px",
                fontWeight: 600,
                color: "#2A3547",
              },
              total: {
                show: true,
                showAlways: true,
                label: t("Tổng lượt đặt", "Total Bookings"),
                fontSize: "12px",
                color: "#5a6a85",
                formatter: function (w) {
                  return `${w.globals.seriesTotals.reduce((a: number, b: number) => a + b, 0)} ${t("lượt", "bookings")}`;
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
        position: "right",
        formatter: function(seriesName, opts) {
          const val = opts.w.globals.series[opts.seriesIndex];
          const percent = total > 0 ? ((val / total) * 100).toFixed(1) : 0;
          let name = seriesName;
          if (name.length > 25) {
            name = name.substring(0, 25) + '...';
          }
          return `${name} (${val} ${t("lượt", "bookings")}) - ${percent}%`;
        },
        itemMargin: {
          horizontal: 5,
          vertical: 8
        },
        markers: {
          width: 12,
          height: 12,
          offsetX: -4,
        }
      },
      tooltip: {
        theme: "light",
      },
    };
  }, [chartLabels, total, t]);

  return (
    <div className="card w-100">
      <div className="card-body">
        <div className="d-flex align-items-center justify-content-between mb-4">
          <div>
            <h5 className="card-title fw-semibold mb-1">{t("Top dịch vụ được sử dụng", "Top Services")}</h5>
            <p className="text-muted fs-2 mb-0">{t("Những dịch vụ được khách hàng đặt nhiều nhất", "Most booked services by customers")}</p>
          </div>
        </div>
        
        <div className="row">
          <div className="col-lg-6">
            <div className="table-responsive">
              <table className="table align-middle text-nowrap mb-0">
                <thead>
                  <tr className="text-muted fw-semibold">
                    <th scope="col" className="fs-2">{t("STT", "#")}</th>
                    <th scope="col" className="fs-2">{t("DỊCH VỤ", "SERVICE")}</th>
                    <th scope="col" className="fs-2 text-center">{t("SỐ LƯỢT ĐẶT", "BOOKINGS")}</th>
                    <th scope="col" className="fs-2">{t("TỶ LỆ", "SHARE")}</th>
                  </tr>
                </thead>
                <tbody className="border-top">
                  {topServices.map((service, index) => {
                    const percentage = total > 0 ? ((service.count / total) * 100).toFixed(1) : "0";
                    return (
                      <tr key={index}>
                        <td>
                          <span className={`badge rounded-circle p-2 fs-2 ${index === 0 ? 'bg-warning text-white' : 'bg-light text-dark'}`}>
                            {index + 1}
                          </span>
                        </td>
                        <td>
                          <div className="d-flex align-items-center gap-2">
                            <span className="badge bg-light-primary text-primary rounded-circle p-2">
                              <i className="ti ti-cut fs-4"></i>
                            </span>
                            <span className="fw-semibold text-dark">{service.name}</span>
                          </div>
                        </td>
                        <td className="text-center">
                          <span className="fw-semibold text-primary">{service.count} {t("lượt", "bookings")}</span>
                        </td>
                        <td>
                          <div className="d-flex align-items-center gap-2">
                            <div className="progress w-100" style={{ height: "6px" }}>
                              <div className="progress-bar bg-primary" role="progressbar" style={{ width: `${percentage}%` }}></div>
                            </div>
                            <span className="fs-2 text-muted min-w-35">{percentage}%</span>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {topServices.length === 0 && (
                    <tr>
                      <td colSpan={4} className="text-center text-muted py-4">
                        {t("Không có dữ liệu", "No data")}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
              {topServices.length > 0 && (
                <div className="text-center mt-3">
                  <a href="/admin/services" className="text-primary fs-3 fw-semibold">{t("Xem tất cả dịch vụ", "View all services")} <i className="ti ti-chevron-right fs-3"></i></a>
                </div>
              )}
            </div>
          </div>
          <div className="col-lg-6 mt-4 mt-lg-0">
            {total > 0 ? (
              <Chart key={lang} options={options} series={chartSeries} type="donut" width="100%" height={300} />
            ) : (
              <div className="d-flex align-items-center justify-content-center" style={{ height: 300 }}>
                <p className="text-muted">{t("Không có dữ liệu", "No data")}</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
