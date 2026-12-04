import { useCallback, useEffect, useRef, useState } from "react";
import { Button, Modal, Spin, Typography } from "antd";
import { CheckCircleFilled } from "@ant-design/icons";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import axiosClient from "../../api/axiosClient";
import { formatVnd } from "../../lib/helper";
import { announcePaymentReceived } from "../../lib/announcePayment";
import { zaloPayDialog, type ZaloPayOrder } from "../../lib/zaloPayDialog";
import { useLanguage } from "../../contexts/LanguageContext";
import { useAuth } from "../../contexts/AuthContext";
import { USER_ROLE_ADMIN, USER_ROLE_RECEPTIONIST } from "../../lib/constants";

const { Title, Text } = Typography;

// Hộp thoại thanh toán ZaloPay dùng chung: tự kiểm tra kết quả nên không phụ thuộc việc ZaloPay có chuyển hướng về web hay không
export default function ZaloPayDialog() {
  const { t } = useLanguage();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  // Chỉ Admin và Lễ tân mới đọc loa báo nhận tiền (khách đặt cọc / nạp ví thì không đọc)
  const { user } = useAuth();
  const canAnnounceRef = useRef(false);
  canAnnounceRef.current = user?.role === USER_ROLE_ADMIN || user?.role === USER_ROLE_RECEPTIONIST;
  const [order, setOrder] = useState<ZaloPayOrder | null>(null);
  const [paid, setPaid] = useState(false);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const closeRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const stopPolling = useCallback(() => {
    if (pollRef.current) {
      clearInterval(pollRef.current);
      pollRef.current = null;
    }
  }, []);

  const close = useCallback(() => {
    stopPolling();
    zaloPayDialog.closeGateway();
    if (closeRef.current) {
      clearTimeout(closeRef.current);
      closeRef.current = null;
    }
    setOrder(null);
    setPaid(false);
  }, [stopPolling]);

  const start = useCallback(
    (next: ZaloPayOrder) => {
      stopPolling();
      if (closeRef.current) clearTimeout(closeRef.current);
      setOrder(next);
      setPaid(false);
      const startedAt = Date.now();
      let checking = false;

      pollRef.current = setInterval(async () => {
        if (Date.now() - startedAt > 15 * 60 * 1000) {
          close();
          return;
        }
        if (checking) return;
        checking = true;
        try {
          const res = await axiosClient.post("/payment/zalopay_check_status", {
            app_trans_id: next.appTransId,
            bookingCode: next.bookingCode,
          });
          if (res.data?.code === "00") {
            stopPolling();
            zaloPayDialog.closeGateway();
            setPaid(true);
            if (canAnnounceRef.current) announcePaymentReceived(next.amount);
            queryClient.invalidateQueries();
            
            closeRef.current = setTimeout(() => {
              const done = next.onSuccess;
              close();
              if (done) {
                done();
              } else {
                // Giống luồng ZaloPay chuyển hướng: sang trang thông báo kết quả giao dịch
                const params = new URLSearchParams({
                  status: "1",
                  apptransid: next.appTransId,
                  booking_code: next.bookingCode,
                  amount: String(next.amount),
                });
                navigate(`/payment-result?${params.toString()}`);
              }
            }, 1800);
          }
        } catch {
          // chưa có kết quả, thử lại ở lần kiểm tra kế tiếp
        } finally {
          checking = false;
        }
      }, 2000);
    },
    [close, navigate, queryClient, stopPolling]
  );

  useEffect(() => {
    const unsubscribe = zaloPayDialog.subscribe(start);
    return () => {
      unsubscribe();
      stopPolling();
      if (closeRef.current) clearTimeout(closeRef.current);
    };
  }, [start, stopPolling]);

  return (
    <Modal
      open={!!order}
      title={t("Thanh toán qua ZaloPay", "Pay with ZaloPay")}
      footer={null}
      centered
      maskClosable={false}
      onCancel={close}
      zIndex={2000}
    >
      {order &&
        (paid ? (
          <div style={{ textAlign: "center", padding: "16px 0 8px" }}>
            <CheckCircleFilled style={{ fontSize: 64, color: "#52c41a" }} />
            <Title level={4} style={{ margin: "16px 0 6px" }}>
              {t("Thanh toán thành công!", "Payment successful!")}
            </Title>
            <Text>{t("Đã nhận " + formatVnd(order.amount) + " qua ZaloPay." + (order.onSuccess ? "" : " Đang chuyển đến trang kết quả giao dịch..."), "We've received " + formatVnd(order.amount) + " via ZaloPay." + (order.onSuccess ? "" : " Redirecting you to the transaction result page..."))}</Text>
          </div>
        ) : (
          <div style={{ textAlign: "center" }}>
            <div style={{ fontSize: 30, fontWeight: 700, color: "#0068FF" }}>{formatVnd(order.amount)}</div>
            <Text type="secondary">{t("Mã giao dịch: ", "Transaction ID: ")}{order.appTransId}</Text>
            <ol style={{ textAlign: "left", margin: "16px 0", paddingLeft: 20, lineHeight: 1.9 }}>
              <li>{t("Bấm nút bên dưới để mở trang thanh toán ZaloPay.", "Tap the button below to open the ZaloPay payment page.")}</li>
              <li>{t("Quét mã QR bằng ứng dụng ZaloPay trên điện thoại.", "Scan the QR code with the ZaloPay app on your phone.")}</li>
              <li>{t("Xác nhận thanh toán, trang này sẽ tự báo thành công.", "Confirm the payment and this page will update automatically.")}</li>
            </ol>
            <Button type="primary" size="large" block onClick={() => zaloPayDialog.openGateway(order.url)}>
              {t("Mở trang thanh toán ZaloPay", "Open ZaloPay payment page")}
            </Button>
            <div style={{ marginTop: 18 }}>
              <Spin size="small" /> <Text type="secondary">{t("Đang chờ bạn thanh toán...", "Waiting for your payment...")}</Text>
            </div>
            <Button type="link" onClick={close} style={{ marginTop: 8 }}>
              {t("Hủy", "Cancel")}
            </Button>
          </div>
        ))}
    </Modal>
  );
}
