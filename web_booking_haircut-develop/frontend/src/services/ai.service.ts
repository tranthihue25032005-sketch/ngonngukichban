import axiosClient from "../api/axiosClient";
import { getLang } from "../contexts/LanguageContext";

export interface TryOnHairstylePayload {
  imageUrl: string;
  styleName: string;
  styleDesc?: string;
  faceShape?: string;
}

export interface TryOnHairstyleResponse {
  success: boolean;
  data: {
    generatedImage: string | null;
    provider: string | null;
    quotaRequired?: boolean;
    message?: string;
  };
}

export const aiService = {
  analyzeFace: async (imageUrl: string) => {
    const response = await axiosClient.post("/ai/analyze-face", { imageUrl, lang: getLang() });
    return response.data;
  },
  tryOnHairstyle: async (payload: TryOnHairstylePayload): Promise<TryOnHairstyleResponse> => {
    const response = await axiosClient.post("/ai/try-on-hairstyle", { ...payload, lang: getLang() }, {
      timeout: 75000,
    });
    return response.data;
  },
  toggleFavorite: async (hairstyleId: number, customerId: number) => {
    const response = await axiosClient.post("/hairstyle-favorites", {
      hairstyleId,
      customerId,
    });
    return response.data;
  },
};
