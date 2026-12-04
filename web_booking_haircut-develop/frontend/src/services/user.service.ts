import axiosClient from "../api/axiosClient";
import type { IUser } from "../types/user";

export const userService = {
  getUsers: async (params?: any): Promise<{
    data: IUser[];
    meta: {
      totalItems: number;
      currentPage: number;
      totalPages: number;
      itemsPerPage: number;
    };
  }> => {
    const res = await axiosClient.get("/users", { params });
    const payload = res.data.data || res.data;
    
    // Nếu API trả về dạng { customers, totalItems, ... } (API phân trang)
    if (payload.customers) {
      return {
        data: payload.customers,
        meta: {
          totalItems: payload.totalItems || 0,
          currentPage: payload.currentPage || 1,
          totalPages: payload.totalPages || 1,
          itemsPerPage: params?.limit || 10,
        }
      };
    }
    
    // Nếu API trả về mảng trực tiếp (fallback)
    return {
      data: Array.isArray(payload) ? payload : [],
      meta: { totalItems: 0, currentPage: 1, totalPages: 1, itemsPerPage: 10 }
    };
  },

  createUser: async (payload: Omit<IUser, "id">): Promise<IUser> => {
    const res = await axiosClient.post<IUser>("/users", payload);
    return res.data;
  },

  updateUser: async (id: number, payload: Partial<IUser>): Promise<IUser> => {
    const res = await axiosClient.put<IUser>(`/users/${id}`, payload);
    return res.data;
  },

  updateUserStatus: async (
    id: number,
    status: IUser["status"]
  ): Promise<IUser> => {
    const res = await axiosClient.patch<IUser>(`/users/${id}/status`, { status });
    return res.data;
  },

  resetCustomerPassword: async (id: number): Promise<void> => {
    await axiosClient.post(`/users/${id}/reset-password`);
  },

  deleteUser: async (id: number): Promise<void> => {
    await axiosClient.delete(`/users/${id}`);
  },
};