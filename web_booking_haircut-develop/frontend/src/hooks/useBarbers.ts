import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { App } from "antd";
import { barberService } from "../services/barber.service";
import type { IUpdateBarberProfilePayload } from "../services/barber.service";
import { tl } from "../contexts/LanguageContext";

export const useBarbers = (date?: string) => {
  return useQuery({
    queryKey: ["barbers", date],
    queryFn: barberService.getBarbers,
    staleTime: 1000 * 60 * 15, // Cache 15 phút
  });
};

export const useUpdateBarberProfile = () => {
  const queryClient = useQueryClient();
  const { message } = App.useApp();

  return useMutation({
    mutationFn: ({
      barberId,
      userId,
      payload,
    }: {
      barberId: number;
      userId: number;
      payload: IUpdateBarberProfilePayload;
    }) => barberService.updateBarberProfile(barberId, userId, payload),

    onSuccess: () => {
      // 1. Làm mới lại cache danh sách
      queryClient.invalidateQueries({ queryKey: ["barbers"] });
      queryClient.invalidateQueries({ queryKey: ["users"] });
      // 2. Hiển thị thông báo thành công
      message.success(tl("Cập nhật thông tin hồ sơ thợ cắt tóc thành công!", "Barber profile updated successfully!"));
    },

    onError: (error: any) => {
      message.error(error?.message || tl("Có lỗi xảy ra khi cập nhật hồ sơ, vui lòng thử lại!", "An error occurred while updating the profile. Please try again!"));
    },
  });
};

export const useBarberSchedules = () => {
  return useQuery({
    queryKey: ["barber-schedules"],
    queryFn: () => barberService.getSchedules({ limit: 1000 }),
  });
};

export const useMySchedules = (params?: { dateFrom?: string; dateTo?: string; limit?: number }) => {
  return useQuery({
    queryKey: ["my-schedules", params],
    queryFn: () => barberService.getMySchedules({ ...params, limit: params?.limit || 1000 }),
  });
};
