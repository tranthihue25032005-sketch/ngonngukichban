import { useEffect, useState, useRef } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { Button, Spin, Typography } from "antd";
import { CheckCircleFilled, CloseCircleFilled, ShopOutlined, UserOutlined, WalletOutlined, QrcodeOutlined } from "@ant-design/icons";
import { bookingService } from "../../services/booking.service";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import axiosClient from "../../api/axiosClient";
import { useLanguage } from "../../contexts/LanguageContext";

const { Title, Text } = Typography;

export default function InvoicePaymentResultPage() {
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
  const paymentMethodStr = isVNPay ? "VNPAY" : (isZaloPay ? "ZALOPAY" : (searchParams.get("method") || "ONLINE_PAYMENT"));
  const transactionNo = searchParams.get("vnp_TransactionNo") || searchParams.get("apptransid") || `TXN-${bookingCode}-${Date.now()}`;
  const payDate = searchParams.get("vnp_PayDate") || new Date().toISOString();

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
                {isSuccess ? t("Thanh toán thành công", "Payment successful") : t("Thanh toán thất bại", "Payment failed")}
              </h1>
              <p style={{ margin: "8px 0 0 0", color: "rgba(255,255,255,0.9)", fontWeight: 500, fontSize: "15px", maxWidth: "80%", marginInline: "auto" }}>
                {isSuccess 
                  ? t("Giao dịch thanh toán hóa đơn hoàn tất.", "Your invoice payment has been completed.") 
                  : t("Giao dịch không thành công hoặc đã bị hủy. Vui lòng thử lại sau.", "The transaction was unsuccessful or has been cancelled. Please try again later.")}
              </p>
            </div>
            
            {/* Background shapes */}
            <div style={{ position: "absolute", top: "-50px", right: "-50px", width: "150px", height: "150px", background: "rgba(255,255,255,0.1)", borderRadius: "50%", zIndex: 1 }} />
            <div style={{ position: "absolute", bottom: "-30px", left: "-30px", width: "100px", height: "100px", background: "rgba(255,255,255,0.1)", borderRadius: "50%", zIndex: 1 }} />
          </div>

          <div style={{ padding: "32px" }}>
            {isSuccess && (
              <div style={{ color: "#4b5563", fontSize: "15px", lineHeight: "1.6", marginBottom: "24px", textAlign: "center" }}>
                <p style={{ margin: "0 0 12px 0" }}>
                  {t("Cảm ơn bạn đã sử dụng dịch vụ tại ", "Thank you for visiting ")}<strong style={{ color: "#1f2937" }}>Vintage Fade Barber</strong>.
                </p>

                <p style={{ margin: "0 0 12px 0" }}>
                  {t("Biên lai điện tử đã được gửi đến email của bạn. Hy vọng bạn hài lòng với dịch vụ và diện mạo mới của mình!", "Your e-receipt has been sent to your email. We hope you love your service and your fresh new look!")}
                </p>
              </div>
            )}

            <div className="receipt-box">
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "16px", alignItems: "center" }}>
                <Text type="secondary" style={{ display: "flex", alignItems: "center", gap: 8 }}><QrcodeOutlined /> {t("Mã giao dịch:", "Transaction ID:")}</Text>
                <Text strong style={{ fontSize: "16px", background: "#f0f2f5", padding: "4px 12px", borderRadius: 6 }}>{bookingCode}</Text>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "16px" }}>
                <Text type="secondary" style={{ display: "flex", alignItems: "center", gap: 8 }}><ShopOutlined /> {t("Đơn vị nhận:", "Payee:")}</Text>
                <Text strong>VINTAGE BARBER</Text>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "16px" }}>
                <Text type="secondary" style={{ display: "flex", alignItems: "center", gap: 8 }}><UserOutlined /> {t("Chủ tài khoản:", "Account holder:")}</Text>
                <Text strong>TRAN MANH ANH</Text>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "16px" }}>
                <Text type="secondary" style={{ display: "flex", alignItems: "center", gap: 8 }}><WalletOutlined /> {t("Số tài khoản:", "Account number:")}</Text>
                <Text strong>898999999999</Text>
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

              {!isSuccess && (
                <Button 
                  size="large" 
                  block 
                  onClick={() => navigate(`/mock-payment?booking_code=${bookingCode}&amount=${amount}`)}
                  style={{ 
                    borderRadius: "12px", 
                    fontWeight: 600, 
                    height: "54px",
                    color: "#64748b",
                    border: "1px solid #cbd5e1"
                  }}
                >
                  {t("Thử thanh toán lại", "Retry payment")}
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}


