import { useQuery } from "@tanstack/react-query";
import { useAuth } from "../../contexts/AuthContext";
import { useLanguage } from "../../contexts/LanguageContext";
import { bookingService } from "../../services/booking.service";
import dayjs from "dayjs";
import { Link } from "react-router-dom";

export default function BarberDashboardPage() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const todayStr = dayjs().format("YYYY-MM-DD");

  const { data: myJobsRes, isLoading } = useQuery({
    queryKey: ["barber-my-jobs-dashboard", todayStr],
    queryFn: () => bookingService.getMyJobs({ dateFrom: todayStr, dateTo: todayStr, limit: 100 }),
  });

  const jobs = (myJobsRes as any)?.rows || (myJobsRes as any)?.items || myJobsRes || [];

  const stats = {
    total: jobs.length,
    pending: jobs.filter((j: any) => j.status === "PENDING_CONFIRMATION" || j.status === "CONFIRMED").length,
    completed: jobs.filter((j: any) => j.status === "COMPLETED").length,
  };

  const upcomingJobs = jobs.filter((j: any) => j.status === "CONFIRMED" || j.status === "CHECKED_IN" || j.status === "IN_PROGRESS").slice(0, 5);

  return (
    <div>
      <div className="position-relative overflow-hidden">
        <h2 className="fw-semibold my-3">{t("Tổng quan công việc", "Work Overview")}</h2>
      </div>

      <div className="row">
        <div className="col-lg-12">
          <div className="card">
            <div className="card-body">
              <h5 className="card-title fw-semibold mb-4">{t("Xin chào,", "Hello,")} {user?.full_name}!</h5>
              <p className="mb-0 text-muted">
                {t(
                  `Dưới đây là thống kê công việc của bạn trong ngày hôm nay (${dayjs().format('DD/MM/YYYY')}).`,
                  `Here is your work summary for today (${dayjs().format('DD/MM/YYYY')}).`
                )}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="row g-4 mt-2">
        <div className="col-sm-6 col-xl-4">
          <div className="card bg-white shadow-none">
            <div className="card-body p-4">
              <div className="d-flex align-items-center">
                <div className="round rounded bg-primary d-flex align-items-center justify-content-center">
                  <i className="ti ti-calendar text-white fs-7" title={t("Lịch hẹn hôm nay", "Today's Appointments")}></i>
                </div>
                <h6 className="mb-0 ms-3">{t("Lịch hẹn hôm nay", "Today's Appointments")}</h6>
                <div className="ms-auto text-primary d-flex align-items-center">
                  <i className="ti ti-trending-up text-primary fs-6 me-1"></i>
                  <span className="fs-2 fw-bold">{stats.total}</span>
                </div>
              </div>
              <div className="d-flex align-items-center justify-content-between mt-4">
                <h3 className="mb-0 fw-semibold fs-7">{stats.total}</h3>
                <span className="fw-bold">{t("Khách", "Clients")}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="col-sm-6 col-xl-4">
          <div className="card bg-white shadow-none">
            <div className="card-body p-4">
              <div className="d-flex align-items-center">
                <div className="round rounded bg-warning d-flex align-items-center justify-content-center">
                  <i className="ti ti-clock text-white fs-7" title={t("Đang chờ xác nhận", "Awaiting Confirmation")}></i>
                </div>
                <h6 className="mb-0 ms-3">{t("Đang chờ phục vụ", "Waiting for Service")}</h6>
                <div className="ms-auto text-warning d-flex align-items-center">
                  <i className="ti ti-trending-down text-warning fs-6 me-1"></i>
                  <span className="fs-2 fw-bold">{stats.pending}</span>
                </div>
              </div>
              <div className="d-flex align-items-center justify-content-between mt-4">
                <h3 className="mb-0 fw-semibold fs-7">{stats.pending}</h3>
                <span className="fw-bold">{t("Khách", "Clients")}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="col-sm-6 col-xl-4">
          <div className="card bg-white shadow-none">
            <div className="card-body p-4">
              <div className="d-flex align-items-center">
                <div className="round rounded bg-success d-flex align-items-center justify-content-center">
                  <i className="ti ti-check text-white fs-7" title={t("Đã hoàn thành", "Completed")}></i>
                </div>
                <h6 className="mb-0 ms-3">{t("Đã hoàn thành", "Completed")}</h6>
                <div className="ms-auto text-success d-flex align-items-center">
                  <i className="ti ti-trending-up text-success fs-6 me-1"></i>
                  <span className="fs-2 fw-bold">{stats.completed}</span>
                </div>
              </div>
              <div className="d-flex align-items-center justify-content-between mt-4">
                <h3 className="mb-0 fw-semibold fs-7">{stats.completed}</h3>
                <span className="fw-bold">{t("Khách", "Clients")}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="row g-4 mt-2">
        <div className="col-lg-12 d-flex align-items-stretch">
          <div className="card w-100">
            <div className="card-body p-4">
              <div className="d-flex mb-4 justify-content-between align-items-center">
                <h5 className="mb-0 fw-semibold">{t("Lịch hẹn sắp tới (Hôm nay)", "Upcoming Appointments (Today)")}</h5>
                <Link to="/barber/view-schedule" className="btn btn-primary">{t("Xem tất cả", "View All")}</Link>
              </div>

              {isLoading ? (
                <div className="text-center py-5">
                  <div className="spinner-border text-primary" role="status">
                    <span className="visually-hidden">Loading...</span>
                  </div>
                </div>
              ) : upcomingJobs.length > 0 ? (
                <div className="table-responsive">
                  <table className="table text-nowrap mb-0 align-middle">
                    <thead className="text-dark fs-4">
                      <tr>
                        <th className="border-bottom-0">
                          <h6 className="fw-semibold mb-0">{t("Thời gian", "Time")}</h6>
                        </th>
                        <th className="border-bottom-0">
                          <h6 className="fw-semibold mb-0">{t("Khách hàng", "Customer")}</h6>
                        </th>
                        <th className="border-bottom-0">
                          <h6 className="fw-semibold mb-0">{t("Dịch vụ", "Services")}</h6>
                        </th>
                        <th className="border-bottom-0">
                          <h6 className="fw-semibold mb-0">{t("Trạng thái", "Status")}</h6>
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {upcomingJobs.map((job: any) => (
                        <tr key={job.id}>
                          <td className="border-bottom-0">
                            <h6 className="fw-semibold mb-0">{job.startTime?.slice(0, 5)} - {job.endTime?.slice(0, 5)}</h6>
                            <span className="fw-normal">{job.bookingDate}</span>
                          </td>
                          <td className="border-bottom-0">
                            <h6 className="fw-semibold mb-1">{job.customer?.fullName || t("Khách hàng", "Customer")}</h6>
                            <span className="fw-normal">{job.customer?.phone || ""}</span>
                          </td>
                          <td className="border-bottom-0">
                            <p className="mb-0 fw-normal">
                              {job.bookingServices?.map((bs: any) => bs.service?.name).join(', ') || "N/A"}
                            </p>
                          </td>
                          <td className="border-bottom-0">
                            <div className="d-flex align-items-center gap-2">
                              {job.status === "CONFIRMED" && <span className="badge bg-primary rounded-3 fw-semibold">{t("Sắp diễn ra", "Upcoming")}</span>}
                              {job.status === "CHECKED_IN" && <span className="badge bg-info rounded-3 fw-semibold">{t("Đã đến tiệm", "Checked In")}</span>}
                              {job.status === "IN_PROGRESS" && <span className="badge bg-warning rounded-3 fw-semibold">{t("Đang làm", "In Progress")}</span>}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="text-center py-4 text-muted">
                  {t("Chưa có lịch hẹn sắp tới nào trong ngày hôm nay.", "No upcoming appointments for today.")}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}