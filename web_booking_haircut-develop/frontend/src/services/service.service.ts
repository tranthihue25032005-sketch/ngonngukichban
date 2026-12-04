import axiosClient from "../api/axiosClient";
import type { IService } from "../types/service";

export interface IServiceImportItem {
  name: string;
  category_id?: number | null;
  category_name?: string;
  description?: string;
  duration_minutes: number;
  price: number;
  image_url?: string;
  is_spa?: boolean;
  is_deposit_required?: boolean;
  deposit_percent?: number;
  commission_rate?: number;
  status?: "ACTIVE" | "INACTIVE";
}

export const getServices = async (params?: any): Promise<IService[]> => {
  const res = await axiosClient.get("/services", { params: { limit: 500, ...params } });
  const services = res.data?.services || [];
  return services.map((s: any) => ({
    ...s,
    price: Number(s.price || 0),
    duration_minutes: Number(s.duration_minutes || 0),
    commission_rate: Number(s.commission_rate ?? s.commissionRate ?? 0),
  }));
};

export const createService = async (data: Omit<IService, "id">) => {
  const res = await axiosClient.post("/services", data);
  return res.data?.service;
};

export const updateService = async (id: number, data: Partial<IService>) => {
  const res = await axiosClient.put(`/services/${id}`, data);
  return res.data?.service;
};

export const deleteService = async (id: number) => {
  const res = await axiosClient.delete(`/services/${id}`);
  return res.data;
};

export const bulkDeleteServices = async (ids: number[]) => {
  const res = await axiosClient.post("/services/bulk-delete", { ids });
  return res.data;
};

export const cloneService = async (id: number) => {
  const res = await axiosClient.post(`/services/${id}/clone`);
  return res.data;
};

export const bulkCloneServices = async (ids: number[]) => {
  const res = await axiosClient.post("/services/bulk-clone", { ids });
  return res.data;
};

export interface IServiceSearchHit extends IService {
  category_name?: string;
  _rankingScore?: number;
  _formatted?: {
    name?: string;
    description?: string;
    category_name?: string;
  };
}

export interface IServiceSearchResponse {
  services: IServiceSearchHit[];
  meta: {
    total: number;
    processingTimeMs: number;
    engine: "meilisearch" | "postgres_fallback";
    query: string;
  };
}

export const searchServices = async (params: {
  q?: string;
  category_id?: number;
  status?: string;
  minPrice?: number;
  maxPrice?: number;
  limit?: number;
  offset?: number;
}): Promise<IServiceSearchResponse> => {
  const res = await axiosClient.get("/services/search", { params });
  const hits = (res.data?.services || []).map((s: any) => ({
    ...s,
    price: Number(s.price || 0),
    duration_minutes: Number(s.duration_minutes || 0),
    commission_rate: Number(s.commission_rate ?? s.commissionRate ?? 0),
  }));
  return {
    services: hits,
    meta: res.data?.meta || {
      total: hits.length,
      processingTimeMs: 0,
      engine: "meilisearch",
      query: params.q || "",
    },
  };
};

export const reindexServicesSearch = async () => {
  const res = await axiosClient.post("/services/search/reindex");
  return res.data;
};

export const bulkImportServices = async (payload: {
  items: IServiceImportItem[];
  skipDuplicates?: boolean;
}) => {
  const res = await axiosClient.post("/services/bulk-import", payload);
  return res.data;
};
