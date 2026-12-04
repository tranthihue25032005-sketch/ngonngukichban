import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { App } from "antd";
import { userService } from "../services/user.service";
import { tl } from "../contexts/LanguageContext";
import type { IUser } from "../types/user";

export const useUsers = (params?: any) => {
  return useQuery({
    queryKey: ["users", params],
    queryFn: () => userService.getUsers(params),
  });
};

export const useCreateUser = (onSuccessCallback?: () => void) => {
  const qc = useQueryClient();
  const { message } = App.useApp();
  
  return useMutation({
    mutationFn: (payload: Omit<IUser, "id">) => userService.createUser(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["users"] });
      message.success(tl("Thêm người dùng thành công!", "User added successfully!"));
      onSuccessCallback?.();
    },
    onError: (error: any) => {
      message.error(error?.response?.data?.message || error?.message || tl("Có lỗi xảy ra, vui lòng thử lại!", "Something went wrong. Please try again!"));
    },
  });
};

export const useUpdateUser = (onSuccessCallback?: () => void) => {
  const qc = useQueryClient();
  const { message } = App.useApp();
  
  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: Partial<IUser> }) =>
      userService.updateUser(id, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["users"] });
      message.success(tl("Cập nhật người dùng thành công!", "User updated successfully!"));
      onSuccessCallback?.();
    },
    onError: (error: any) => {
      message.error(error?.response?.data?.message || error?.message || tl("Có lỗi xảy ra, vui lòng thử lại!", "Something went wrong. Please try again!"));
    },
  });
};

export const useUpdateUserStatus = () => {
  const qc = useQueryClient();
  const { message } = App.useApp();
  
  return useMutation({
    mutationFn: ({ id, status }: { id: number; status: IUser["status"] }) =>
      userService.updateUserStatus(id, status),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["users"] });
      message.success(tl("Cập nhật trạng thái thành công!", "Status updated successfully!"));
    },
    onError: (error: any) => {
      message.error(error?.response?.data?.message || error?.message || tl("Có lỗi xảy ra, vui lòng thử lại!", "Something went wrong. Please try again!"));
    },
  });
};

export const useDeleteUser = () => {
  const qc = useQueryClient();
  const { message } = App.useApp();
  
  return useMutation({
    mutationFn: (id: number) => userService.deleteUser(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["users"] });
      message.success(tl("Đã xóa người dùng thành công!", "User deleted successfully!"));
    },
    onError: (error: any) => {
      message.error(error?.response?.data?.message || error?.message || tl("Có lỗi xảy ra khi xóa, vui lòng thử lại!", "Something went wrong while deleting. Please try again!"));
    },
  });
};

export const useResetCustomerPassword = () => {
  const { message } = App.useApp();
  
  return useMutation({
    mutationFn: (id: number) => userService.resetCustomerPassword(id),
    onSuccess: (data: any) => {
      message.success(data?.message || tl("Cấp lại mật khẩu thành công! Mật khẩu mới đã được gửi qua email.", "Password reset successfully! The new password has been sent by email."));
    },
    onError: (error: any) => {
      message.error(error?.response?.data?.message || error?.message || tl("Có lỗi xảy ra, vui lòng thử lại!", "Something went wrong. Please try again!"));
    },
  });
};