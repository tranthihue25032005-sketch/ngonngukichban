export type PaymentMethod = "CASH" | "VNPAY" | "BANK_TRANSFER" | "ZALOPAY" | "WALLET";

export type BookingStatus =
  | "PENDING_CONFIRMATION"
  | "CONFIRMED"
  | "CHECKED_IN"
  | "IN_PROGRESS"
  | "COMPLETED"
  | "CANCELLED"
  | "NO_SHOW";

export type PaymentStatus =
  | "UNPAID"
  | "WAITING_DEPOSIT"
  | "DEPOSITED"
  | "PAID"
  | "REFUNDING"
  | "REFUNDED";

export interface IBookingService {
  id: number;
  bookingId: number;
  serviceId: number;
  employeeId: number;
  servicePrice: number;
  durationMinutes: number;
  status: string;
  name?: string;
  startedAt?: string | null;
  completedAt?: string | null;
  // Nested service detail 
  serviceDetails?: {
    id: number;
    name: string;
    price: number;
    durationMinutes: number;
  };
}

export interface IBookingStatusLog {
  id: number;
  bookingId: number;
  changedBy: number;
  oldStatus: string;
  newStatus: string;
  changeReason?: string;
  createdAt: string;
  // Nested user 
  changedByUser?: {
    fullName: string;
    role: string;
  };
}

export interface CustomerInfo {
  fullName: string;
  phone: string;
  email: string;
}

// Main Booking Entity
// Khớp với Sequelize Booking model
export interface IBooking {
  id: number;
  bookingCode: string;
  customerId: number;
  barberId: number;
  voucherId?: number | null;
  customerName: string;
  customerPhone: string;
  bookingDate: string;       
  startTime: string;         
  endTime: string;           
  totalDuration: number;
  totalAmount: number;
  depositAmount: number;
  note?: string;
  status: BookingStatus;
  paymentStatus: PaymentStatus;
  createdAt: string;
  updatedAt?: string;
}

// Booking kèm Relations 
export interface IBookingWithRelations extends IBooking {
  // Nested barber 
  barber?: {
    id: number;
    level: string;
    employee?: {
      id: number;
      user?: {
        fullName: string;
        phone?: string;
        avatarUrl?: string | null;
      };
    };
  };

  customer?: {
    id: number;
    fullName: string;
    email: string;
    phone: string;
    avatarUrl?: string | null;
  };

  bookingServices?: IBookingService[];
  statusLogs?: IBookingStatusLog[];
  payments?: any[];
  voucher?: any;

  // Computed helpers for UI 
  barberName?: string;
  customerEmail?: string;
  discountAmount?: number;
  serviceNames?: string[];
  services?: IBookingService[];
  logs?: IBookingStatusLog[];
}

//Available Slot
export interface IAvailableSlot {
  startTime: string;   
  endTime: string;     
  isAvailable: boolean;
  reason?: string | null;
}

// Lý do slot bị khóa (dùng cho UI cũ nếu cần)
export type SlotLockedReason = "booked" | "past" | "too_close_to_end";

// Payload gửi lên POST /bookings
export interface ICreateBookingPayload {
  serviceIds: number[];
  barberId?: number | null;
  bookingDate: string;        
  startTime: string;       
  paymentMethod?: PaymentMethod;
  voucherId?: number | null;
  customerName?: string;
  customerPhone?: string;
  note?: string;

  // Các field FE tự tính để hiển thị UI 
  endTime?: string;
  totalDuration?: number;
  totalAmount?: number;
  discountAmount?: number;
  finalAmount?: number;
  depositAmount?: number;
  customerEmail?: string;
  customerId?: number;
  walletOtp?: string; // OTP xác thực cho thanh toán Ví
}

// Response sau khi tạo booking 
export interface ICreateBookingResponse {
  bookingId: number;
  bookingCode: string;
  customerName: string;
  customerPhone: string;
  barberId: number;
  bookingDate: string;
  startTime: string;
  endTime: string;
  totalDuration: number;
  totalServiceAmount: number;
  discountAmount: number;
  totalAmount: number;
  depositAmount: number;
  status: BookingStatus;
  paymentStatus: PaymentStatus;
  services: Array<{
    id: number;
    name: string;
    price: number;
    durationMinutes: number;
  }>;
}

// Snapshot service tại thời điểm booking
export interface IBookingServiceItem {
  serviceId: number;
  name: string;
  price: number;
  durationMinutes: number;
}
