import { useQuery, useMutation, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import { useAuth } from "../contexts/AuthContext";
import { bookingService } from "../services/booking.service";
import type {
  IBookingWithRelations,
  ICreateBookingPayload,
  ICreateBookingResponse,
  IAvailableSlot,
} from "../types/booking.type";

// Lấy danh sách bookings
export const useBookings = () => {
  return useQuery({
    queryKey: ["bookings"],
    queryFn: () => bookingService.getBookings(),
  });
};

// Cập nhật trạng thái booking
export const useUpdateBookingStatus = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: number; status: string }) =>
      bookingService.updateBookingStatus(id, status),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["bookings"] });
      qc.invalidateQueries({ queryKey: ["bookingDetail"] });
      qc.invalidateQueries({ queryKey: ["myBookings"] });
    },
  });
};

// Lấy lịch sử booking của user đang đăng nhập
export function useMyBookings() {
  const { user, isInitialized } = useAuth();
  return useQuery<IBookingWithRelations[]>({
    queryKey: ["myBookings", user?.id],
    queryFn: async () => {
      if (!user) return [];
      return bookingService.getCustomerBookings(user.id, user.phone, user.email);
    },
    enabled: isInitialized && !!user,
  });
}

// Mutation tạo booking mới
export function useCreateBooking() {
  const queryClient = useQueryClient();

  return useMutation<ICreateBookingResponse, Error, ICreateBookingPayload>({
    mutationFn: (payload) => bookingService.createBooking(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["availableSlots"] });
      queryClient.invalidateQueries({ queryKey: ["myBookings"] });
      queryClient.invalidateQueries({ queryKey: ["bookings"] });
    },
  });
}

// Lấy danh sách slot trống
interface UseAvailableSlotsParams {
  barberId: number | null | undefined;
  date: string;
  duration: number;
  serviceIds?: number[];
  excludeBookingId?: number;
}

export function useAvailableSlots({
  barberId,
  date,
  duration,
  serviceIds,
  excludeBookingId,
}: UseAvailableSlotsParams) {
  return useQuery<IAvailableSlot[]>({
    queryKey: ["availableSlots", barberId, date, duration, serviceIds, excludeBookingId],
    queryFn: () =>
      bookingService.getAvailableSlots(barberId ?? null, date, duration, serviceIds, excludeBookingId),
    enabled: Boolean(date) && duration >= 0,
    staleTime: 0,
    placeholderData: keepPreviousData,
  });
}

interface UseAvailableBarbersParams {
  date: string;
  time: string;
  duration: number;
}

export function useAvailableBarbers({ date, time, duration }: UseAvailableBarbersParams) {
  return useQuery<{ barbers: any[]; suggestions?: any[] }>({
    queryKey: ["availableBarbers", date, time, duration],
    queryFn: () => bookingService.getAvailableBarbers(date, time, duration),
    enabled: Boolean(date) && Boolean(time) && duration > 0,
    staleTime: 0,
  });
}
