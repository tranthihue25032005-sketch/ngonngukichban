import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { message } from "antd";
import { hairstyleService } from "../services/hairstyle.service";
import type { IHairstylePayload } from "../types/hairstyle";
import { tl } from "../contexts/LanguageContext";

// Hook lấy toàn bộ danh sách kiểu tóc
export const useHairstyles = () => {
  return useQuery({
    queryKey: ["hairstyles"],
    queryFn: hairstyleService.getHairstyles,
  });
};

// Hook thêm mới kiểu tóc vào gallery
export const useCreateHairstyle = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: IHairstylePayload) =>
      hairstyleService.createHairstyle(payload),
    onSuccess: () => {
      message.success(tl("Thêm mới kiểu tóc thành công!", "Hairstyle added successfully!"));
      queryClient.invalidateQueries({ queryKey: ["hairstyles"] });
    },
    onError: () => {
      message.error(tl("Có lỗi xảy ra khi thêm mới kiểu tóc.", "An error occurred while adding the hairstyle."));
    },
  });
};

// Hook cập nhật kiểu tóc
export const useUpdateHairstyle = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: number;
      payload: Partial<IHairstylePayload>;
    }) => hairstyleService.updateHairstyle(id, payload),
    onSuccess: () => {
      message.success(tl("Cập nhật kiểu tóc thành công!", "Hairstyle updated successfully!"));
      queryClient.invalidateQueries({ queryKey: ["hairstyles"] });
    },
    onError: () => {
      message.error(tl("Có lỗi xảy ra khi cập nhật kiểu tóc.", "An error occurred while updating the hairstyle."));
    },
  });
};

// Hook xóa kiểu tóc khỏi gallery
export const useDeleteHairstyle = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => hairstyleService.deleteHairstyle(id),
    onSuccess: () => {
      message.success(tl("Xóa kiểu tóc thành công!", "Hairstyle deleted successfully!"));
      queryClient.invalidateQueries({ queryKey: ["hairstyles"] });
    },
    onError: () => {
      message.error(tl("Có lỗi xảy ra khi xóa kiểu tóc.", "An error occurred while deleting the hairstyle."));
    },
  });
};
