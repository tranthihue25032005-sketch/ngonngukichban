export interface IRevenue {
  id: number;
  month: string;
  total: number;
  deposit: number;
  cash: number;
  online: number;
  bookingsCount: number;
}

export interface GetRevenuesParams {
  page?: number;
  limit?: number;
  search?: string;
  paymentMethod?: string;
  startDate?: string;
  endDate?: string;
}

export interface IBarberIncome {
  barberId: number;
  barberName: string;
  completedServicesCount: number;
  totalRevenue: number;
  totalCommission: number;
}

export interface IBarberIncomeDetail {
  id: number;
  bookingCode: string;
  serviceName: string | string[];
  completedAt: string;
  servicePrice: number | number[];
  commissionRate: number | number[];
  commissionAmount: number | number[];
}

export interface DashboardMetrics {
  bookingStats: {
    total: number;
    completed: number;
    cancelled: number;
    pendingConfirmation: number;
    confirmed: number;
    checkedIn: number;
    inProgress: number;
    noShow: number;
  };
  revenue: {
    total: number;
    trend: { date: string; revenue: number }[];
  };
  customerStats: {
    total: number;
    new: number;
    returning: number;
  };
  topServices: { name: string; count: number }[];
  barberStats: {
    id: number;
    name: string;
    avatar?: string | null;
    totalBookings: number;
    completedBookings: number;
    averageRating: number;
    totalReviews: number;
  }[];
  bookingTrend: { date: string; count: number }[];
  revenueByService: { name: string; revenue: number }[];
  peakHours: { hour: number; count: number }[];
  todayRevenue: number;
  monthRevenue: number;
  totalRefund: number;
  totalCommission: number;
  revenueByPaymentMethod: { method: string; revenue: number }[];
  voucherStats: {
    totalDiscount: number;
    usageCount: number;
  };
}

export interface RevenueStatistic {
  date: string;
  totalInvoices: number;
  totalRevenue: number;
}