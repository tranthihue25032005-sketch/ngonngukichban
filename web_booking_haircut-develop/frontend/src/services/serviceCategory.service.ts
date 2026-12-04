import axiosClient from "../api/axiosClient";
import type { IServiceCategory } from "../types/service";

export type CreateCategoryPayload = Omit<IServiceCategory, "id" | "created_at" | "updated_at">;
export type UpdateCategoryPayload = Partial<CreateCategoryPayload>;

const nowIso = () => new Date().toISOString();

export const getServiceCategories = async (params?: any): Promise<IServiceCategory[]> => {
  const res = await axiosClient.get("/service-categories", { params });
  return res.data?.serviceCategories || [];
};

export const createServiceCategory = async (
  payload: CreateCategoryPayload | any
): Promise<IServiceCategory> => {
  const res = await axiosClient.post("/service-categories", {
      created_at: nowIso(),
      updated_at: nowIso(),
      ...payload,
  });
  return res.data?.serviceCategory;
};

export const updateServiceCategory = async (
  id: number,
  payload: UpdateCategoryPayload | any
): Promise<IServiceCategory> => {
  const res = await axiosClient.put(`/service-categories/${id}`, {
      updated_at: nowIso(),
      ...payload,
  });
  return res.data?.serviceCategory;
};

export const deleteServiceCategory = async (id: number): Promise<void> => {
  await axiosClient.delete(`/service-categories/${id}`);
};