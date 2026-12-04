import axiosClient from "../api/axiosClient";
import type { IHairstyle, IHairstylePayload } from "../types/hairstyle";

export const hairstyleService = {
  getHairstyles: async (): Promise<IHairstyle[]> => {
    const res = await axiosClient.get<IHairstyle[]>("/hairstyles");
    return res.data || [];
  },

  getHairstyleById: async (id: number): Promise<IHairstyle> => {
    const res = await axiosClient.get<IHairstyle>(`/hairstyles/${id}`);
    return res.data;
  },

  createHairstyle: async (data: IHairstylePayload): Promise<IHairstyle> => {
    const res = await axiosClient.post<IHairstyle>("/hairstyles", {
      ...data,
      created_at: new Date().toISOString(),
    });
    return res.data;
  },

  updateHairstyle: async (
    id: number,
    data: Partial<IHairstylePayload>
  ): Promise<IHairstyle> => {
    const res = await axiosClient.put<IHairstyle>(`/hairstyles/${id}`, data);
    return res.data;
  },

  deleteHairstyle: async (id: number): Promise<void> => {
    await axiosClient.delete(`/hairstyles/${id}`);
  },
};
