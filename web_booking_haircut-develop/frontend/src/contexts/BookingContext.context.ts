import { createContext } from "react";
import type { IBarberWithRelations } from "../types/barber";
import type { IService } from "../types/service";
import type { IVoucher } from "../types/voucher";
import type { CustomerInfo, PaymentMethod } from "../types/booking.type";

// Quản lý state cho trang Booking, tự động tính toán tổng tiền và reset thời gian khi thay đổi đầu vào
export interface BookingContextValue {
  customer: CustomerInfo;
  setCustomer: (info: CustomerInfo) => void;

  selectedServiceIds: number[];
  selectedServices: IService[];
  toggleService: (serviceId: number) => void;
  setServicesIds: (serviceIds: number[]) => void;

  selectedBarber: IBarberWithRelations | null;
  isRandomBarber: boolean;
  setIsRandomBarber: (val: boolean) => void;
  selectBarber: (barber: IBarberWithRelations) => void;
  clearBarber: () => void;

  selectedDate: string;
  setSelectedDate: (date: string) => void;
  selectedTime: string;
  setSelectedTime: (time: string) => void;

  selectedVoucher: IVoucher | null;
  setSelectedVoucher: (voucher: IVoucher | null) => void;
  // Voucher vừa bị auto-gỡ do không còn đủ điều kiện — UI observe để toast.
  invalidatedVoucher: IVoucher | null;
  acknowledgeVoucherInvalidated: () => void;
  note: string;
  setNote: (note: string) => void;
  paymentMethod: PaymentMethod;
  setPaymentMethod: (method: PaymentMethod) => void;

  totalAmount: number; // tổng tiền dịch vụ
  totalDuration: number; // phút
  barberDuration: number; // thời gian cắt tóc thực tế của thợ (không tính gội đầu)
  hasSpaServices: boolean; // có dịch vụ gội đầu/spa không
  discountAmount: number; // tiền giảm voucher
  finalAmount: number; // = totalAmount - discountAmount
  depositAmount: number; // BR009: 30% nếu final >= 200.000
  depositPercent: number;
  remainingAmount: number; // finalAmount - depositAmount

  resetDraft: () => void;
}

export const BookingContext = createContext<BookingContextValue | undefined>(
  undefined,
);