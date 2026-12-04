import { useLanguage } from "../../../contexts/LanguageContext";

export default function BarberStatsCard({ barberStats = [] }: { barberStats?: { id: number; name: string; avatar?: string | null; totalBookings: number; completedBookings: number; averageRating: number; totalReviews: number }[] }) {
  const { t } = useLanguage();
  return (
    <div className="card w-100">
      <div className="card-body">
        <div className="d-flex align-items-center justify-content-between mb-4">
          <div>
            <h5 className="card-title fw-semibold mb-1">{t("Hiệu suất Barber", "Barber Performance")}</h5>
            <p className="text-muted fs-2 mb-0">{t("Thống kê hiệu suất làm việc của các thợ cắt", "Work performance statistics of barbers")}</p>
          </div>
          <a href="/admin/employees" className="btn btn-outline-primary btn-sm px-3">{t("Xem tất cả", "View All")} <i className="ti ti-chevron-right ms-1"></i></a>
        </div>
        
        <div className="table-responsive">
          <table className="table align-middle text-nowrap mb-0">
            <thead>
              <tr className="text-muted fw-semibold">
                <th scope="col" className="fs-2">BARBER</th>
                <th scope="col" className="fs-2 text-center">{t("TỔNG BOOKING", "TOTAL BOOKINGS")}</th>
                <th scope="col" className="fs-2 text-center">{t("HOÀN THÀNH", "COMPLETED")}</th>
                <th scope="col" className="fs-2 text-center">{t("TỶ LỆ HOÀN THÀNH", "COMPLETION RATE")}</th>
                <th scope="col" className="fs-2 text-center">{t("ĐÁNH GIÁ TB", "AVG. RATING")}</th>
              </tr>
            </thead>
            <tbody className="border-top">
              {barberStats.map((barber) => {
                const completionRate = barber.totalBookings > 0 ? ((barber.completedBookings / barber.totalBookings) * 100).toFixed(1) : "0";
                return (
                  <tr key={barber.id}>
                    <td>
                      <div className="d-flex align-items-center gap-3">
                        <img 
                          src={barber.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(barber.name)}&background=random&color=fff&size=35`} 
                          alt={barber.name} 
                          className="rounded-circle shadow-sm" 
                          style={{ width: "35px", height: "35px", objectFit: "cover" }}
                        />
                        <h6 className="fw-semibold mb-0 text-dark">{barber.name}</h6>
                      </div>
                    </td>
                    <td className="text-center">
                      <span className="fw-semibold text-dark">{barber.totalBookings}</span>
                    </td>
                    <td className="text-center">
                      <span className="fw-semibold text-success">{barber.completedBookings}</span>
                    </td>
                    <td>
                      <div className="d-flex align-items-center justify-content-center gap-3">
                        <span className="fs-2 fw-semibold text-dark" style={{ minWidth: "40px" }}>{completionRate}%</span>
                        <div className="progress w-100 bg-light-success" style={{ height: "6px", maxWidth: "120px" }}>
                          <div className="progress-bar bg-success rounded-pill" role="progressbar" style={{ width: `${completionRate}%` }}></div>
                        </div>
                      </div>
                    </td>
                    <td className="text-center">
                      {barber.averageRating > 0 ? (
                        <div className="d-flex align-items-center justify-content-center gap-1">
                          <span className="fw-semibold text-dark">{barber.averageRating}</span>
                          <i className="ti ti-star-filled text-warning fs-3"></i>
                          <span className="text-muted fs-2 ms-1">({barber.totalReviews})</span>
                        </div>
                      ) : (
                        <span className="text-muted fw-semibold">-</span>
                      )}
                    </td>
                  </tr>
                );
              })}
              {barberStats.length === 0 && (
                <tr>
                  <td colSpan={5} className="text-center text-muted py-4">
                    {t("Không có dữ liệu", "No data")}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
