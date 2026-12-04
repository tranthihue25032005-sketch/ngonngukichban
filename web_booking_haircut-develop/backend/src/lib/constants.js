// Vai trò người dùng trong hệ thống 
export const USER_ROLES = {
  CUSTOMER: "CUSTOMER",
  BARBER: "BARBER",
  RECEPTIONIST: "RECEPTIONIST",
  ADMIN: "ADMIN",
};

// Trạng thái tài khoản người dùng 
export const USER_STATUS = {
  ACTIVE: "ACTIVE",
  INACTIVE: "INACTIVE",
  BLOCKED: "BLOCKED",
};

// Trạng thái đơn đặt lịch 
export const BOOKING_STATUS = {
  PENDING_CONFIRMATION: "PENDING_CONFIRMATION", // Chờ xác nhận
  CONFIRMED: "CONFIRMED",                       // Đã xác nhận 
  CHECKED_IN: "CHECKED_IN",                     // Đã check-in
  IN_PROGRESS: "IN_PROGRESS",                   // Đang phục vụ
  COMPLETED: "COMPLETED",                       // Đã hoàn thành
  CANCELLED: "CANCELLED",                       // Đã hủy
  NO_SHOW: "NO_SHOW",                           // Khách không đến
};

//Trạng thái thanh toán của đơn đặt lịch
export const BOOKING_PAYMENT_STATUS = {
  UNPAID: "UNPAID",                   // Chưa thanh toán
  WAITING_DEPOSIT: "WAITING_DEPOSIT", // Chờ đặt cọc
  DEPOSITED: "DEPOSITED",             // Đã đặt cọc
  PAID: "PAID",                       // Đã thanh toán
  REFUNDING: "REFUNDING",             // Đang chờ hoàn tiền
  REFUNDED: "REFUNDED",               // Đã hoàn tiền
};

// Trạng thái giao dịch của bảng thanh toán
export const PAYMENT_STATUS = {
  PENDING: "PENDING",       // Đang chờ xử lý
  SUCCESS: "SUCCESS",       // Giao dịch thành công
  FAILED: "FAILED",         // Giao dịch thất bại
  PROCESSING: "PROCESSING", // Đang xử lý
  REFUNDED: "REFUNDED",     // Đã hoàn tiền
};

//Phương thức thanh toán được hỗ trợ
export const PAYMENT_METHOD = {
  CASH: "CASH",                   // Tiền mặt
  BANK_TRANSFER: "BANK_TRANSFER", // Chuyển khoản ngân hàng
  VNPAY: "VNPAY",             // Ví VNPAY
  ZALOPAY: "ZALOPAY",         // Ví ZaloPay
  WALLET: "WALLET",           // Ví của tôi (Khách hàng)
};

// Trạng thái của từng dịch vụ trong đơn booking
export const BOOKING_SERVICE_STATUS = {
  PENDING: "PENDING",         // Chưa làm
  IN_PROGRESS: "IN_PROGRESS", // Đang làm
  COMPLETED: "COMPLETED",     // Đã xong dịch vụ này
  CANCELLED: "CANCELLED",     // Đã hủy dịch vụ này
};