import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { App } from "antd";
import { createServiceCategory, deleteServiceCategory, getServiceCategories, updateServiceCategory,
    type CreateCategoryPayload,
    type UpdateCategoryPayload, } from "../services/serviceCategory.service";
import { tl } from "../contexts/LanguageContext";

export const useServiceCategories = (params?: any) => {
    return useQuery({
        queryKey: ["service-categories", params],
        queryFn: () => getServiceCategories(params),
    });
};

export const useCreateServiceCategory = (onSuccess?: () => void) => {
    const queryClient = useQueryClient();
    const { message } = App.useApp();

    return useMutation({
        mutationFn: (payload: CreateCategoryPayload) => createServiceCategory(payload),
        onSuccess: () => {
            message.success(tl("Đã thêm danh mục thành công", "Category added successfully"));
            queryClient.invalidateQueries({ queryKey: ["service-categories"] });
            onSuccess?.();
        },
        onError: (error: any) => {
            message.error(error.response?.data?.message || error?.message || tl("Có lỗi xảy ra, vui lòng thử lại!", "Something went wrong. Please try again!"));
        },
    });
};

export const useUpdateServiceCategory = (onSuccess?: () => void) => {
    const queryClient = useQueryClient();
    const { message } = App.useApp();

    return useMutation({
        mutationFn: ({ id, payload }: { id: number; payload: UpdateCategoryPayload }) =>
            updateServiceCategory(id, payload),
        onSuccess: () => {
            message.success(tl("Cập nhật danh mục thành công", "Category updated successfully"));
            queryClient.invalidateQueries({ queryKey: ["service-categories"] });
            onSuccess?.();
        },
        onError: (error: any) => {
            message.error(error.response?.data?.message || error?.message || tl("Có lỗi xảy ra, vui lòng thử lại!", "Something went wrong. Please try again!"));
        },
    });
};

export const useDeleteServiceCategory = () => {
    const queryClient = useQueryClient();
    const { message } = App.useApp();

    return useMutation({
        mutationFn: (id: number) => deleteServiceCategory(id),
        onSuccess: () => {
            message.success(tl("Đã ngừng hoạt động danh mục thành công", "Category deactivated successfully"));
            queryClient.invalidateQueries({ queryKey: ["service-categories"] });
        },
        onError: (error: any) => {
            message.error(error.response?.data?.message || error?.message || tl("Có lỗi xảy ra, vui lòng thử lại!", "Something went wrong. Please try again!"));
        },
    });
};