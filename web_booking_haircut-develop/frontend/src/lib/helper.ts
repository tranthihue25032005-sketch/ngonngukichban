import type { CustomerInfo, PaymentMethod, IAvailableSlot, SlotLockedReason } from "../types/booking.type";
import type { IVoucher } from "../types/voucher";
import { EMAIL_REGEX, PHONE_REGEX, BOOKING_WINDOW_DAYS } from "./constants";
import { tl } from "../contexts/LanguageContext";

// Booking Draft Storage
const STORAGE_KEY = "booking_draft_v1";

// Chỉ lưu lại các field cơ bản (không lưu object phức tạp như selectedServices)
export interface BookingDraft {
  version: 1;
  customer: CustomerInfo;
  selectedServiceIds: number[];
  selectedBarberId: number | null;
  selectedDate: string;
  selectedTime: string;
  voucherCode: string | null;
  note: string;
  paymentMethod: PaymentMethod;
}

function isPaymentMethod(v: unknown): v is PaymentMethod {
  return v === "CASH" || v === "DEPOSIT" || v === "BANK_TRANSFER" || v === "VNPAY" || v === "MOMO" || v === "ZALOPAY";
}

function isCustomerInfo(v: unknown): v is CustomerInfo {
  if (!v || typeof v !== "object") return false;
  const c = v as Record<string, unknown>;
  return (
    typeof c.fullName === "string" &&
    typeof c.phone === "string" &&
    typeof c.email === "string"
  );
}

function isValidDraft(v: unknown): v is BookingDraft {
  if (!v || typeof v !== "object") return false;
  const d = v as Record<string, unknown>;
  if (d.version !== 1) return false;
  if (!isCustomerInfo(d.customer)) return false;
  if (!Array.isArray(d.selectedServiceIds)) return false;
  if (d.selectedBarberId !== null && typeof d.selectedBarberId !== "number")
    return false;
  if (typeof d.selectedDate !== "string") return false;
  if (typeof d.selectedTime !== "string") return false;
  if (d.voucherCode !== null && typeof d.voucherCode !== "string") return false;
  if (typeof d.note !== "string") return false;
  if (!isPaymentMethod(d.paymentMethod)) return false;
  return true;
}

export function loadDraft(): BookingDraft | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as unknown;
    return isValidDraft(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function saveDraft(draft: BookingDraft): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(draft));
  } catch {
    // localStorage quota / disabled → bỏ qua, không chặn flow
  }
}

export function clearDraftStorage(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}

// Booking Utils
// Khoảng cách giữa 2 slot liền kề, đơn vị phút.
export const SLOT_STEP_MINUTES = 30;

// Ca làm việc mặc định — dùng khi barber chưa có schedule cụ thể.
export const DEFAULT_SHIFT_START = "08:00";
export const DEFAULT_SHIFT_END = "19:30";

// Buffer tối thiểu trước giờ hiện tại — slot cũ hơn buffer bị coi là "past".
export const PAST_BUFFER_MINUTES = 30;

// "HH:mm" → số phút kể từ 00:00.
export const toMinutes = (hhmm: string): number => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
};

// Số phút kể từ 00:00 → "HH:mm" (zero-padded).
export const toHHMM = (mins: number): string =>
  `${String(Math.floor(mins / 60)).padStart(2, "0")}:${String(mins % 60).padStart(2, "0")}`;

// Date → "YYYY-MM-DD".
export const formatDateKey = (d: Date): string => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
};

// Sinh slot thô từ 1 ca làm việc [start, end), chia đều theo SLOT_STEP.
// Slot cuối cùng phải kết thúc ≤ end (không tràn ra ngoài).
export const generateRawSlots = (startHHMM: string, endHHMM: string): string[] => {
  const start = toMinutes(startHHMM);
  const end = toMinutes(endHHMM);
  const result: string[] = [];
  for (let m = start; m <= end; m += SLOT_STEP_MINUTES) {
    result.push(toHHMM(m));
  }
  return result;
};

