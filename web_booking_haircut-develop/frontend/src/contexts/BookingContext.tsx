import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "./AuthContext";
import type { IBarberWithRelations } from "../types/barber";
import type { IService } from "../types/service";
import type { IVoucher } from "../types/voucher";
import type { CustomerInfo, PaymentMethod } from "../types/booking.type";
import {
  BookingContext,
  type BookingContextValue,
} from "./BookingContext.context";
import { useServices } from "../hooks/useService";
import { voucherService } from "../services/voucher.service";


// BR009 — ngưỡng áp dụng đặt cọc 30%
const DEPOSIT_THRESHOLD = 200_000;
const DEPOSIT_PERCENT = 0.3;

const emptyCustomer = (): CustomerInfo => ({
  fullName: "",
  phone: "",
  email: "",
});

interface BookingProviderProps {
  children: ReactNode;
  // Các serviceId cần prefill khi click "Đặt lịch" từ danh sách DV
  prefillServiceIds?: number[];
  prefillNote?: string;
}

// Provider chứa toàn bộ state + derived state cho luồng Đặt lịch.
export function BookingProvider({
  children,
  prefillServiceIds,
  prefillNote,
}: BookingProviderProps) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { data: services = [] as IService[] } = useServices();

  // Lấy dữ liệu vouchers thuần túy để tự kiểm tra lại mã giảm giá
  const { data: vouchers = [] as IVoucher[] } = useQuery({
    queryKey: ["vouchers"],
    queryFn: voucherService.getAvailableVouchers,
    staleTime: 5 * 60 * 1000,
  });


  const derivedInitialCustomer = useMemo<CustomerInfo>(() => {
    if (user) {
      // User đã đăng nhập → ưu tiên data từ user (mới nhất)
      return { fullName: user.full_name, phone: user.phone, email: user.email };
    }
    return emptyCustomer();
  }, [user]);


  const [customer, setCustomer] = useState<CustomerInfo>(derivedInitialCustomer);


  const [selectedDate, setSelectedDateState] = useState<string>("");
  const [selectedTimeState, setSelectedTimeState] = useState<string>("");

  const setSelectedTime = useCallback((time: string) => {
    setSelectedTimeState(time);
    setSelectedBarber(null);
  }, []);
  // prefillServiceIds (từ query param khi click "Đặt lịch" ở trang DV) 
  const [selectedServiceIds, setSelectedServiceIds] = useState<number[]>(() => {
    if (prefillServiceIds && prefillServiceIds.length > 0) {
      return [...prefillServiceIds];
    }
    return [];
  });

  // Filter ra các id không còn tồn tại trong services list hiện tại
  useEffect(() => {
    if (services.length > 0 && selectedServiceIds.length > 0) {
      const validIds = new Set(services.map((s) => s.id));
      const cleaned = selectedServiceIds.filter((id) => validIds.has(id));
      if (cleaned.length !== selectedServiceIds.length) {
        setSelectedServiceIds(cleaned);
        if (cleaned.length === 0 || cleaned.length < selectedServiceIds.length) {
          setSelectedTime("");
        }
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [services]);

  const toggleService = useCallback(
    (serviceId: number) => {
      setSelectedServiceIds((prev) => {
        if (prev.includes(serviceId)) {
          return prev.filter((id) => id !== serviceId);
        }
        setSelectedTimeState("");
        setSelectedBarber(null);
        return [...prev, serviceId];
      });
    },
    [],
  );

  const setServicesIds = useCallback((newIds: number[]) => {
    setSelectedServiceIds(newIds);
    setSelectedTimeState("");
    setSelectedBarber(null);
  }, []);

  const servicesById = useMemo(
    () => new Map(services.map((s) => [s.id, s])),
    [services],
  );

  const selectedServices = useMemo(
    () =>
      selectedServiceIds
        .map((id) => servicesById.get(id))
        .filter((s): s is IService => Boolean(s)),
    [selectedServiceIds, servicesById],
  );


  const [selectedBarber, setSelectedBarber] =
    useState<IBarberWithRelations | null>(null);
  const [isRandomBarber, setIsRandomBarber] = useState<boolean>(false);

  const selectBarber = useCallback(
    (barber: IBarberWithRelations) => {
      setSelectedBarber(barber);
    },
    [],
  );

  const clearBarber = useCallback(() => {
    setSelectedBarber(null);
    setIsRandomBarber(false);
  }, []);

  const setSelectedDate = useCallback((date: string) => {
    setSelectedDateState(date);
    setSelectedTimeState("");
    setSelectedBarber(null);
    setIsRandomBarber(false);
  }, []);


  const [selectedVoucher, setSelectedVoucherRaw] = useState<IVoucher | null>(
    null,
  );
  const [voucherCode, setVoucherCode] = useState<string | null>(null);
  // Lưu voucher vừa bị vô hiệu hóa để hiển thị thông báo lỗi
  const [invalidatedVoucher, setInvalidatedVoucher] =
    useState<IVoucher | null>(null);

  const setSelectedVoucher = useCallback((voucher: IVoucher | null) => {
    setSelectedVoucherRaw(voucher);
    setVoucherCode(voucher?.code ?? null);
  }, []);

  const acknowledgeVoucherInvalidated = useCallback(() => {
    setInvalidatedVoucher(null);
  }, []);

  const [note, setNote] = useState<string>(prefillNote || "");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("CASH");


  const totalAmount = useMemo(
    () => selectedServices.reduce((acc, s) => acc + Number(s.price || 0), 0),
    [selectedServices],
  );

  const totalDuration = useMemo(
    () => selectedServices.reduce((acc, s) => acc + Number(s.duration_minutes || 0), 0),
    [selectedServices],
  );

  const barberDuration = useMemo(
    () => selectedServices.reduce((acc, s) => {
      if (s.category_id === 6 || s.name.toLowerCase().includes("combo")) {
        return acc + 50;
      }
      if (s.is_spa) return acc;
      return acc + Number(s.duration_minutes || 0);
    }, 0),
    [selectedServices],
  );

  const hasSpaServices = useMemo(
    () => selectedServices.some(s => s.is_spa),
    [selectedServices]
  );

  const discountAmount = useMemo(() => {
    if (!selectedVoucher) return 0;
    if (totalAmount < selectedVoucher.minOrderAmount) return 0;
    if (selectedVoucher.discountType === "PERCENT") {
      const raw = Math.round(
        (totalAmount * selectedVoucher.discountValue) / 100,
      );
      return Math.min(raw, selectedVoucher.maxDiscountAmount || raw);
    }
    return Math.min(selectedVoucher.discountValue, totalAmount);
  }, [selectedVoucher, totalAmount]);

  const finalAmount = Math.max(0, totalAmount - discountAmount);

  const { depositPercent, depositAmount } = useMemo(() => {
    const needsDeposit =
      selectedServices.some((s) => s.is_deposit_required) ||
      totalAmount >= DEPOSIT_THRESHOLD;
    if (!needsDeposit) return { depositPercent: 0, depositAmount: 0 };
    return {
      depositPercent: DEPOSIT_PERCENT,
      depositAmount: Math.round(totalAmount * DEPOSIT_PERCENT),
    };
  }, [selectedServices, totalAmount]);

  const remainingAmount = Math.max(0, finalAmount - depositAmount);

  // Auto-gỡ voucher khi không đủ điều kiện
  useEffect(() => {
    if (!selectedVoucher) return;
    if (totalAmount < selectedVoucher.minOrderAmount) {
      setInvalidatedVoucher(selectedVoucher);
      setSelectedVoucherRaw(null);
      setVoucherCode(null);
    }
  }, [selectedVoucher, totalAmount]);

  // Re-validate voucher code khi vouchers/totalAmount sẵn sàng
  useEffect(() => {
    if (!voucherCode) {
      if (selectedVoucher !== null) setSelectedVoucherRaw(null);
      return;
    }
    if (vouchers.length === 0) return;

    const matched = vouchers.find((v) => v.code === voucherCode);
    const today = new Date().toISOString().slice(0, 10);
    const isValid =
      matched &&
      matched.status === "ACTIVE" &&
      (!matched.startDate || matched.startDate <= today) &&
      (!matched.endDate || matched.endDate >= today) &&
      (!matched.quantity || matched.quantity > matched.usedCount) &&
      totalAmount >= matched.minOrderAmount;

    if (!isValid) {
      // Voucher không còn hợp lệ → clear im lặng theo yêu cầu user
      setSelectedVoucherRaw(null);
      setVoucherCode(null);
    } else if (!selectedVoucher || selectedVoucher.code !== matched!.code) {
      setSelectedVoucherRaw(matched!);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [voucherCode, vouchers, totalAmount]);

  // Reset draft sau khi đặt thành công
  const resetDraft = useCallback(() => {
    setCustomer(user
      ? { fullName: user.full_name, phone: user.phone, email: user.email }
      : emptyCustomer()
    );
    setSelectedServiceIds([]);
    setSelectedBarber(null);
    setSelectedDateState("");
    setSelectedTimeState("");
    setSelectedVoucherRaw(null);
    setVoucherCode(null);
    setNote("");
    setPaymentMethod("CASH");
    queryClient.invalidateQueries({ queryKey: ["availableSlots"] });
  }, [queryClient, user]);

  const value = useMemo<BookingContextValue>(
    () => ({
      customer,
      setCustomer,
      selectedServiceIds,
      selectedServices,
      toggleService,
      setServicesIds,
      selectedBarber,
      isRandomBarber,
      setIsRandomBarber,
      selectBarber,
      clearBarber,
      selectedDate,
      setSelectedDate,
      selectedTime: selectedTimeState,
      setSelectedTime,
      selectedVoucher,
      setSelectedVoucher,
      invalidatedVoucher,
      acknowledgeVoucherInvalidated,
      note,
      setNote,
      paymentMethod,
      setPaymentMethod,
      totalAmount,
      totalDuration,
      barberDuration,
      hasSpaServices,
      discountAmount,
      finalAmount,
      depositAmount,
      depositPercent,
      remainingAmount,
      resetDraft,
    }),
    [
      customer,
      selectedServiceIds,
      selectedServices,
      toggleService,
      setServicesIds,
      selectedBarber,
      isRandomBarber,
      setIsRandomBarber,
      selectBarber,
      clearBarber,
      selectedDate,
      setSelectedDate,
      selectedTimeState,
      selectedVoucher,
      setSelectedVoucher,
      invalidatedVoucher,
      acknowledgeVoucherInvalidated,
      note,
      paymentMethod,
      totalAmount,
      totalDuration,
      barberDuration,
      hasSpaServices,
      discountAmount,
      finalAmount,
      depositAmount,
      depositPercent,
      remainingAmount,
      resetDraft,
    ],
  );

  return (
    <BookingContext.Provider value={value}>{children}</BookingContext.Provider>
  );
}
