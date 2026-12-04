import { useBookingsPaged } from "../../../hooks/useBookings";
import { formatVND } from "../../../lib/helper";
import { BOOKING_STATUS_COLOR, BOOKING_STATUS_LABEL } from "../../../lib/constants";
import dayjs from "dayjs";
import { Tag } from "antd";
import { useLanguage } from "../../../contexts/LanguageContext";

interface TimelineRow {
  id: string;
  time: string;
  title: string;
  color: string;
}

const getTimelineColor = (status: string) => {
  switch (status) {
    case "COMPLETED": return "success";
    case "CANCELLED":
    case "NO_SHOW": return "danger";
    case "PENDING_CONFIRMATION": return "warning";
    default: return "primary";
  }
};

const getTimelineText = (booking: any, t: (vi: string, en: string) => string) => {
  const customerName = booking.customerName || t("khách vãng lai", "walk-in customer");
  const code = booking.bookingCode ? `#${booking.bookingCode}` : "";
  
  switch (booking.status) {
    case "COMPLETED": return t(`Đã phục vụ xong lịch hẹn ${code} cho khách hàng ${customerName}`, `Completed appointment ${code} for customer ${customerName}`);
    case "CANCELLED": return t(`Lịch hẹn ${code} của khách hàng ${customerName} bị hủy`, `Appointment ${code} for customer ${customerName} was cancelled`);
    case "NO_SHOW": return t(`Khách hàng ${customerName} không đến (No-show) lịch hẹn ${code}`, `Customer ${customerName} did not show up (No-show) for appointment ${code}`);
    case "PENDING_CONFIRMATION": return t(`Chờ xác nhận lịch hẹn mới ${code} từ khách hàng ${customerName}`, `Pending confirmation for new appointment ${code} from customer ${customerName}`);
    case "CONFIRMED": return t(`Lịch hẹn ${code} của khách hàng ${customerName} đã được xác nhận`, `Appointment ${code} for customer ${customerName} has been confirmed`);
    case "CHECKED_IN": return t(`Khách hàng ${customerName} đã check-in cho lịch hẹn ${code}`, `Customer ${customerName} checked in for appointment ${code}`);
    case "IN_PROGRESS": return t(`Đang phục vụ khách hàng ${customerName} (Lịch hẹn ${code})`, `Currently serving customer ${customerName} (Appointment ${code})`);
    default: return t(`Cập nhật lịch hẹn ${code} của khách hàng ${customerName}`, `Updated appointment ${code} for customer ${customerName}`);
  }
};

