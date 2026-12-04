import axiosClient from "../api/axiosClient";
import { zaloPayDialog } from "../lib/zaloPayDialog";

export interface ICreatePaymentUrlPayload {
  amount: number;
  bookingCode: string;
  returnUrl?: string;
  bankCode?: string;
  language?: string;
}

export const paymentService = {
  createPaymentUrl: async (payload: ICreatePaymentUrlPayload): Promise<string> => {
    // URL trả về FE sau khi thanh toán xong
    if (!payload.returnUrl) {
      payload.returnUrl = `${window.location.origin}/payment-result`;
    }
    
    const res = await axiosClient.post("/payment/create_payment_url", payload);
    // API backend trả về { code: '00', data: vnpUrl }
    return res.data.data;
  },

  createZaloPayUrl: async (payload: { amount: number; bookingCode: string; returnUrl?: string; appTime?: number }): Promise<string> => {
    if (!payload.returnUrl) {
      payload.returnUrl = `${window.location.origin}/payment-result`;
    }
    const res = await axiosClient.post("/payment/create_zalopay_url", payload);
    return res.data.data;
  },
  // Tạo đơn ZaloPay và trả về cả link thanh toán lẫn mã giao dịch (để trang tự kiểm tra kết quả)
  createZaloPayOrder: async (payload: { amount: number; bookingCode: string; returnUrl?: string; appTime?: number }): Promise<{ url: string; appTransId: string }> => {
    if (!payload.returnUrl) {
      payload.returnUrl = `${window.location.origin}/payment-result`;
    }
    const res = await axiosClient.post("/payment/create_zalopay_url", payload);
    return { url: res.data.data, appTransId: res.data.app_trans_id };
  },

  // Thanh toán ZaloPay ngay trong trang: mở hộp thoại, tự báo thành công khi ZaloPay xác nhận.
  // Trả về true nếu đã bắt đầu thanh toán (hộp thoại hoặc chuyển hướng), false nếu không tạo được link.
  payWithZaloPay: async (payload: { amount: number; bookingCode: string; appTime?: number; onSuccess?: () => void }): Promise<boolean> => {
    const { url, appTransId } = await paymentService.createZaloPayOrder({
      amount: payload.amount,
      bookingCode: payload.bookingCode,
      appTime: payload.appTime,
    });
    if (!url) return false;
    if (zaloPayDialog.isAvailable() && appTransId) {
      zaloPayDialog.open({
        appTransId,
        bookingCode: payload.bookingCode,
        url,
        amount: payload.amount,
        onSuccess: payload.onSuccess,
      });
      // Thử tự mở trang ZaloPay ở tab mới (nếu bị chặn thì khách bấm nút trong hộp thoại)
      zaloPayDialog.openGateway(url);
    } else {
      window.location.href = url;
    }
    return true;
  },
};
