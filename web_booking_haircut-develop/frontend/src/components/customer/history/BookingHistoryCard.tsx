import { useState, useEffect } from "react";
import { IBookingWithRelations } from "../../../types/booking.type";
import { formatVnd, calculateBookingDiscountAndTotal } from "../../../lib/helper";
import { BOOKING_STATUS_LABEL, BOOKING_STATUS_COLOR } from "../../../lib/constants";
import { Tag, Button, message, Modal, Input, Space, Divider } from "antd";
import { paymentService } from "../../../services/payment.service";
import { bookingService } from "../../../services/booking.service";
import { walletService } from "../../../services/wallet.service";
import { useQueryClient } from "@tanstack/react-query";
import { useLanguage } from "../../../contexts/LanguageContext";

interface BookingHistoryCardProps {
  booking: IBookingWithRelations;
  onClick: () => void;
}

export default function BookingHistoryCard({ booking, onClick }: BookingHistoryCardProps) {
  const { t } = useLanguage();
  const [timeLeft, setTimeLeft] = useState(0);
  const [isPaying, setIsPaying] = useState(false);
  const queryClient = useQueryClient();

  const [payingMethod, setPayingMethod] = useState<"VNPAY" | "ZALOPAY" | "WALLET" | null>(null);
  const [isWalletModalOpen, setIsWalletModalOpen] = useState(false);
  const [walletOtp, setWalletOtp] = useState("");
  const [isSendingOtp, setIsSendingOtp] = useState(false);

  const handleContinuePayment = async (e: React.MouseEvent, method: "VNPAY" | "ZALOPAY" | "WALLET" = "VNPAY") => {
    e.stopPropagation();
    const depositAmount = Number(booking.depositAmount || (booking as any).deposit_amount || Number(booking.totalAmount || 0) * 0.3);
    const amount = Math.round(depositAmount > 0 ? depositAmount : Number(booking.totalAmount || 0));
    const bookingCode = booking.bookingCode || (booking as any).booking_code;

    if (method === "WALLET") {
      setIsWalletModalOpen(true);
      return;
    }

    try {
      setIsPaying(true);
      setPayingMethod(method);
      
      if (method === "ZALOPAY") {
        let appTime = undefined;
        const pendingPayment = booking.payments?.find((p: any) => p.paymentStatus === "PENDING" || p.payment_status === "PENDING");
        if (pendingPayment && (pendingPayment.createdAt || pendingPayment.created_at)) {
          appTime = new Date(pendingPayment.createdAt || pendingPayment.created_at).getTime();
        } else if (booking.createdAt || (booking as any).created_at) {
          appTime = new Date(booking.createdAt || (booking as any).created_at).getTime();
        }

        const started = await paymentService.payWithZaloPay({
          amount,
          bookingCode,
          appTime,
        });
        if (!started) {
          message.error(t("Không tạo được link thanh toán ZaloPay", "Could not create the ZaloPay payment link"));
        }
      } else {
        const url = await paymentService.createPaymentUrl({
          amount,
          bookingCode,
        });
        if (url) {
          window.location.href = url;
        } else {
          message.error(t("Không tạo được link thanh toán VNPay", "Could not create the VNPay payment link"));
        }
      }
    } catch (error: any) {
      console.error(error);
      const msg = error?.response?.data?.message || t("Có lỗi khi kết nối thanh toán", "An error occurred while connecting to the payment gateway");
      message.error(msg);
    } finally {
      setIsPaying(false);
      setPayingMethod(null);
    }
  };

  const isWaitingDeposit =
    booking.paymentStatus === "WAITING_DEPOSIT" &&
    (booking.status === "PENDING_CONFIRMATION" || booking.status === "CONFIRMED");

  useEffect(() => {
    if (!isWaitingDeposit) return;

    let baseTime = 0;
    const pendingPayment = booking.payments?.find((p: any) => p.paymentStatus === "PENDING" || p.payment_status === "PENDING");
    
    if (pendingPayment && (pendingPayment.createdAt || pendingPayment.created_at)) {
      baseTime = new Date(pendingPayment.createdAt || pendingPayment.created_at).getTime();
    } else if (booking.createdAt || (booking as any).created_at) {
      baseTime = new Date(booking.createdAt || (booking as any).created_at).getTime();
    } else {
      // Fallback deterministic time instead of always fresh new Date() so it won't reset on tab switch
      baseTime = new Date().getTime();
    }

    const expiresAt = baseTime + 15 * 60 * 1000;

    const calculateTimeLeft = () => {
      const now = new Date().getTime();
      const diff = Math.floor((expiresAt - now) / 1000);
      return diff > 0 ? diff : 0;
    };

    setTimeLeft(calculateTimeLeft());

    const interval = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [isWaitingDeposit, booking]);

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60)
      .toString()
      .padStart(2, "0");
    const s = (seconds % 60).toString().padStart(2, "0");
    return `${m}:${s}`;
  };

  // Format Date (YYYY-MM-DD -> DD/MM/YYYY)
  const formatDate = (dateStr: string) => {
    if (!dateStr) return "";
    const [y, m, d] = dateStr.split("-");
    return `${d}/${m}/${y}`;
  };

  const statusLabelEn: Record<string, string> = {
    PENDING_CONFIRMATION: "Pending confirmation",
    CONFIRMED: "Confirmed",
    CHECKED_IN: "Checked in",
    IN_PROGRESS: "In progress",
    COMPLETED: "Completed",
    CANCELLED: "Cancelled",
    NO_SHOW: "No-show",
  };
  const statusLabel = t(BOOKING_STATUS_LABEL[booking.status] || booking.status, statusLabelEn[booking.status] || booking.status);
  const statusColor = BOOKING_STATUS_COLOR[booking.status] || "default";

  const barberName =
    booking.barberName ||
    booking.barber?.employee?.user?.fullName ||
    t("Thợ cắt tóc", "Barber");

  const serviceNamesList =
    booking.serviceNames ||
    booking.bookingServices
      ?.map((s: any) => s.service?.serviceName || s.service?.name || s.serviceDetails?.name || s.serviceDetails?.serviceName || s.serviceName || s.name || "")
      .filter(Boolean) ||
    booking.services
      ?.map((s: any) => s.serviceName || s.name || s.serviceDetails?.name || "") || [];

  const serviceNamesDisplay =
    serviceNamesList.length > 0
      ? serviceNamesList.join(", ")
      : t("Dịch vụ cắt tóc", "Haircut service");

  const totalDuration = booking.totalDuration || (booking as any).total_duration || 0;
  const { calcRemainingAmount: totalAmount } = calculateBookingDiscountAndTotal(booking);
  const bookingCode = booking.bookingCode || (booking as any).booking_code || "";
  const startTime = booking.startTime || (booking as any).start_time || "";
  const bookingDate = booking.bookingDate || (booking as any).booking_date || "";

  // Payment method
  const method =
    (booking as any).paymentMethod ||
    (booking as any).payment_method ||
    (booking.payments && booking.payments[0]?.paymentMethod) ||
    "CASH";

  const deposit =
    booking.depositAmount || (booking as any).deposit_amount || 0;

  const methodLabel =
    deposit > 0 && (!method || method === "CASH")
      ? t("Chuyển khoản", "Bank transfer")
      : method === "VIETQR"
      ? "VietQR"
      : method === "MOMO"
      ? "MoMo"
      : method === "ZALOPAY"
      ? "ZaloPay"
      : method === "VNPAY"
      ? "VNPay"
      : method === "BANK_TRANSFER"
      ? t("Chuyển khoản", "Bank transfer")
      : t("Tiền mặt", "Cash");

  return (
    <>
      <div className="bh-card" onClick={onClick}>
      <div className="bh-header">
        <div>
          <h4 className="bh-code">{bookingCode}</h4>
          <div className="bh-datetime">
            <i className="ti-calendar"></i>
            {startTime.slice(0, 5)} - {formatDate(bookingDate)}
          </div>
        </div>
        <div>
          <Tag color={statusColor}>{statusLabel}</Tag>
        </div>
      </div>
      <div className="bh-body">
        <div className="bh-row">
          <span className="bh-label">Barber:</span>
          <span className="bh-value">{barberName}</span>
        </div>
        <div className="bh-row">
          <span className="bh-label">{t("Dịch vụ:", "Services:")}</span>
          <span className="bh-value" title={serviceNamesDisplay}>
            {serviceNamesDisplay}
          </span>
        </div>
        <div className="bh-row">
          <span className="bh-label">{t("Tổng thời gian dự kiến:", "Estimated total duration:")}</span>
          <span className="bh-value">{totalDuration} {t("phút", "min")}</span>
        </div>
        <div className="bh-row">
          <span className="bh-label">{t("Tổng tiền:", "Total:")}</span>
          <span className="bh-value price">{formatVnd(totalAmount)}</span>
        </div>
        <div className="bh-row">
          <span className="bh-label">{t("Thanh toán:", "Payment:")}</span>
          <span
            className="bh-value"
            style={{ fontSize: "13px", fontWeight: 600 }}
          >
            {methodLabel}
          </span>
        </div>

        {isWaitingDeposit && (
          <div
            style={{
              marginTop: "8px",
              padding: "12px",
              background: "rgba(255, 77, 79, 0.12)",
              border: "1px solid rgba(255, 120, 117, 0.5)",
              borderRadius: "8px",
            }}
          >
            <div
              style={{
                color: "#ff9c8f",
                fontWeight: 700,
                marginBottom: "4px",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <span>{t("Thời gian giữ lịch:", "Time remaining to hold your slot:")}</span>
              <span
                style={{
                  fontFamily: "monospace",
                  fontSize: "16px",
                  letterSpacing: "1px",
                }}
              >
                {formatTime(timeLeft)}
              </span>
            </div>
            <p
              style={{
                margin: 0,
                fontSize: "13px",
                color: "#ff9c8f",
                lineHeight: "1.5",
              }}
            >
              {t("Vui lòng thanh toán tiền cọc. Nếu quá thời gian trên, lịch hẹn của quý khách sẽ bị hủy tự động. Xin cảm ơn.", "Please pay the deposit. If the time above runs out, your appointment will be automatically cancelled. Thank you.")}
            </p>
            {timeLeft > 0 && (
              <div style={{ marginTop: "10px", display: "flex", flexDirection: "column", gap: "8px" }}>
                <div style={{ fontSize: "13px", fontWeight: 600 }}>{t("Tiếp tục thanh toán qua:", "Continue payment with:")}</div>
                <div style={{ display: "flex", gap: "8px" }}>
                  <Button
                    type="primary"
                    danger
                    loading={isPaying && payingMethod === "VNPAY"}
                    disabled={isPaying && payingMethod !== "VNPAY"}
                    onClick={(e) => handleContinuePayment(e, "VNPAY")}
                    style={{
                      flex: 1,
                      fontWeight: 600,
                      borderRadius: "6px",
                      height: "36px",
                    }}
                  >
                    VNPay
                  </Button>
                  <Button
                    type="primary"
                    loading={isPaying && payingMethod === "ZALOPAY"}
                    disabled={isPaying && payingMethod !== "ZALOPAY"}
                    onClick={(e) => handleContinuePayment(e, "ZALOPAY")}
                    style={{
                      flex: 1,
                      fontWeight: 600,
                      borderRadius: "6px",
                      height: "36px",
                      backgroundColor: "#0068FF",
                      borderColor: "#0068FF"
                    }}
                  >
                    ZaloPay
                  </Button>
                  <Button
                    type="primary"
                    loading={isPaying && payingMethod === "WALLET"}
                    disabled={isPaying && payingMethod !== "WALLET"}
                    onClick={(e) => handleContinuePayment(e, "WALLET")}
                    style={{
                      flex: 1,
                      fontWeight: 600,
                      borderRadius: "6px",
                      height: "36px",
                      backgroundColor: "#52c41a",
                      borderColor: "#52c41a"
                    }}
                  >
                    {t("Ví", "Wallet")}
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}

        {booking.status === "CANCELLED" && (
          <div
            style={{
              marginTop: "8px",
              padding: "8px 12px",
              background: "rgba(255, 77, 79, 0.12)",
              border: "1px solid rgba(255, 120, 117, 0.5)",
              borderRadius: "6px",
              fontSize: "12px",
              color: "#ff9c8f",
            }}
          >
            <strong>{t("⚠️ Lý do hủy:", "⚠️ Cancellation reason:")}</strong>{" "}
            {(() => {
              const cancelLog = (booking as any).statusLogs?.find(
                (log: any) =>
                  log.newStatus === "CANCELLED" ||
                  log.new_status === "CANCELLED"
              );
              return (
                cancelLog?.changeReason ||
                (booking as any).cancelReason ||
                t("Đơn đặt lịch đã bị hủy bởi hệ thống", "This booking was cancelled by the system")
              );
            })()}
          </div>
        )}
      </div>
    </div>

      <Modal
        rootClassName="vf-dark-modal"
        title={t("Thanh toán cọc bằng Ví", "Pay Deposit with Wallet")}
        open={isWalletModalOpen}
        onCancel={() => {
          setIsWalletModalOpen(false);
          setWalletOtp("");
        }}
        onOk={async () => {
          if (!walletOtp || walletOtp.length !== 6) {
            message.error(t("Vui lòng nhập mã OTP 6 số", "Please enter the 6-digit OTP code"));
            return;
          }
          try {
            setIsPaying(true);
            setPayingMethod("WALLET");
            await bookingService.payDepositWithWallet(booking.id, walletOtp);
            message.success(t("Thanh toán cọc bằng Ví thành công!", "Deposit paid with Wallet successfully!"));
            setIsWalletModalOpen(false);
            setWalletOtp("");
            queryClient.invalidateQueries({ queryKey: ["customerBookings"] });
            queryClient.invalidateQueries({ queryKey: ["customerBookingsPaged"] });
            queryClient.invalidateQueries({ queryKey: ["myBookings"] });
          } catch (error: any) {
            console.error(error);
            const msg = error?.response?.data?.message || t("Có lỗi khi kết nối thanh toán", "An error occurred while connecting to the payment gateway");
            message.error(msg);
          } finally {
            setIsPaying(false);
            setPayingMethod(null);
          }
        }}
        confirmLoading={isPaying && payingMethod === "WALLET"}
        okText={t("Xác nhận", "Confirm")}
        cancelText={t("Hủy", "Cancel")}
      >
        <p className="mb-4">
          {t("Bạn đang thanh toán số tiền cọc ", "You are paying the deposit of ")}<b>{formatVnd(Math.round(Number(booking.depositAmount || (booking as any).deposit_amount || Number(booking.totalAmount || 0) * 0.3)))}</b>{t(" bằng ví khách hàng.", " using your customer wallet.")}
        </p>
        <Divider className="my-2" />
        <div className="flex flex-col gap-2">
            <label className="text-sm font-semibold">{t("Xác thực OTP (gửi về email của bạn):", "OTP verification (sent to your email):")}</label>
            <Space>
                <Input 
                    placeholder={t("Nhập mã OTP 6 số", "Enter 6-digit OTP")} 
                    maxLength={6} 
                    value={walletOtp} 
                    onChange={(e) => setWalletOtp(e.target.value.replace(/[^\d]/g, ''))}
                    style={{ width: 160 }}
                />
                <Button 
                    type="default" 
                    onClick={async () => {
                        try {
                            setIsSendingOtp(true);
                            await walletService.sendPaymentOtp();
                            message.success(t("Mã OTP đã được gửi đến email của bạn!", "The OTP code has been sent to your email!"));
                        } catch (error: any) {
                            message.error(error?.response?.data?.message || t("Lỗi khi gửi mã OTP!", "Failed to send the OTP code!"));
                        } finally {
                            setIsSendingOtp(false);
                        }
                    }} 
                    loading={isSendingOtp}
                >
                    {t("Gửi mã OTP", "Send OTP")}
                </Button>
            </Space>
        </div>
      </Modal>
    </>
  );
}

