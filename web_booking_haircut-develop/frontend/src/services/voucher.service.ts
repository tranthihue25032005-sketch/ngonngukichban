import axiosClient from "../api/axiosClient";
import type { IVoucher } from "../types/voucher";

export interface GetVouchersParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
  discountType?: string;
  sortBy?: string;
  sortOrder?: string;
}

export const voucherService = {
  // Lấy danh sách voucher khả dụng (dành cho khách hàng)
  getAvailableVouchers: async (): Promise<IVoucher[]> => {
    const res = await axiosClient.get("/vouchers/available");
    return res.data.data;
  },
  
  // Cho Admin/Receptionist
  getVouchers: async (params?: GetVouchersParams): Promise<{ vouchers: IVoucher[]; totalItems: number; currentPage: number; totalPages: number }> => {
    const res = await axiosClient.get("/vouchers", { params });
    return res.data.data;
  },

  getVoucherById: async (id: number): Promise<IVoucher> => {
    const res = await axiosClient.get(`/vouchers/${id}`);
    return res.data.data;
  },

  createVoucher: async (data: Partial<IVoucher>): Promise<IVoucher> => {
    const res = await axiosClient.post("/vouchers", data);
    return res.data.data;
  },

  updateVoucher: async (id: number, data: Partial<IVoucher>): Promise<IVoucher> => {
    const res = await axiosClient.put(`/vouchers/${id}`, data);
    return res.data.data;
  },

  updateVoucherStatus: async (id: number, status: "ACTIVE" | "INACTIVE" | "EXPIRED"): Promise<IVoucher> => {
    const res = await axiosClient.patch(`/vouchers/${id}/status`, { status });
    return res.data.data;
  },
};
