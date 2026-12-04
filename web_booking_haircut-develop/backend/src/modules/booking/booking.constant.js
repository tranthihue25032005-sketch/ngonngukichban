// Cấu hình quy tắc đặt lịch (Business Rules)
export const BOOKING_RULES = {
  // BR004: Thời gian đặt trước tối thiểu so với giờ hiện tại (phút)
  MIN_ADVANCE_TIME_MINUTES: 30,

  // BR005: Số ngày tối đa được phép đặt trước trong tương lai (ngày)
  MAX_ADVANCE_DAYS: 14,

  // BR007: Số đơn booking tối đa (PENDING / CONFIRMED) của 1 khách trong 1 ngày
  MAX_ACTIVE_BOOKINGS_PER_DAY: 2,

  // Khoảng cách giữa các nấc giờ hiển thị trên lịch trống (phút)
  SLOT_INTERVAL_MINUTES: 30,

  // BR009: Ngưỡng tổng tiền đơn hàng bắt buộc phải đặt cọc trước (VNĐ)
  DEPOSIT_THRESHOLD_AMOUNT: 200000,

  // BR009: Tỷ lệ tiền đặt cọc trên tổng hóa đơn (30%)
  DEPOSIT_PERCENTAGE: 0.3,

  // BR010: Thời gian chờ tối đa để khách thanh toán tiền cọc trước khi hủy (phút)
  PAYMENT_TIMEOUT_MINUTES: 15,

  // Tiền tố cho mã đặt lịch (Booking Code)
  BOOKING_CODE_PREFIX: "VFB",
};

// Các lý do khung giờ không khả dụng (Trả về cho Frontend trong API `GET /available-slots`)
export const SLOT_UNAVAILABLE_REASON = {
  BOOKED: "BOOKED",                               // Slot đã có người khác đặt
  PAST_TIME: "PAST_TIME",                         // Khung giờ đã trôi qua trong ngày
  INSUFFICIENT_DURATION: "INSUFFICIENT_DURATION", // Khoảng trống không đủ cho tổng thời lượng dịch vụ
  BARBER_OFF: "BARBER_OFF",                       // Thợ cắt tóc nghỉ ca/nghỉ làm
};

// Các action chuẩn khi ghi log lịch sử đơn hàng vào bảng `booking_status_logs`
export const BOOKING_LOG_ACTIONS = {
  CREATE_BOOKING: "CREATE_BOOKING",
  STATUS_CHANGE: "STATUS_CHANGE",
  AUTO_CANCEL_TIMEOUT: "AUTO_CANCEL_TIMEOUT",
};

// Ánh xạ trạng thái sang tiếng Việt cho thông báo/error message
export const BOOKING_STATUS_VN_LABEL = {
  PENDING_CONFIRMATION: "Chờ xác nhận",
  CONFIRMED: "Đã xác nhận",
  CHECKED_IN: "Đã có mặt",
  IN_PROGRESS: "Đang phục vụ",
  COMPLETED: "Hoàn thành",
  CANCELLED: "Đã hủy",
  NO_SHOW: "Khách không đến"
};

export const formatStatusVN = (status) => BOOKING_STATUS_VN_LABEL[status] || status;
