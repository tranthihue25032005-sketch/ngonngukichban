export type FaceShapeType =
  | "OVAL"     // Mặt trái xoan
  | "ROUND"    // Mặt tròn
  | "SQUARE"   // Mặt vuông
  | "HEART"    // Mặt trái tim
  | "DIAMOND"  // Mặt kim cương
  | "LONG";    // Mặt dài

export interface IHairstyleImage {
  id: number;
  hairstyleId: number;
  imageUrl: string;
  overlayPngUrl?: string;
  displayOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface IHairstyle {
  id: number;
  name: string;
  description?: string;
  faceShape?: FaceShapeType;
  recommendedAgeGroup?: string;
  trendScore?: number;
  suitabilityScore?: number;
  images?: IHairstyleImage[];
  created_at: string;
}

export interface IHairstylePayload {
  name: string;
  description?: string;
  faceShape?: FaceShapeType;
  recommendedAgeGroup?: string;
  trendScore?: number;
  suitabilityScore?: number;
  images?: { id?: number; imageUrl: string; displayOrder?: number }[];
}

export const FACE_SHAPE_LABELS: Record<FaceShapeType, string> = {
  OVAL: "Mặt trái xoan (Oval)",
  ROUND: "Mặt tròn (Round)",
  SQUARE: "Mặt vuông (Square)",
  HEART: "Mặt trái tim (Heart)",
  DIAMOND: "Mặt kim cương (Diamond)",
  LONG: "Mặt dài (Long)",
};
