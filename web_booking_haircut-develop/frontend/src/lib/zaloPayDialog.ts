// Cầu nối giữa các luồng thanh toán và hộp thoại ZaloPay gắn trong CustomerLayout
export interface ZaloPayOrder {
  appTransId: string;
  bookingCode: string;
  url: string;
  amount: number;
  onSuccess?: () => void;
}

type Listener = (order: ZaloPayOrder) => void;

let activeListener: Listener | null = null;

let gatewayWindow: Window | null = null;

export const zaloPayDialog = {
  // Mở tab cổng ZaloPay và giữ tham chiếu để tự đóng sau khi thanh toán xong
  openGateway(url: string) {
    try {
      if (gatewayWindow && !gatewayWindow.closed) gatewayWindow.close();
    } catch {
      /* bỏ qua */
    }
    gatewayWindow = window.open(url, "_blank");
    return gatewayWindow;
  },
  closeGateway() {
    try {
      if (gatewayWindow && !gatewayWindow.closed) gatewayWindow.close();
    } catch {
      /* bỏ qua */
    }
    gatewayWindow = null;
  },
  subscribe(listener: Listener) {
    activeListener = listener;
    return () => {
      if (activeListener === listener) activeListener = null;
    };
  },
  isAvailable() {
    return activeListener !== null;
  },
  open(order: ZaloPayOrder) {
    activeListener?.(order);
  },
};
