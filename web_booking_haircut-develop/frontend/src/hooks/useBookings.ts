import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { bookingService } from "../services/booking.service";
import { type BookingStatus } from "../types/booking";

const invalidateAllBookingQueries = (qc: any) => {
  qc.invalidateQueries({ queryKey: ["bookings"] });
  qc.invalidateQueries({ queryKey: ["bookingsPaged"] });
  qc.invalidateQueries({ queryKey: ["bookingDetail"] });
  qc.invalidateQueries({ queryKey: ["bookingMetrics"] });
  qc.invalidateQueries({ queryKey: ["myBookings"] });
  qc.invalidateQueries({ queryKey: ["customerBookings"] });
};

export const useBookings = (params?: any) => {
  return useQuery({
    queryKey: ["bookings", params],
    queryFn: () => bookingService.getBookings(params),
  });
};

export const useBookingsPaged = (params?: any) => {
  return useQuery({
    queryKey: ["bookingsPaged", params],
    queryFn: () => bookingService.getBookingsPaged(params),
  });
};

export const useBookingDetail = (id: number) => {
  return useQuery({
    queryKey: ["bookingDetail", id],
    queryFn: () => bookingService.getBookingDetail(id),
    enabled: !!id && !isNaN(id),
  });
};

export const useBookingMetrics = (date?: string) => {
  return useQuery({
    queryKey: ["bookingMetrics", date],
    queryFn: () => bookingService.getBookingMetrics(date),
  });
};

export const useUpdateBookingStatus = () => {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      status,
      reason,
    }: {
      id: number;
      status: BookingStatus;
      reason?: string;
    }) => bookingService.updateBookingStatus(id, status, reason),
    onSuccess: () => {
      invalidateAllBookingQueries(qc);
    },
  });
};

export const useRescheduleBooking = () => {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: number;
      payload: { bookingDate: string; startTime: string; endTime?: string; barberId?: number };
    }) =>
      bookingService.rescheduleBooking(id, {
        date: payload.bookingDate,
        time: payload.startTime,
        barberId: payload.barberId,
      }),
    onSuccess: () => invalidateAllBookingQueries(qc),
  });
};

export const useUpdateBookingServices = () => {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: ({ id, serviceIds }: { id: number; serviceIds: number[] }) =>
      bookingService.updateBookingServices(id, serviceIds),
    onSuccess: () => invalidateAllBookingQueries(qc),
  });
};

export const useAssignBarber = () => {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: ({ id, barberId }: { id: number; barberId: number }) =>
      bookingService.assignBarber(id, barberId),
    onSuccess: () => invalidateAllBookingQueries(qc),
  });
};

export const useCancelBooking = () => {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: ({ id, reason, refundAmount, canceledBy }: { id: number; reason: string; refundAmount?: number; canceledBy?: string }) =>
      bookingService.cancelBooking(id, reason, refundAmount, canceledBy),
    onSuccess: () => invalidateAllBookingQueries(qc),
  });
};

export const useConfirmBookingProposal = () => {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => bookingService.confirmBookingProposal(id),
    onSuccess: () => invalidateAllBookingQueries(qc),
  });
};

export const useRejectBookingProposal = () => {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: ({ id, reason }: { id: number; reason?: string }) =>
      bookingService.rejectBookingProposal(id, reason || ""),
    onSuccess: () => invalidateAllBookingQueries(qc),
  });
};

export const useConfirmReceptionistPayment = () => {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payload }: { 
      id: number; 
      payload: {
        paymentMethod?: string;
        paidAmount?: number;
        voucherId?: number | null;
        note?: string;
        paymentStatusAction?: string;
        payments?: { method: string; amount: number }[];
      }
    }) =>
      bookingService.confirmReceptionistPayment(id, payload),
    onSuccess: () => invalidateAllBookingQueries(qc),
  });
};