export default function DashboardTablesRow() {
  const { t } = useLanguage();
  const { data: bookingsData, isLoading } = useBookingsPaged({ limit: 6 });
  const tableData = bookingsData?.data || [];

  // Tạo timeline tự động từ danh sách booking mới nhất
  const timeline: TimelineRow[] = tableData.map((b: any) => ({
    id: String(b.id),
    time: b.startTime?.slice(0, 5) || "00:00",
    title: getTimelineText(b, t),
    color: getTimelineColor(b.status),
  }));

  return (
    <div className="row g-2">
      {/* Cột trái: Recent Transactions (timeline) */}
      <div className="col-lg-6 d-flex align-items-stretch">
        <div className="card w-100">
          <div className="card-body pb-0">
            <h5 className="card-title fw-semibold mb-3">{t("Hoạt động gần đây", "Recent Activity")}</h5>
            {isLoading ? (
              <div className="d-flex justify-content-center my-4">
                <div className="spinner-border text-primary" role="status" />
              </div>
            ) : (
              <div className="timeline-widget">
                <ul
                  className="list-unstyled mb-0"
                  style={{
                    position: "relative",
                    margin: 0,
                    padding: 0,
                  }}
                >
                  {timeline.length === 0 && <p className="text-muted">{t("Chưa có hoạt động nào", "No recent activity")}</p>}
                  {timeline.map((item, index) => (
                    <li
                      key={item.id}
                      className="timeline-item d-flex position-relative overflow-hidden"
                      style={{ minHeight: "70px" }}
                    >
                      <div className="timeline-time text-dark flex-shrink-0 text-end fw-semibold">
                        {item.time}
                      </div>
                      <div className="timeline-badge-wrap d-flex flex-column align-items-center">
                        <span
                          className={`timeline-badge border-2 border border-${item.color} flex-shrink-0 my-8`}
                          style={{
                            width: "12px",
                            height: "12px",
                            borderRadius: "50%",
                            backgroundColor: "transparent",
                            margin: "0 15px",
                          }}
                        ></span>
                        {index < timeline.length - 1 && (
                          <span
                            className="timeline-badge-border d-block flex-shrink-0"
                            style={{
                              height: "100%",
                              width: "1px",
                              backgroundColor: "#e5eaef",
                            }}
                          ></span>
                        )}
                      </div>
                      <div className="timeline-desc fs-3 text-dark mt-n1">
                        {item.title}
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Cột phải: Bảng Bookings */}
      <div className="col-lg-6 d-flex align-items-stretch">
        <div className="card w-100 border rounded-3 overflow-hidden">
          <div className="card-body px-4 pt-4 pb-3">
            <h5 className="card-title fw-semibold mb-4">{t("Lịch hẹn gần đây", "Recent Bookings")}</h5>

            {isLoading ? (
              <div className="d-flex justify-content-center my-4">
                <div className="spinner-border text-primary" role="status" />
              </div>
            ) : (
              <div className="table-responsive">
                <table
                  className="table align-middle mb-0"
                  style={{ width: "100%" }}
                >
                  <thead className="text-muted bg-light">
                    <tr>
                      <th
                        className="fw-semibold border-bottom-0 rounded-start ps-3 py-3"
                        style={{ fontSize: "0.85rem" }}
                      >
                        {t("Khách hàng", "Customer")}
                      </th>
                      <th
                        className="fw-semibold border-bottom-0 py-3"
                        style={{ fontSize: "0.85rem" }}
                      >
                        {t("Giờ", "Time")}
                      </th>
                      <th
                        className="fw-semibold border-bottom-0 py-3"
                        style={{ fontSize: "0.85rem" }}
                      >
                        {t("Trạng thái", "Status")}
                      </th>
                      <th
                        className="fw-semibold border-bottom-0 rounded-end text-end pe-3 py-3"
                        style={{ fontSize: "0.85rem" }}
                      >
                        {t("Tổng tiền", "Total")}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {tableData.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="text-center py-4 text-muted">
                          {t("Không có lịch hẹn nào", "No bookings found")}
                        </td>
                      </tr>
                    ) : (
                      tableData.map((b: any) => {
                        const statusColor = BOOKING_STATUS_COLOR[b.status] || "default";
                        const statusLabel = BOOKING_STATUS_LABEL[b.status] || b.status;
                        const servicesText = b.bookingServices?.map((bs: any) => bs.service?.name).join(", ") || "";
                        const totalAmount = b.totalAmount || 0;

                        return (
                          <tr key={b.id} className="border-bottom border-light">
                            <td className="ps-3 py-3">
                              <h6 className="fw-semibold mb-1 text-dark">
                                {b.customerName || t("Khách vãng lai", "Walk-in Customer")}
                              </h6>
                              <span className="text-muted" style={{ fontSize: "0.75rem" }}>
                                {servicesText.length > 25
                                  ? servicesText.substring(0, 25) + "..."
                                  : servicesText}
                              </span>
                            </td>
                            <td className="py-3">
                              <p className="mb-0 fw-medium text-dark">{b.startTime?.slice(0, 5)}</p>
                              <span className="text-muted" style={{ fontSize: "0.75rem" }}>
                                {dayjs(b.bookingDate).format("DD/MM")}
                              </span>
                            </td>
                            <td className="py-3">
                              <Tag color={statusColor} className="m-0 border-0 fw-medium">
                                {statusLabel}
                              </Tag>
                            </td>
                            <td className="text-end pe-3 py-3">
                              <h6 className="fw-semibold mb-0 text-dark">
                                {formatVND(totalAmount)}
                              </h6>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
