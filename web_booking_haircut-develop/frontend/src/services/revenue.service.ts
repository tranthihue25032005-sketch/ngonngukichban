import axiosClient from "../api/axiosClient";
import { IBarberIncome, DashboardMetrics, RevenueStatistic, GetRevenuesParams } from "../types/revenue";

export const revenueService = {
  getDashboardMetrics: async (filters?: { startDate?: string; endDate?: string }): Promise<DashboardMetrics> => {
    const res = await axiosClient.get("/revenues/dashboard", { params: filters });
    return res.data.data;
  },

  getStatistics: async (filters?: { startDate?: string; endDate?: string; groupBy?: 'day' | 'week' | 'month' | 'year' }): Promise<RevenueStatistic[]> => {
    const res = await axiosClient.get("/revenues/statistics", { params: filters });
    return res.data.data;
  },

  getRevenues: async (params?: GetRevenuesParams) => {
    const res = await axiosClient.get("/revenues", { params });
    return res.data.data;
  },

  exportRevenue: async (filters?: GetRevenuesParams) => {
    const res = await axiosClient.get("/revenues/export", {
      params: filters,
      responseType: 'blob', // Cho xuất file
    });
    return res.data;
  },

  getBarberIncomes: async (filters?: { startDate?: string; endDate?: string; barberId?: number }): Promise<IBarberIncome[]> => {
    const res = await axiosClient.get("/revenues/barber-incomes", { params: filters });
    return res.data.data;
  },

  getBarberIncomeDetails: async (barberId: number, params?: { startDate?: string; endDate?: string; page?: number; limit?: number }) => {
    const res = await axiosClient.get(`/revenues/barber-incomes/${barberId}`, { params });
    return res.data.data;
  }
};