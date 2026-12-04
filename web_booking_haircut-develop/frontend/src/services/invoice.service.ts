import axiosClient from "../api/axiosClient";

export interface GetInvoicesParams {
  page?: number;
  limit?: number;
  search?: string;
  paymentStatus?: string;
  startDate?: string;
  endDate?: string;
}

export const invoiceService = {
  getInvoices: async (params?: GetInvoicesParams) => {
    const res = await axiosClient.get("/invoices", { params });
    return res.data; // { success, data: { invoices, totalItems, currentPage, totalPages } }
  },

  getInvoiceById: async (id: number) => {
    const res = await axiosClient.get(`/invoices/${id}`);
    return res.data;
  },
};