// Date Helpers
// Helper: yyyy-MM-dd (HTML date input format)
export function formatDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function getToday(): Date {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

export function parseDate(s: string): Date | null {
  if (!s) return null;
  const [y, m, day] = s.split("-").map(Number);
  if (!y || !m || !day) return null;
  const d = new Date(y, m - 1, day);
  d.setHours(0, 0, 0, 0);
  return d;
}

export function addDays(d: Date, n: number): Date {
  const r = new Date(d);
  r.setDate(r.getDate() + n);
  return r;
}

// So sánh ngày (bỏ qua giờ phút giây)
export function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export function isBeforeToday(s: string): boolean {
  const d = parseDate(s);
  if (!d) return false;
  return d.getTime() < getToday().getTime();
}

export function isAfterMax(s: string): boolean {
  const d = parseDate(s);
  if (!d) return false;
  const max = addDays(getToday(), BOOKING_WINDOW_DAYS);
  return d.getTime() > max.getTime();
}

export function isInRange(s: string): boolean {
  return !isBeforeToday(s) && !isAfterMax(s);
}

// 0 = CN, 1 = T2, ... 6 = T7 — khớp với WEEK_DAY_LABELS
export function getVietnameseDayIndex(d: Date): number {
  const js = d.getDay();
  return js === 0 ? 6 : js - 1;
}

// Formatting Helpers
export const formatVND = (v: any): string => {
  const num = Number(v);
  return !isNaN(num) && num > 0
    ? num.toLocaleString("vi-VN", { style: "currency", currency: "VND" })
    : "0 ₫";
};

export const formatVnd = (n: number): string =>
  new Intl.NumberFormat("vi-VN").format(n) + "đ";

export const formatVndCurrency = (v: number): string =>
  v.toLocaleString("vi-VN", { style: "currency", currency: "VND" });

// Slot State Helpers
export const SLOT_STATE_LABELS: Record<SlotLockedReason, string> = {
  get booked() { return tl("Đã có khách đặt", "Already booked"); },
  get past() { return tl("Đã qua giờ làm việc", "Time has passed"); },
  get too_close_to_end() { return tl("Không đủ thời gian thực hiện", "Not enough time left"); },
};

// Ghi đè trạng thái slot dựa trên thời gian hiện tại, thời lượng DV và giờ đóng cửa
export const resolveSlotStates = (params: {
  slots: IAvailableSlot[];
  date: string;
  durationMinutes: number;
  endOfDayTime?: string;
  now?: Date;
}): IAvailableSlot[] => {
  const { slots, date, durationMinutes } = params;
  const now = params.now ?? new Date();
  const todayStr =
    `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(
      now.getDate(),
    ).padStart(2, "0")}`;
  const isToday = date === todayStr;
  const currentMinutes = now.getHours() * 60 + now.getMinutes();

  const endTime = params.endOfDayTime ?? slots.at(-1)?.startTime ?? "21:00";
  const endMinutes = toMinutes(endTime);

  return slots.map((slot) => {
    const slotMinutes = toMinutes(slot.startTime);

    if (isToday && slotMinutes < currentMinutes + PAST_BUFFER_MINUTES) {
      return { ...slot, isAvailable: false, reason: "past" };
    }
    if (slotMinutes + durationMinutes > endMinutes) {
      return { ...slot, isAvailable: false, reason: "too_close_to_end" };
    }
    if (!slot.isAvailable) {
      return { ...slot, reason: "booked" };
    }
    return slot;
  });
};

// Helper dùng cho UI — classify trạng thái render
export const isSelectable = (slot: IAvailableSlot): boolean =>
  slot.isAvailable;

// "Đã hết lịch trong ngày" — có slot nhưng tất cả đều disabled
export const allSlotsLocked = (slots: IAvailableSlot[]): boolean =>
  slots.length > 0 && slots.every((s) => !s.isAvailable);

// "Barber không làm việc ngày này" — BE trả rỗng
export const isEmptySchedule = (slots: IAvailableSlot[]): boolean =>
  slots.length === 0;

// Validators
export interface CustomerInfoValidation {
  nameError: string;
  phoneError: string;
  emailError: string;
  isValid: boolean;
}

export function validateCustomerInfo(customer: CustomerInfo): CustomerInfoValidation {
  const nameError =
    customer.fullName.trim().length === 0 ? "Vui lòng nhập họ tên" : "";
  const phoneError =
    customer.phone.length === 0
      ? "Vui lòng nhập số điện thoại"
      : !PHONE_REGEX.test(customer.phone)
        ? "Số điện thoại phải có 10 số, bắt đầu bằng 0"
        : "";
  const emailError =
    customer.email.length === 0
      ? "Vui lòng nhập email"
      : !EMAIL_REGEX.test(customer.email)
        ? "Email không đúng định dạng"
        : "";

  return {
    nameError,
    phoneError,
    emailError,
    isValid: nameError === "" && phoneError === "",
  };
}

// Voucher Helpers
const formatVndNumber = (n: number) =>
  new Intl.NumberFormat("vi-VN").format(n);

export const formatVoucherDescription = (voucher: IVoucher): string => {
  const discountText =
    voucher.discountType === "PERCENT"
      ? tl(
          `Giảm ${voucher.discountValue}% tối đa ${formatVndNumber(voucher.maxDiscountAmount || 0)}đ`,
          `${voucher.discountValue}% off, max ${formatVndNumber(voucher.maxDiscountAmount || 0)}đ`
        )
      : tl(
          `Giảm ${formatVndNumber(voucher.discountValue)}đ`,
          `${formatVndNumber(voucher.discountValue)}đ off`
        );

  const minOrderText =
    voucher.minOrderAmount > 0
      ? tl(
          ` · Đơn tối thiểu ${formatVndNumber(voucher.minOrderAmount)}đ`,
          ` · Min order ${formatVndNumber(voucher.minOrderAmount)}đ`
        )
      : "";

  return discountText + minOrderText;
};

// Lọc danh sách ID dịch vụ được chọn theo đúng quy tắc đặt lịch (như khi tạo lịch tại quầy / trên app)
export const filterSelectedServiceIds = (newValues: number[], services: any[]): number[] => {
  let values = [...newValues];

  // 1. Combo (cat 6) không được chọn cùng với Cắt (cat 1) và Gội (cat 4 chứa "gội")
  const hasCombo = values.some(id => services.find(s => s.id === id)?.category_id === 6);
  const hasCut = values.some(id => services.find(s => s.id === id)?.category_id === 1);
  const hasGoi = values.some(id => {
     const s = services.find(x => x.id === id);
     return s?.category_id === 4 && s?.name?.toLowerCase().includes("gội");
  });

  if (hasCombo && (hasCut || hasGoi)) {
    const newestId = values[values.length - 1];
    const newestS = services.find(s => s.id === newestId);
    const isNewestCombo = newestS?.category_id === 6;

    if (isNewestCombo) {
      values = values.filter(id => {
        const s = services.find(x => x.id === id);
        if (!s) return true;
        if (s.category_id === 1) return false;
        if (s.category_id === 4 && s.name?.toLowerCase().includes("gội")) return false;
        return true;
      });
    } else {
      values = values.filter(id => services.find(x => x.id === id)?.category_id !== 6);
    }
  }

  const categoryCounts: Record<number, number[]> = {};
  values.forEach(id => {
    const s = services.find(x => x.id === id);
    if (s && s.category_id) {
      if (!categoryCounts[s.category_id]) categoryCounts[s.category_id] = [];
      categoryCounts[s.category_id].push(id);
    }
  });

  for (const [catIdStr, ids] of Object.entries(categoryCounts)) {
    const catId = Number(catIdStr);
    let limit = 0;

    if (catId === 1) limit = 1; // Cắt
    else if (catId === 2) limit = 1; // Uốn
    else if (catId === 3) {
      // Nhuộm: có tẩy -> max 2 (1 tẩy + 1 nhuộm khác)
      const hasTay = ids.some(id => services.find(x => x.id === id)?.name?.toLowerCase().includes("tẩy"));
      limit = hasTay ? 2 : 1;
    }
    else if (catId === 4) {
      // Gội / Thư giãn: Chỉ giới hạn dịch vụ "gội" là 1
      const goiIds = ids.filter(id => services.find(x => x.id === id)?.name?.toLowerCase().includes("gội"));
      if (goiIds.length > 1) {
        const idToRemove = goiIds[0];
        values = values.filter(id => id !== idToRemove);
      }
      continue;
    }
    else if (catId === 6) limit = 1; // Combo

    if (limit > 0 && ids.length > limit) {
      const idToRemove = ids[0];
      values = values.filter(id => id !== idToRemove);
    }
  }

  // Tổng số lượng dịch vụ tối đa là 5
  if (values.length > 5) {
    values = values.slice(1);
  }

  return values;
};

// Kiểm tra xem một dịch vụ có bị vô hiệu hóa (không cho chọn thêm) dựa trên danh sách đang chọn hay không
export const isServiceDisabled = (
  svc: any,
  selectedIds: number[],
  allServices: any[]
): { disabled: boolean; reason?: string } => {
  if (!svc || selectedIds.includes(svc.id)) {
    return { disabled: false };
  }

  // 1. Giới hạn tổng số lượng dịch vụ
  if (selectedIds.length >= 5) {
    return { disabled: true, reason: tl("Đã đạt tối đa 5 dịch vụ", "Maximum 5 services reached") };
  }

  // 2. Trạng thái dịch vụ
  if (svc.status && svc.status !== "ACTIVE") {
    return { disabled: true, reason: tl("Dịch vụ đang tạm dừng", "Service is temporarily unavailable") };
  }

  const selectedServices = allServices.filter(s => selectedIds.includes(s.id));

  // 3. Xung đột Combo vs Cắt / Gội
  const isCombo = svc.category_id === 6 || svc.categoryName?.toLowerCase() === "combo";
  const isCut = svc.category_id === 1 || svc.categoryName?.toLowerCase() === "cắt";
  const isGoi = (svc.category_id === 4 || svc.categoryName?.toLowerCase() === "thư giãn và chăm sóc da") && svc.name?.toLowerCase().includes("gội");

  if (isCombo) {
    const hasCutOrGoiSelected = selectedServices.some(s => {
      const sCut = s.category_id === 1 || s.categoryName?.toLowerCase() === "cắt";
      const sGoi = (s.category_id === 4 || s.categoryName?.toLowerCase() === "thư giãn và chăm sóc da") && s.name?.toLowerCase().includes("gội");
      return sCut || sGoi;
    });
    if (hasCutOrGoiSelected) {
      return { disabled: true, reason: tl("Combo không chọn cùng dịch vụ Cắt hoặc Gội", "Combo cannot be combined with Haircut or Wash") };
    }
  }

  if (isCut || isGoi) {
    const hasComboSelected = selectedServices.some(s => s.category_id === 6 || s.categoryName?.toLowerCase() === "combo");
    if (hasComboSelected) {
      return { disabled: true, reason: tl("Không thể chọn cùng gói Combo", "Cannot be combined with a Combo") };
    }
  }

  if (isCombo) {
    const comboCount = selectedServices.filter(s => s.category_id === 6 || s.categoryName?.toLowerCase() === "combo").length;
    if (comboCount >= 1) {
      return { disabled: true, reason: tl("Chỉ được chọn tối đa 1 dịch vụ Combo", "You can select at most 1 Combo") };
    }
  }

  // 4. Giới hạn theo từng danh mục
  if (isCut) {
    const cutCount = selectedServices.filter(s => s.category_id === 1 || s.categoryName?.toLowerCase() === "cắt").length;
    if (cutCount >= 1) {
      return { disabled: true, reason: tl("Danh mục Cắt chỉ được chọn tối đa 1 dịch vụ", "You can select at most 1 Haircut service") };
    }
  }

  const isUon = svc.category_id === 2 || svc.categoryName?.toLowerCase() === "uốn";
  if (isUon) {
    const uonCount = selectedServices.filter(s => s.category_id === 2 || s.categoryName?.toLowerCase() === "uốn").length;
    if (uonCount >= 1) {
      return { disabled: true, reason: tl("Danh mục Uốn chỉ được chọn tối đa 1 dịch vụ", "You can select at most 1 Perm service") };
    }
  }

  const isNhuom = svc.category_id === 3 || svc.categoryName?.toLowerCase() === "nhuộm";
  if (isNhuom) {
    const hasTay = selectedServices.some(s => (s.category_id === 3 || s.categoryName?.toLowerCase() === "nhuộm") && s.name?.toLowerCase().includes("tẩy"));
    const maxNhuom = hasTay ? 2 : 1;
    const nhuomCount = selectedServices.filter(s => s.category_id === 3 || s.categoryName?.toLowerCase() === "nhuộm").length;
    if (nhuomCount >= maxNhuom) {
      return { disabled: true, reason: tl("Danh mục Nhuộm đã đạt giới hạn tối đa", "Coloring category limit reached") };
    }
  }

  if (isGoi) {
    const goiCount = selectedServices.filter(s => {
      return (s.category_id === 4 || s.categoryName?.toLowerCase() === "thư giãn và chăm sóc da") && s.name?.toLowerCase().includes("gội");
    }).length;
    if (goiCount >= 1) {
      return { disabled: true, reason: tl("Chỉ được chọn 1 dịch vụ Gội", "You can select at most 1 Wash service") };
    }
  }

  return { disabled: false };
};




export const calculateBookingDiscountAndTotal = (data: any) => {
  if (!data) return { originalPrice: 0, computedDiscount: 0, finalPrice: 0, depositAmount: 0, paidAmount: 0, previouslyPaid: 0, calcRemainingAmount: 0 };
  const booking = data.booking || data;
  const invoice = data.booking ? data : (data.invoice || data);
  
  const activeServicesList = invoice.details || booking.bookingServices || booking.services || [];
  
  let servicesSum = 0;
  if (activeServicesList.length > 0) {
      servicesSum = activeServicesList.reduce((acc: number, s: any) => {
         const price = Number(s.servicePrice || s.price || s.service?.price) || 0;
         const qty = Number(s.quantity || 1);
         return acc + (price * qty);
      }, 0);
  }

  let originalPrice = servicesSum;
  if (originalPrice === 0) {
      if (invoice.subtotal) {
          originalPrice = Number(invoice.subtotal);
      } else if (booking.subtotal) {
          originalPrice = Number(booking.subtotal);
      } else {
          originalPrice = Number(booking.totalAmount || booking.total_amount) || 0;
      }
  }

  let computedDiscount = Number(invoice.discountAmount || invoice.voucherDiscount || booking.discountAmount || booking.discount_amount) || 0;
  const v = booking.voucher || booking.voucherInfo || invoice.voucher;

  if (v && originalPrice > 0) {
    const discountType = v.discountType || v.discount_type;
    const discountValue = Number(v.discountValue || v.discount_value) || 0;
    const maxDiscount = Number(v.maxDiscountAmount || v.max_discount_amount || v.maxDiscount || v.max_discount) || 0;
    const minOrder = Number(v.minOrderAmount || v.min_order_amount || v.minOrder || v.min_order) || 0;

    if (originalPrice >= minOrder) {
      if (discountType === "FIXED") {
        computedDiscount = discountValue;
      } else if (discountType === "PERCENT" || discountType === "PERCENTAGE") {
        computedDiscount = (originalPrice * discountValue) / 100;
        if (maxDiscount > 0 && computedDiscount > maxDiscount) {
          computedDiscount = maxDiscount;
        }
      }
      if (computedDiscount > originalPrice) {
        computedDiscount = originalPrice;
      }
    }
  }

  const finalPrice = Math.max(0, originalPrice - computedDiscount);
  const depositAmount = Number(booking.depositAmount || booking.deposit_amount) || 0;
  
  let totalPaidFromPayments = 0;
  if (booking.payments && Array.isArray(booking.payments)) {
      totalPaidFromPayments = booking.payments
          .filter((p: any) => p.paymentStatus === 'SUCCESS')
          .reduce((sum: number, p: any) => sum + (Number(p.amount) || 0), 0);
  }
  
  let paidAmount = Math.max(depositAmount, totalPaidFromPayments);

  if (booking.paymentStatus === "PAID" || (invoice && invoice.paymentStatus === "PAID")) {
      paidAmount = Math.max(finalPrice, paidAmount);
  }

  const previouslyPaid = Math.max(0, paidAmount - depositAmount);

  return {
    originalPrice,
    computedDiscount,
    finalPrice,
    depositAmount,
    paidAmount,
    previouslyPaid,
    calcRemainingAmount: Math.max(0, finalPrice - paidAmount)
  };
};
