import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { App } from "antd";
import {
  bulkCloneServices,
  bulkDeleteServices,
  bulkImportServices,
  cloneService,
  createService,
  deleteService,
  getServices,
  reindexServicesSearch,
  searchServices,
  updateService,
  type IServiceImportItem,
  type IServiceSearchResponse,
} from "../services/service.service";
import type { IService } from "../types/service";
import { tl } from "../contexts/LanguageContext";

export const useServices = (params?: any) => {
  return useQuery<IService[]>({
    queryKey: ["services", params],
    queryFn: () => getServices(params),
    staleTime: 1000 * 60 * 5,
  });
};

export const useCreateService = (onSuccess?: () => void) => {
  const queryClient = useQueryClient();
  const { message } = App.useApp();

  return useMutation({
    mutationFn: createService,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["services"] });
      queryClient.invalidateQueries({ queryKey: ["servicesSearch"] });
      message.success(tl("Thêm dịch vụ thành công!", "Service added successfully!"));
      onSuccess?.();
    },
    onError: (error: any) => {
      message.error(error.response?.data?.message || error?.message || tl("Có lỗi xảy ra, vui lòng thử lại!", "Something went wrong. Please try again!"));
    },
  });
};

export const useUpdateService = (onSuccess?: () => void) => {
  const queryClient = useQueryClient();
  const { message } = App.useApp();

  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: Partial<IService> }) =>
      updateService(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["services"] });
      queryClient.invalidateQueries({ queryKey: ["servicesSearch"] });
      message.success(tl("Cập nhật dịch vụ thành công!", "Service updated successfully!"));
      onSuccess?.();
    },
    onError: (error: any) => {
      message.error(error.response?.data?.message || error?.message || tl("Có lỗi xảy ra, vui lòng thử lại!", "Something went wrong. Please try again!"));
    },
  });
};

export const useDeleteService = (onSuccess?: () => void) => {
  const queryClient = useQueryClient();
  const { message } = App.useApp();

  return useMutation({
    mutationFn: (id: number) => deleteService(id),
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ["services"] });
      queryClient.invalidateQueries({ queryKey: ["servicesSearch"] });
      message.success(data?.message || tl("Xóa dịch vụ thành công!", "Service deleted successfully!"));
      onSuccess?.();
    },
    onError: (error: any) => {
      message.error(error.response?.data?.message || error?.message || tl("Có lỗi xảy ra, vui lòng thử lại!", "Something went wrong. Please try again!"));
    },
  });
};

export const useBulkDeleteServices = (onSuccess?: () => void) => {
  const queryClient = useQueryClient();
  const { message } = App.useApp();

  return useMutation({
    mutationFn: (ids: number[]) => bulkDeleteServices(ids),
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ["services"] });
      queryClient.invalidateQueries({ queryKey: ["servicesSearch"] });
      message.success(data?.message || tl("Đã xóa các bản ghi được chọn!", "Selected records deleted!"));
      onSuccess?.();
    },
    onError: (error: any) => {
      message.error(error.response?.data?.message || error?.message || tl("Lỗi khi xóa nhiều bản ghi!", "Error deleting multiple records!"));
    },
  });
};

export const useCloneService = () => {
  const queryClient = useQueryClient();
  const { message } = App.useApp();

  return useMutation({
    mutationFn: (id: number) => cloneService(id),
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ["services"] });
      queryClient.invalidateQueries({ queryKey: ["servicesSearch"] });
      message.success(data?.message || tl("Sao chép bản ghi thành công!", "Record duplicated successfully!"));
    },
    onError: (error: any) => {
      message.error(error.response?.data?.message || error?.message || tl("Lỗi khi sao chép bản ghi!", "Error duplicating record!"));
    },
  });
};

export const useBulkCloneServices = (onSuccess?: () => void) => {
  const queryClient = useQueryClient();
  const { message } = App.useApp();

  return useMutation({
    mutationFn: (ids: number[]) => bulkCloneServices(ids),
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ["services"] });
      queryClient.invalidateQueries({ queryKey: ["servicesSearch"] });
      message.success(data?.message || tl("Sao chép nhiều bản ghi thành công!", "Records duplicated successfully!"));
      onSuccess?.();
    },
    onError: (error: any) => {
      message.error(error.response?.data?.message || error?.message || tl("Lỗi khi sao chép nhiều bản ghi!", "Error duplicating records!"));
    },
  });
};

export const useBulkImportServices = (onSuccess?: () => void) => {
  const queryClient = useQueryClient();
  const { message } = App.useApp();

  return useMutation({
    mutationFn: (payload: { items: IServiceImportItem[]; skipDuplicates?: boolean }) =>
      bulkImportServices(payload),
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ["services"] });
      queryClient.invalidateQueries({ queryKey: ["servicesSearch"] });
      message.success(data?.message || tl("Import dữ liệu thành công!", "Data imported successfully!"));
      onSuccess?.();
    },
    onError: (error: any) => {
      message.error(error.response?.data?.message || error?.message || tl("Lỗi khi Import dữ liệu!", "Error importing data!"));
    },
  });
};

export const useSearchServices = (
  params: {
    q?: string;
    category_id?: number;
    status?: string;
    minPrice?: number;
    maxPrice?: number;
    limit?: number;
  },
  enabled = true
) => {
  return useQuery<IServiceSearchResponse>({
    queryKey: ["servicesSearch", params],
    queryFn: () => searchServices(params),
    enabled,
    staleTime: 1000 * 15,
    placeholderData: (prev) => prev,
  });
};

export const useReindexServices = () => {
  const queryClient = useQueryClient();
  const { message } = App.useApp();

  return useMutation({
    mutationFn: reindexServicesSearch,
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ["servicesSearch"] });
      message.success(data?.message || tl("Đồng bộ Meilisearch thành công!", "Meilisearch synced successfully!"));
    },
    onError: (error: any) => {
      message.error(error.response?.data?.message || error?.message || tl("Không thể đồng bộ Meilisearch!", "Unable to sync Meilisearch!"));
    },
  });
};
