import { useQuery, useMutation, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import { voucherService, GetVouchersParams } from "../services/voucher.service";
import { IVoucher } from "../types/voucher";
import { message } from "antd";
import { tl } from "../contexts/LanguageContext";

export const useVouchers = (params: GetVouchersParams) => {
  return useQuery({
    queryKey: ["vouchers", params],
    queryFn: () => voucherService.getVouchers(params),
    placeholderData: keepPreviousData,
  });
};

export const useVoucherDetail = (id: number, options?: { enabled?: boolean }) => {
  return useQuery({
    queryKey: ["voucher", id],
    queryFn: () => voucherService.getVoucherById(id),
    enabled: !!id && (options?.enabled ?? true),
  });
};

export const useCreateVoucher = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: Partial<IVoucher>) => voucherService.createVoucher(data),
    onSuccess: () => {
      message.success(tl("Tạo voucher thành công!", "Voucher created successfully!"));
      queryClient.invalidateQueries({ queryKey: ["vouchers"] });
    },
    onError: (error: any) => {
      const msg = error?.response?.data?.message || tl("Có lỗi xảy ra khi tạo voucher", "An error occurred while creating the voucher");
      message.error(msg);
    },
  });
};

export const useUpdateVoucher = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<IVoucher> }) =>
      voucherService.updateVoucher(id, data),
    onSuccess: (_, variables) => {
      message.success(tl("Cập nhật voucher thành công!", "Voucher updated successfully!"));
      queryClient.invalidateQueries({ queryKey: ["vouchers"] });
      queryClient.invalidateQueries({ queryKey: ["voucher", variables.id] });
    },
    onError: (error: any) => {
      const msg = error?.response?.data?.message || tl("Có lỗi xảy ra khi cập nhật voucher", "An error occurred while updating the voucher");
      message.error(msg);
    },
  });
};

export const useUpdateVoucherStatus = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, status }: { id: number; status: "ACTIVE" | "INACTIVE" | "EXPIRED" }) =>
      voucherService.updateVoucherStatus(id, status),
    onSuccess: (_, variables) => {
      message.success(tl("Cập nhật trạng thái voucher thành công!", "Voucher status updated successfully!"));
      queryClient.invalidateQueries({ queryKey: ["vouchers"] });
      queryClient.invalidateQueries({ queryKey: ["voucher", variables.id] });
    },
    onError: (error: any) => {
      const msg = error?.response?.data?.message || tl("Có lỗi xảy ra khi cập nhật trạng thái voucher", "An error occurred while updating the voucher status");
      message.error(msg);
    },
  });
};
