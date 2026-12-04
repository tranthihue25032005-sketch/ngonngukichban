import { useQuery } from "@tanstack/react-query";
import { revenueService } from "../services/revenue.service";
import { GetRevenuesParams } from "../types/revenue";

export const useDashboardMetrics = (filters?: { startDate?: string; endDate?: string }) => {
  return useQuery({
    queryKey: ["dashboardMetrics", filters],
    queryFn: () => revenueService.getDashboardMetrics(filters),
  });
};

export const useRevenueStatistics = (filters?: { startDate?: string; endDate?: string; groupBy?: 'day' | 'week' | 'month' | 'year' }) => {
  return useQuery({
    queryKey: ["revenueStatistics", filters],
    queryFn: () => revenueService.getStatistics(filters),
  });
};

export const useRevenues = (params?: GetRevenuesParams) => {
  return useQuery({
    queryKey: ["revenues", params],
    queryFn: () => revenueService.getRevenues(params),
  });
};

export const useBarberIncomes = (filters?: { startDate?: string; endDate?: string; barberId?: number }) => {
  return useQuery({
    queryKey: ["barberIncomes", filters],
    queryFn: () => revenueService.getBarberIncomes(filters),
  });
};

export const useBarberIncomeDetails = (barberId: number, params?: { startDate?: string; endDate?: string; page?: number; limit?: number }) => {
  return useQuery({
    queryKey: ["barberIncomeDetails", barberId, params],
    queryFn: () => revenueService.getBarberIncomeDetails(barberId, params),
    enabled: !!barberId,
  });
};