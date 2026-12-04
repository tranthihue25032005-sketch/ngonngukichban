import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { reviewService } from "../services/review.service";
import type { IReview } from "../types/review";

import { GetReviewsParams } from "../services/review.service";

// Hook lấy danh sách đánh giá của một barber
export const useBarberReviews = (barberId?: number) => {
  return useQuery({
    queryKey: ["reviews", "barber", barberId],
    queryFn: () => reviewService.getReviewsByBarberId(barberId),
    enabled: true,
  });
};

// Hook lấy tất cả đánh giá cho Admin
export const useAdminReviews = (params?: GetReviewsParams) => {
  return useQuery({
    queryKey: ["reviews", "admin", params],
    queryFn: () => reviewService.getAllReviews(params),
  });
};

// Hook cập nhật trạng thái đánh giá (PENDING, APPROVED, REJECTED)
export const useUpdateReviewStatus = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      status,
    }: {
      id: number;
      status: IReview["status"];
    }) => reviewService.updateReviewStatus(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["reviews"] });
    },
  });
};

// Thống kê tổng quan đánh giá (admin + khu đánh giá phía khách)
export const useReviewSummary = () => {
  return useQuery({
    queryKey: ["reviews", "summary"],
    queryFn: () => reviewService.getSummary(),
  });
};
