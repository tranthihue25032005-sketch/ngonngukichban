export type DiscountType = "PERCENT" | "FIXED";

export interface IVoucher {
  id: number;
  code: string;
  name: string;
  description?: string;
  discountType: DiscountType;
  discountValue: number;
  maxDiscountAmount?: number | null;
  minOrderAmount: number;
  quantity?: number;
  usedCount: number;
  startDate?: string;
  endDate?: string;
  status: "ACTIVE" | "INACTIVE" | "EXPIRED";
  createdAt: string;
}
