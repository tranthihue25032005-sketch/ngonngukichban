import axiosClient from "../api/axiosClient";

export const walletService = {
  // Admin Wallet APIs
  getAllWallets: async (params: { page: number; limit: number; search?: string }) => {
    const response = await axiosClient.get("/wallet/admin/all", { params });
    return response.data;
  },
  
  getAllTransactions: async (params: { page: number; limit: number; walletId?: number; type?: string }) => {
    const response = await axiosClient.get("/wallet/admin/transactions", { params });
    return response.data;
  },

  getWithdrawals: async (params: { page: number; limit: number; status?: string; search?: string }) => {
    const response = await axiosClient.get("/wallet/withdrawals", { params });
    return response.data;
  },

  approveWithdrawal: async (id: number) => {
    const response = await axiosClient.put(`/wallet/withdrawals/${id}/approve`);
    return response.data;
  },

  rejectWithdrawal: async (id: number, reason: string) => {
    const response = await axiosClient.put(`/wallet/withdrawals/${id}/reject`, { adminNote: reason });
    return response.data;
  },

  sendPaymentOtp: async () => {
    const response = await axiosClient.post("/wallet/send-otp");
    return response.data;
  },

  getCustomerWalletForAdmin: async (customerId: number) => {
    const response = await axiosClient.get(`/wallet/admin/customer/${customerId}`);
    return response.data;
  },

  sendAdminPaymentOtp: async (customerId: number) => {
    const response = await axiosClient.post("/wallet/admin/send-otp", { customerId });
    return response.data;
  }
};
