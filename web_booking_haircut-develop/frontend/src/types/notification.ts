// Schema bảng notifications, chứa reference_id trỏ về entity tương ứng
export type NotificationType = "BOOKING" | "PAYMENT" | "REVIEW" | "PROMOTION";

export interface INotification {
  id: number;
  user_id: number;
  notification_type: NotificationType;
  title: string;
  content: string;
  reference_id: number | null;
  redirect_url: string | null;
  is_read: boolean;
  created_at: string;
}