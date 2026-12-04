// Schema bảng payments (phản ánh các cột trong database)
export type PaymentMethodDb = "CASH" | "MOMO" | "BANK_TRANSFER" | "ZALOPAY" | "VNPAY";

export type PaymentStatusDb =
  | "PENDING"
  | "PROCESSING"
  | "SUCCESS"
  | "FAILED"
  | "REFUNDED";

export interface IPayment {
  id: number;
  booking_id: number;
  payment_method: PaymentMethodDb;
  amount: number;
  transaction_code: string | null;
  payment_status: PaymentStatusDb;
  created_at: string;
  paid_at: string | null;
  refund_amount: number | null;
  refund_status: string | null;
  refund_reason: string | null;
  refund_created_at: string | null;
  refunded_at: string | null;
}