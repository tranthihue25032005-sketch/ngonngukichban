import axiosClient from "../api/axiosClient";
import type {
  IBooking,
  IBookingWithRelations,
  IAvailableSlot,
  ICreateBookingPayload,
  ICreateBookingResponse,
} from "../types/booking.type";

export const bookingService = {
  getBookings: async (params?: any): Promise<IBookingWithRelations[]> => {
    const res = await axiosClient.get("/bookings", { params: { limit: 100, ...params } });
    return res.data.data;
  },

  // Lấy danh sách booking kèm metadata phân trang (Admin/Receptionist)
  getBookingsPaged: async (params?: any): Promise<{
    data: IBookingWithRelations[];
    meta: {
      totalItems: number;
      currentPage: number;
      totalPages: number;
      itemsPerPage: number;
    };
  }> => {
    const res = await axiosClient.get("/bookings", { params });
    return {
      data: res.data.data || [],
      meta: res.data.meta || { totalItems: 0, currentPage: 1, totalPages: 1, itemsPerPage: 10 },
    };
  },

  // Lấy thống kê trạng thái lịch hẹn theo ngày
  getBookingMetrics: async (date?: string): Promise<{
    date: string;
    metrics: {
      PENDING_CONFIRMATION: number;
      CONFIRMED: number;
      CHECKED_IN: number;
      IN_PROGRESS: number;
      COMPLETED: number;
      CANCELLED: number;
      NO_SHOW: number;
    };
  }> => {
    const res = await axiosClient.get("/bookings/dashboard-metrics", {
      params: date ? { date } : undefined,
    });
    return res.data.data;
  },

  // Lấy danh sách raw - FE cũ đang dùng
  getBookingsRaw: async (params?: any): Promise<IBooking[]> => {
    const res = await axiosClient.get("/bookings", { params });
    return res.data.data;
  },

  // Lấy danh sách booking của khách hàng
  getCustomerBookings: async (paramsOrId?: any, ..._ignore: any[]): Promise<IBookingWithRelations[]> => {
    const params = typeof paramsOrId === "object" ? paramsOrId : undefined;
    const res = await axiosClient.get("/bookings/my-bookings", { params });
    return res.data.data;
  },

  getCustomerBookingsPaged: async (params?: any): Promise<{
    data: IBookingWithRelations[];
    pagination: {
      total: number;
      page: number;
      limit: number;
      totalPages: number;
    };
  }> => {
    const res = await axiosClient.get("/bookings/my-bookings", { params });
    return {
      data: res.data.data || [],
      pagination: res.data.pagination || { total: 0, page: 1, limit: 10, totalPages: 1 },
    };
  },

  // Lấy chi tiết booking của khách hàng
  getMyBookingDetail: async (id: number): Promise<IBookingWithRelations> => {
    const res = await axiosClient.get(`/bookings/my-bookings/${id}`);
    return res.data.data;
  },

  // Lấy chi tiết booking cho admin/lễ tân
  getBookingDetail: async (id: number): Promise<IBookingWithRelations> => {
    const res = await axiosClient.get(`/bookings/${id}`);
    return res.data.data;
  },

  // Lấy danh sách việc làm của thợ cắt tóc
  getMyJobs: async (params?: any): Promise<IBookingWithRelations[]> => {
    const res = await axiosClient.get("/bookings/my-jobs", { params });
    return res.data.data;
  },

  // Lấy khung giờ trống
  getAvailableSlots: async (
    barberId: number | null,
    date: string,
    duration: number,
    serviceIds?: number[],
    excludeBookingId?: number,
  ): Promise<IAvailableSlot[]> => {
    const params: any = { date, duration };
    if (barberId) params.barberId = barberId;
    if (excludeBookingId) params.excludeBookingId = excludeBookingId;
    if (serviceIds && serviceIds.length > 0) params.serviceIds = serviceIds;

    const res = await axiosClient.get("/bookings/available-slots", { params });
    return res.data.data.availableSlots;
  },

  // Lấy thợ rảnh trong khung giờ
  getAvailableBarbers: async (
    date: string,
    time: string,
    duration: number
  ): Promise<{ barbers: any[]; suggestions?: any[] }> => {
    const res = await axiosClient.get("/bookings/available-barbers", {
      params: { date, startTime: time, duration },
    });
    return {
      barbers: res.data.data || [],
      suggestions: res.data.suggestions || [],
    };
  },

  // Đặt lịch mới
  createBooking: async (payload: ICreateBookingPayload): Promise<ICreateBookingResponse> => {
    const res = await axiosClient.post("/bookings", payload);
    return res.data.data;
  },

  // Thanh toán cọc bằng Ví
  payDepositWithWallet: async (id: number, otp: string): Promise<IBooking> => {
    const res = await axiosClient.put(`/bookings/${id}/pay-deposit-wallet`, { otp });
    return res.data.data;
  },

  // Cập nhật trạng thái chung (hỗ trợ code cũ truyền string)
  updateBookingStatus: async (
    id: number,
    status: string,
    reason?: string
  ): Promise<IBooking> => {
    let res;
    if (status === "CONFIRMED") {
      res = await axiosClient.put(`/bookings/${id}/confirm`);
    } else if (status === "CANCELLED") {
      res = await axiosClient.put(`/bookings/${id}/cancel`, { reason });
    } else if (status === "CHECKED_IN") {
      res = await axiosClient.put(`/bookings/${id}/check-in`);
    } else if (status === "SERVING" || status === "IN_PROGRESS") {
      res = await axiosClient.put(`/bookings/${id}/start-service`);
    } else if (status === "NO_SHOW") {
      res = await axiosClient.put(`/bookings/${id}/no-show`);
    } else if (status === "COMPLETED") {
      res = await axiosClient.put(`/bookings/${id}/complete`);
    } else {
      throw new Error(`Trạng thái không được hỗ trợ để cập nhật trực tiếp: ${status}`);
    }
    return res.data.data;
  },

  // Xác nhận thanh toán (Lễ tân)
  confirmReceptionistPayment: async (
    id: number,
    payload: {
      paymentMethod?: string;
      paidAmount?: number;
      voucherId?: number | null;
      note?: string;
      paymentStatusAction?: string;
      payments?: { method: string; amount: number }[];
    }
  ): Promise<any> => {
    const res = await axiosClient.put(`/bookings/${id}/checkout`, payload);
    return res.data;
  },

  // Đổi thợ cắt tóc
  assignBarber: async (id: number, barberId: number) => {
    const res = await axiosClient.put(`/bookings/${id}/reassign`, { barberId });
    return res.data.data;
  },

  // Kiểm tra tính khả dụng của thợ khi đổi Barber
  checkReassignBarber: async (id: number, barberId?: number) => {
    const res = await axiosClient.get(`/bookings/${id}/check-reassign`, {
      params: barberId ? { barberId } : {},
    });
    return res.data.data;
  },

  // Đổi ngày/giờ (và có thể đổi thợ)
  rescheduleBooking: async (
    id: number,
    payload: { date: string; time: string; barberId?: number }
  ) => {
    const res = await axiosClient.put(`/bookings/${id}/reschedule`, {
      newDate: payload.date,
      newStartTime: payload.time,
      barberId: payload.barberId,
    });
    return res.data.data;
  },

  // API cập nhật đồng bộ danh sách dịch vụ của lịch hẹn
  updateBookingServices: async (id: number, serviceIds: number[]) => {
    const res = await axiosClient.put(`/bookings/${id}/update-services`, { serviceIds });
    return res.data.data;
  },

  // Cập nhật info
  updateBookingInfo: async (id: number, payload: any) => {
    const res = await axiosClient.put(`/bookings/${id}/info`, payload);
    return res.data.data;
  },

  // Hủy đặt lịch (dùng cho Modal)
  cancelBooking: async (id: number, reason: string, ..._ignore: any[]) => {
    const res = await axiosClient.put(`/bookings/${id}/cancel`, { reason });
    return res.data.data;
  },

  // Lấy Payment URL (VNPay)
  createPaymentUrl: async (payload: { amount: number, bookingCode: string, returnUrl: string, language?: string }) => {
    const res = await axiosClient.post("/payment/create_payment_url", payload);
    return res.data.data;
  },

  // Lấy Payment URL (ZaloPay)
  createZaloPayUrl: async (payload: { amount: number, bookingCode: string }) => {
    const res = await axiosClient.post("/payment/create_zalopay_url", payload);
    return res.data.data;
  },

  // API Proposal mới
  confirmBookingProposal: async (id: number) => {
    const res = await axiosClient.put(`/bookings/${id}/confirm-proposal`);
    return res.data.data;
  },
  rejectBookingProposal: async (id: number, reason?: string) => {
    const res = await axiosClient.put(`/bookings/${id}/reject-proposal`, { reason });
    return res.data.data;
  },
  updateBookingPaymentStatus: async (..._args: any[]) => {
    return Promise.resolve(true);
  },
  createPaymentRecord: async (..._args: any[]) => {
    return Promise.resolve(true);
  },
  getCheckoutPreview: async (id: number, voucherId?: number | null) => {
    const res = await axiosClient.get(`/bookings/${id}/checkout-preview`, {
      params: { voucherId }
    });
    return res.data.data;
  },
};
