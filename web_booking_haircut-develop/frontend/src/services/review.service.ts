import axiosClient from "../api/axiosClient";
import type { IReview } from "../types/review";

export interface GetReviewsParams {
  page?: number;
  limit?: number;
  status?: string;
  bookingId?: number;
  rating?: number;
  barberId?: number;
  startDate?: string;
  endDate?: string;
}

export interface ReviewSummary {
  total: number;
  pending: number;
  approved: number;
  rejected: number;
  average: number;
  ratedCount: number;
  withComment: number;
  distribution: Record<string, number>;
}

export const reviewService = {
  // Thống kê tổng quan đánh giá (điểm trung bình, phân bố sao, số lượng theo trạng thái)
  getSummary: async (): Promise<ReviewSummary> => {
    try {
      const res = await axiosClient.get("/reviews/summary");
      return res.data;
    } catch (error) {
      console.error("Failed to fetch review summary:", error);
      return { total: 0, pending: 0, approved: 0, rejected: 0, average: 0, ratedCount: 0, withComment: 0, distribution: { "1": 0, "2": 0, "3": 0, "4": 0, "5": 0 } };
    }
  },

  getReviewsByBookingId: async (bookingId: number): Promise<IReview[]> => {
    try {
      const res = await axiosClient.get(`/reviews?bookingId=${bookingId}`);
      return res.data?.reviews || [];
    } catch (error) {
      console.error("Failed to fetch reviews:", error);
      return [];
    }
  },

  createReview: async (reviewData: Partial<IReview> | any, serviceIds?: number[]): Promise<IReview> => {
    const { service_rating, booking_id, customer_id, barber_id, barber_rating, serviceReviews: explicitServiceReviews, ...rest } = reviewData as any;
    
    let serviceReviews = explicitServiceReviews;
    if (!serviceReviews && serviceIds && serviceIds.length > 0 && service_rating) {
        serviceReviews = serviceIds.map(id => ({ bookingServiceId: id, rating: service_rating }));
    }

    const payload = {
      bookingId: booking_id || rest.bookingId,
      customerId: customer_id || rest.customerId,
      barberId: barber_id || rest.barberId,
      barberRating: barber_rating || rest.barberRating,
      comment: rest.comment,
      imageUrl: rest.imageUrl,
      serviceReviews
    };
    
    const res = await axiosClient.post("/reviews", payload);
    return res.data?.review;
  },

  // Lấy danh sách đánh giá theo barberId (hoặc tất cả nếu không truyền barberId)
  getReviewsByBarberId: async (barberId?: number, limit: number = 100): Promise<IReview[]> => {
    try {
      const url = barberId ? `/reviews?barberId=${barberId}&limit=${limit}&status=APPROVED` : `/reviews?limit=${limit}&status=APPROVED`;
      const res = await axiosClient.get(url);
      return res.data?.reviews || [];
    } catch (error) {
      console.error("Failed to fetch reviews by barber:", error);
      return [];
    }
  },

  // Lấy toàn bộ đánh giá (dành cho Admin)
  getAllReviews: async (params?: GetReviewsParams): Promise<{ reviews: IReview[]; totalItems: number; currentPage: number; totalPages: number }> => {
    try {
      const res = await axiosClient.get("/reviews", { params });
      return res.data;
    } catch (error) {
      console.error("Failed to fetch all reviews:", error);
      return { reviews: [], totalItems: 0, currentPage: 1, totalPages: 1 };
    }
  },

  // Cập nhật trạng thái đánh giá (Dành cho Admin - Moderate)
  updateReviewStatus: async (
    id: number,
    status: IReview["status"]
  ): Promise<IReview> => {
    const res = await axiosClient.put(`/reviews/${id}/moderate`, { status });
    return res.data?.review;
  },
};
