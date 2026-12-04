import { tl } from "../contexts/LanguageContext";

// User roles & statuses
export const USER_ROLE_CUSTOMER = "CUSTOMER" as const;
export const USER_ROLE_ADMIN = "ADMIN" as const;
export const USER_ROLE_EMPLOYEE = "EMPLOYEE" as const;
export const USER_ROLE_BARBER = "BARBER" as const;
export const USER_ROLE_RECEPTIONIST = "RECEPTIONIST" as const;
export const USER_ROLE_WASH_STAFF = "WASH_STAFF" as const;

export const EMPLOYEE_ROLE_LABEL: Record<string, string> = {
  get [USER_ROLE_BARBER]() { return tl("Thợ cắt tóc", "Barber"); },
  get [USER_ROLE_WASH_STAFF]() { return tl("Nhân viên gội đầu", "Wash staff"); },
  get [USER_ROLE_RECEPTIONIST]() { return tl("Lễ tân", "Receptionist"); },
  get [USER_ROLE_ADMIN]() { return tl("Quản trị viên", "Administrator"); },
};

// Employee positions
export const EMPLOYEE_POSITION_BARBER = "BARBER" as const;
export const EMPLOYEE_POSITION_SHAMPOOIST = "SHAMPOOIST" as const;
export const EMPLOYEE_POSITION_RECEPTIONIST = "RECEPTIONIST" as const;
export const EMPLOYEE_POSITION_ADMIN = "ADMIN" as const;

export const EMPLOYEE_POSITION_LABEL: Record<string, string> = {
  get [EMPLOYEE_POSITION_BARBER]() { return tl("Thợ cắt tóc", "Barber"); },
  get [EMPLOYEE_POSITION_SHAMPOOIST]() { return tl("Nhân viên gội đầu", "Wash staff"); },
  get [EMPLOYEE_POSITION_RECEPTIONIST]() { return tl("Lễ tân", "Receptionist"); },
  get [EMPLOYEE_POSITION_ADMIN]() { return tl("Quản trị viên", "Administrator"); },
};

export const USER_STATUS_ACTIVE = "ACTIVE" as const;
export const USER_STATUS_INACTIVE = "INACTIVE" as const;
export const USER_STATUS_BLOCKED = "BLOCKED" as const;

export const SERVICE_STATUS_ACTIVE = "ACTIVE" as const;
export const SERVICE_STATUS_INACTIVE = "INACTIVE" as const;

export const SERVICE_STATUS_OPTIONS = [
  { value: SERVICE_STATUS_ACTIVE, get label() { return tl("Đang hoạt động", "Active"); } },
  { value: SERVICE_STATUS_INACTIVE, get label() { return tl("Ngừng hoạt động", "Inactive"); } },
];

// Barber levels & UI mapping
export const BARBER_LEVEL_LABEL: Record<string, string> = {
  "Junior Barber": "Junior",
  "Senior Barber": "Senior",
  "Master Barber": "Master",
};

export const BARBER_LEVEL_COLOR: Record<string, string> = {
  "Junior Barber": "default",
  "Senior Barber": "blue",
  "Master Barber": "purple",
};

// Booking statuses & UI mapping
export const BOOKING_STATUS_LABEL: Record<string, string> = {
  get PENDING_CONFIRMATION() { return tl("Chờ xác nhận", "Pending confirmation"); },
  get CONFIRMED() { return tl("Đã xác nhận", "Confirmed"); },
  get CHECKED_IN() { return tl("Đã check-in", "Checked in"); },
  get IN_PROGRESS() { return tl("Đang phục vụ", "In progress"); },
  get COMPLETED() { return tl("Hoàn thành", "Completed"); },
  get CANCELLED() { return tl("Đã hủy", "Cancelled"); },
  get NO_SHOW() { return tl("Khách không đến", "No-show"); },
};

export const BOOKING_STATUS_COLOR: Record<string, string> = {
  PENDING_CONFIRMATION: "gold",
  CONFIRMED: "blue",
  CHECKED_IN: "cyan",
  IN_PROGRESS: "geekblue",
  COMPLETED: "green",
  CANCELLED: "red",
  NO_SHOW: "red",
};

// Payment statuses & UI mapping
export const PAYMENT_STATUS_LABEL: Record<string, string> = {
  get UNPAID() { return tl("Chưa thanh toán", "Unpaid"); },
  get WAITING_DEPOSIT() { return tl("Chờ đặt cọc", "Awaiting deposit"); },
  get DEPOSITED() { return tl("Đã đặt cọc", "Deposited"); },
  get PARTIAL() { return tl("Thanh toán một phần", "Partially paid"); },
  get PAID() { return tl("Đã thanh toán", "Paid"); },
  get CUSTOMER_NOT_PAID() { return tl("Khách chưa trả / Ghi nợ", "Unpaid / Debt"); },
  get REFUNDING() { return tl("Đang hoàn tiền", "Refunding"); },
  get REFUNDED() { return tl("Đã hoàn tiền", "Refunded"); },
};

export const PAYMENT_STATUS_COLOR: Record<string, string> = {
  UNPAID: "error",
  WAITING_DEPOSIT: "warning",
  DEPOSITED: "processing",
  PARTIAL: "magenta",
  PAID: "success",
  CUSTOMER_NOT_PAID: "volcano",
  REFUNDING: "warning",
  REFUNDED: "default",
};

// Booking configuration & time slots
// Mảng tên 7 ngày trong tuần (T2 -> CN) dùng cho picker ngày
export const WEEK_DAY_LABELS: readonly string[] = [
  "T2",
  "T3",
  "T4",
  "T5",
  "T6",
  "T7",
  "CN",
];

// Khung giờ mặc định dùng khi backend không trả về lịch làm việc
export const DEFAULT_TIME_SLOTS: readonly string[] = [
  "09:00", "09:30", "10:00", "10:30", "11:00", "11:30",
  "13:00", "13:30", "14:00", "14:30", "15:00", "15:30",
  "16:00", "16:30", "17:00", "17:30", "18:00", "18:30",
];

// Các khung giờ bị disable trong danh sách mặc định (đã được đặt)
export const DISABLED_TIME_SLOTS: readonly string[] = [
  "10:30", "12:00", "12:30", "13:30", "15:30", "16:30", "17:30",
];

// Khung giờ mặc định được chọn khi chưa có lựa chọn
export const DEFAULT_SELECTED_TIME_SLOT = "10:00";

// Cửa sổ cho phép đặt lịch (tính từ hôm nay)
export const BOOKING_WINDOW_DAYS = 14;

// Số ngày hiển thị trên WeekDayPicker
export const VISIBLE_DAY_COUNT = 7;

// Regex validation
export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const PHONE_REGEX = /^0\d{9}$/;
