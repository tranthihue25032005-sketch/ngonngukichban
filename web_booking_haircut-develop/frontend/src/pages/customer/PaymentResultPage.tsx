import { useEffect, useState, useRef } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { Button, Spin, Typography } from "antd";
import { CheckCircleFilled, CloseCircleFilled, ShopOutlined, QrcodeOutlined } from "@ant-design/icons";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import axiosClient from "../../api/axiosClient";
import { useLanguage } from "../../contexts/LanguageContext";

const { Text } = Typography;

export default function PaymentResultPage() {
  const { t } = useLanguage();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [isProcessing, setIsProcessing] = useState(true);
  const isCalledRef = useRef(false);

  const vnpResponseCode = searchParams.get("vnp_ResponseCode");
  const isVNPay = vnpResponseCode !== null;
  const zaloStatus = searchParams.get("status");
  const isZaloPay = searchParams.has("apptransid");

  const status = isVNPay ? (vnpResponseCode === "00" ? "success" : "failed") : 
                 (isZaloPay ? (zaloStatus === "1" ? "success" : "failed") : searchParams.get("status"));
  const bookingCode = isVNPay ? searchParams.get("vnp_TxnRef") : searchParams.get("booking_code");
  const amount = isVNPay ? String(Number(searchParams.get("vnp_Amount") || 0) / 100) : searchParams.get("amount");
  const transactionNo = searchParams.get("vnp_TransactionNo") || searchParams.get("apptransid") || `TXN-${bookingCode}-${Date.now()}`;

  const updateStatusMutation = useMutation({
    mutationFn: async () => {
      if (isVNPay) {
        try {
          const verifyRes = await axiosClient.get(`/payment/vnpay_return${window.location.search}`);
          if (verifyRes.data.code !== "00" && vnpResponseCode === "00") {
            throw new Error(t("Xác thực chữ ký VNPay thất bại", "VNPay signature verification failed"));
          }
        } catch (e) {
          console.error("Lỗi xác thực VNPay", e);
          throw e;
        }
      } else if (isZaloPay) {
        try {
          const apptransid = searchParams.get("apptransid");
          const verifyRes = await axiosClient.post(`/payment/zalopay_check_status`, {
            app_trans_id: apptransid,
            bookingCode: searchParams.get("booking_code")
          });
          if (verifyRes.data.code !== "00") {
            throw new Error(t("Giao dịch ZaloPay chưa thành công hoặc lỗi xác thực", "ZaloPay payment failed or verification error"));
          }
        } catch (e) {
          console.error("Lỗi xác thực ZaloPay", e);
          throw e;
        }
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["customerBookings"] });
      queryClient.invalidateQueries({ queryKey: ["bookings"] });
      setIsProcessing(false);
    },
    onError: (err) => {
      console.error("Update payment status error", err);
      setIsProcessing(false);
    }
  });

  useEffect(() => {
    if (status === "success") {
      if (!isCalledRef.current) {
        isCalledRef.current = true;
        updateStatusMutation.mutate();
      }
    } else {
      setTimeout(() => setIsProcessing(false), 0);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  if (isProcessing) {
    return (
      <div style={{ minHeight: "80vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", background: "#F8F8F8" }}>
        <Spin size="large" />
        <h3 style={{ marginTop: 24, color: "#1a1a1a", fontFamily: "'Times New Roman', serif" }}>{t("Đang xử lý kết quả thanh toán...", "Processing your payment result...")}</h3>
        <p style={{ color: "#6b7280" }}>{t("Vui lòng không đóng trình duyệt lúc này.", "Please don't close your browser just yet.")}</p>
      </div>
    );
  }

  const isSuccess = status === "success";

  return (
    <>
      <div style={{ minHeight: "100vh", background: "linear-gradient(135deg, #F8F5F2 0%, #E8E0D5 100%)", display: "flex", alignItems: "center", justifyContent: "center", padding: "120px 20px 40px", fontFamily: "'Inter', sans-serif" }}>
        <div className="result-card">
          <div style={{ 
            background: isSuccess ? "linear-gradient(135deg, #52c41a, #389e0d)" : "linear-gradient(135deg, #ff4d4f, #cf1322)", 
            padding: "40px 24px 32px", 
            textAlign: "center", 
            color: "#fff",
            position: "relative",
            overflow: "hidden"
          }}>
            <div style={{ position: "relative", zIndex: 2 }}>
              <div style={{ 
                display: "inline-flex", 
                borderRadius: "50%", 
                background: "#fff", 
                padding: "4px",
                marginBottom: "16px",
                animation: isSuccess ? "bounceGlow 2s infinite" : "none"
              }}>
                {isSuccess 
                  ? <CheckCircleFilled style={{ fontSize: "64px", color: "#52c41a" }} />
                  : <CloseCircleFilled style={{ fontSize: "64px", color: "#ff4d4f" }} />
                }
              </div>
              <h1 style={{ margin: 0, fontSize: "28px", fontWeight: 800, textShadow: "0 2px 4px rgba(0,0,0,0.2)" }}>
                {isSuccess 
                  ? (bookingCode?.startsWith("TU_") ? t("Nạp tiền thành công!", "Top-up successful!") : t("Thanh toán thành công", "Payment successful"))
                  : (bookingCode?.startsWith("TU_") ? t("Nạp tiền thất bại!", "Top-up failed!") : t("Thanh toán thất bại", "Payment failed"))}
              </h1>
              <p style={{ margin: "8px 0 0 0", color: "rgba(255,255,255,0.9)", fontWeight: 500, fontSize: "15px", maxWidth: "80%", marginInline: "auto" }}>
                {isSuccess 
                  ? t("Giao dịch thanh toán hoàn tất.", "Your payment has been completed.") 
                  : t("Giao dịch không thành công hoặc đã bị hủy. Vui lòng thử lại sau.", "The transaction was unsuccessful or has been cancelled. Please try again later.")}
              </p>
            </div>
          </div>

          <div style={{ padding: "32px" }}>
            {isSuccess && (
              <div style={{ color: "#4b5563", fontSize: "15px", lineHeight: "1.6", marginBottom: "24px", textAlign: "center" }}>
                <p style={{ margin: "0 0 12px 0" }}>
                  {t("Cảm ơn bạn đã lựa chọn ", "Thank you for choosing ")}<strong style={{ color: "#1f2937" }}>Vintage Fade Barber</strong>.
                </p>
                <p style={{ margin: "0 0 12px 0" }}>
                  {bookingCode?.startsWith("TU_") ? t("Số tiền nạp đã được chuyển vào Ví của bạn.", "Your top-up has been added to your wallet.") : t("Đơn đặt lịch của bạn đã được xác nhận.", "Your booking has been confirmed.")}
                </p>
              </div>
            )}

            <div className="receipt-box">
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "16px", alignItems: "center" }}>
                <Text type="secondary" style={{ display: "flex", alignItems: "center", gap: 8 }}><QrcodeOutlined /> {t("Mã giao dịch:", "Transaction ID:")}</Text>
                <Text strong style={{ fontSize: "16px", background: "#f0f2f5", padding: "4px 12px", borderRadius: 6 }}>{transactionNo}</Text>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "16px" }}>
                <Text type="secondary" style={{ display: "flex", alignItems: "center", gap: 8 }}><ShopOutlined /> {t("Đơn vị nhận:", "Payee:")}</Text>
                <Text strong>VINTAGE BARBER</Text>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "16px" }}>
                <Text type="secondary" style={{ display: "flex", alignItems: "center", gap: 8 }}><QrcodeOutlined /> {t("Nội dung CK:", "Transfer note:")}</Text>
                <Text strong>{bookingCode}</Text>
              </div>
              
              <div style={{ borderTop: "2px dashed #e2e8f0", margin: "16px 0" }} />
              
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <Text type="secondary" style={{ fontSize: "16px" }}>{t("Tổng thanh toán:", "Total paid:")}</Text>
                <Text strong style={{ fontSize: "28px", color: isSuccess ? "#52c41a" : "#1a1a1a" }}>
                  {Number(amount).toLocaleString("vi-VN")} ₫
                </Text>
              </div>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
              <Button 
                type="primary" 
                size="large" 
                block 
                onClick={() => {
                  if (bookingCode?.startsWith("TU_")) {
                    navigate("/user/wallet");
                  } else {
                    navigate("/user/history");
                  }
                }}
                style={{ 
                  background: "linear-gradient(135deg, #C8A97E, #A68B61)", 
                  borderColor: "transparent", 
                  borderRadius: "12px", 
                  fontWeight: 700, 
                  height: "54px",
                  fontSize: "16px",
                  boxShadow: "0 4px 14px rgba(200,169,126,0.3)" 
                }}
              >
                {bookingCode?.startsWith("TU_") ? t("Về trang Ví của tôi", "Back to My Wallet") : t("Xem lịch sử đặt lịch", "View booking history")}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
