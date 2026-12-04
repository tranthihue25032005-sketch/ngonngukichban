import { useState, useEffect } from "react";
import { Card, Button, Tag, Divider, Input, message, Rate, Spin, Empty, Modal, Avatar } from "antd";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import { ArrowLeftOutlined } from "@ant-design/icons";
import ReviewModal from "../../components/customer/history/ReviewModal";
import { useLanguage } from "../../contexts/LanguageContext";
import { reviewService } from "../../services/review.service";
import { formatVnd, calculateBookingDiscountAndTotal } from "../../lib/helper";
import { bookingService } from "../../services/booking.service";
import { paymentService } from "../../services/payment.service";
import { walletService } from "../../services/wallet.service";
import {
  BOOKING_STATUS_LABEL,
  BOOKING_STATUS_COLOR,
  PAYMENT_STATUS_LABEL,
  PAYMENT_STATUS_COLOR,
} from "../../lib/constants";

export default function BookingDetailPage() {
  const { id } = useParams<{ id: string }>();
  const bookingId = Number(id);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { t } = useLanguage();
  const [isConfirmCancelVisible, setIsConfirmCancelVisible] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [isReviewVisible, setIsReviewVisible] = useState(false);
  const [payingMethod, setPayingMethod] = useState<"VNPAY" | "ZALOPAY" | "WALLET" | null>(null);
  const [isOtpModalVisible, setIsOtpModalVisible] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const { TextArea } = Input;

  // Fetch full detail
  const { data: detailData, isLoading, error } = useQuery({
    queryKey: ["myBookingDetail", bookingId],
    queryFn: () => bookingService.getMyBookingDetail(bookingId),
    enabled: !!bookingId,
  });

  const fullBooking = detailData;

  const location = useLocation();
  
  // Kiểm tra query parameter ?action=review
  useEffect(() => {
    const searchParams = new URLSearchParams(location.search);
    if (searchParams.get("action") === "review" && fullBooking && fullBooking.status === "COMPLETED") {
      setIsReviewVisible(true);
    }
  }, [location.search, fullBooking]);
  const confirmProposalMutation = useMutation({
    mutationFn: () => bookingService.confirmBookingProposal(fullBooking.id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["myBookingDetail", bookingId] });
      queryClient.invalidateQueries({ queryKey: ["myBookings"] });
    },
    onError: (err: any) => {
      message.error(err?.response?.data?.message || t("Lỗi xác nhận thay đổi", "Failed to confirm the change"));
    },
  });

  const rejectProposalMutation = useMutation({
    mutationFn: () => bookingService.rejectBookingProposal(fullBooking.id, "Khách hàng từ chối thay đổi"),
    onSuccess: () => {
      message.success(t("Đã từ chối thay đổi lịch hẹn!", "You have declined the appointment change!"));
      queryClient.invalidateQueries({ queryKey: ["myBookingDetail", bookingId] });
      queryClient.invalidateQueries({ queryKey: ["myBookings"] });
    },
    onError: (err: any) => {
      message.error(err?.response?.data?.message || t("Lỗi từ chối thay đổi", "Failed to decline the change"));
    },
  });

  const { data: reviews, refetch: refetchReview } = useQuery({
    queryKey: ["review", bookingId],
    queryFn: () => reviewService.getReviewsByBookingId(bookingId),
    enabled: !!fullBooking && fullBooking.status === "COMPLETED",
  });

  const cancelMutation = useMutation({
    mutationFn: () => {
      const fullReason = `[Khách hủy] ${cancelReason.trim() || "Khách hàng tự hủy trên web/app"
        }`;
      return bookingService.cancelBooking(fullBooking?.id || 0, fullReason);
    },
    onSuccess: () => {
      setIsConfirmCancelVisible(false);
      message.success(t("Đã hủy lịch thành công!", "Booking cancelled successfully!"));
      queryClient.invalidateQueries({ queryKey: ["customerBookings"] });
      queryClient.invalidateQueries({ queryKey: ["myBookingDetail", bookingId] });
      queryClient.invalidateQueries({ queryKey: ["myBookings"] });
      queryClient.invalidateQueries({ queryKey: ["myNotifications"] });
    },
    onError: (err) => {
      console.error("Cancel booking error:", err);
      message.error(t("Có lỗi xảy ra khi hủy lịch. Vui lòng thử lại!", "An error occurred while cancelling. Please try again!"));
    },
  });

  const [isPaying, setIsPaying] = useState(false);

  if (isLoading) {
    return <div style={{ display: 'flex', justifyContent: 'center', marginTop: '100px' }}><Spin size="large" /></div>;
  }

  if (!fullBooking) {
    return <div style={{ display: 'flex', justifyContent: 'center', marginTop: '100px' }}><Empty description={t("Không tìm thấy lịch hẹn", "Booking not found")} /></div>;
  }

  // Extract involved barbers from logs
  const involvedBarberIds = new Set<number>();
  if (fullBooking.barberId || (fullBooking as any).barber_id) {
    involvedBarberIds.add(fullBooking.barberId || (fullBooking as any).barber_id);
  }

  const allInvolvedBarberIds = Array.from(involvedBarberIds);
  const reviewedBarberIds = reviews ? reviews.map((r: any) => r.barberId || r.barber_id) : [];
  const canReviewMore = allInvolvedBarberIds.length > reviewedBarberIds.length;

  const formatDate = (dateStr: string) => {
    if (!dateStr) return "";
    const [y, m, d] = dateStr.split("-");
    return `${d}/${m}/${y}`;
  };

  const isCancelable =
    fullBooking.status !== "CANCELLED" &&
    fullBooking.status !== "COMPLETED" &&
    fullBooking.status !== "NO_SHOW" &&
    fullBooking.status !== "CHECKED_IN" &&
    fullBooking.status !== "IN_PROGRESS" &&
    (fullBooking.status === "PENDING_CONFIRMATION" ||
      fullBooking.status === "CONFIRMED" ||
      (fullBooking.status as any) === "PENDING");

  const deposit =
    fullBooking.depositAmount || (fullBooking as any).deposit_amount || 0;
  const paymentMethod =
    (fullBooking as any).paymentMethod || (fullBooking as any).payment_method;

  // Mutation Hủy lịch
  const handleCancelClick = () => {
    setIsConfirmCancelVisible(true);
  };

  const confirmCancel = () => {
    cancelMutation.mutate();
  };

  const isWaitingDeposit =
    fullBooking.paymentStatus === "WAITING_DEPOSIT" &&
    (fullBooking.status === "PENDING_CONFIRMATION" || fullBooking.status === "CONFIRMED");

  const handleContinuePayment = async (method: "VNPAY" | "ZALOPAY" | "WALLET" = "VNPAY") => {
    const depositAmount = Number(
      fullBooking.depositAmount ||
      (fullBooking as any).deposit_amount ||
      Number(fullBooking.totalAmount || 0) * 0.3
    );
    const amount = Math.round(depositAmount > 0 ? depositAmount : Number(fullBooking.totalAmount || 0));
    const bookingCode = fullBooking.bookingCode || (fullBooking as any).booking_code;

    if (method === "WALLET") {
      Modal.confirm({
        title: t('Xác nhận thanh toán bằng Ví', 'Confirm Wallet Payment'),
        content: t(`Bạn có chắc chắn muốn thanh toán cọc ${formatVnd(amount)} bằng số dư Ví không?`, `Are you sure you want to pay the ${formatVnd(amount)} deposit using your Wallet balance?`),
        okText: t('Đồng ý', 'Agree'),
        cancelText: t('Hủy', 'Cancel'),
        onOk: async () => {
          try {
            await walletService.sendPaymentOtp();
            message.success(t("Đã gửi mã OTP đến email của bạn", "The OTP code has been sent to your email"));
            setIsOtpModalVisible(true);
          } catch (error: any) {
            console.error(error);
            const msg = error?.response?.data?.message || t("Có lỗi khi gửi OTP", "An error occurred while sending the OTP");
            message.error(msg);
          }
        }
      });
      return;
    }

    try {
      setIsPaying(true);
      setPayingMethod(method);

      if (method === "ZALOPAY") {
        const started = await paymentService.payWithZaloPay({
          amount,
          bookingCode,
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

  const handleVerifyOtp = async () => {
    if (!otpCode || otpCode.length !== 6) {
      return message.error(t("Vui lòng nhập mã OTP 6 chữ số", "Please enter the 6-digit OTP code"));
    }
    try {
      setIsPaying(true);
      setPayingMethod("WALLET");
      await bookingService.payDepositWithWallet(fullBooking.id, otpCode);
      message.success(t("Thanh toán cọc bằng Ví thành công!", "Deposit paid with Wallet successfully!"));
      setIsOtpModalVisible(false);
      setOtpCode("");
      queryClient.invalidateQueries({ queryKey: ["customerBookings"] });
      queryClient.invalidateQueries({ queryKey: ["customerBookingsPaged"] });
      queryClient.invalidateQueries({ queryKey: ["myBookings"] });
      queryClient.invalidateQueries({ queryKey: ["myBookingDetail", fullBooking.id.toString()] });
    } catch (error: any) {
      console.error(error);
      const msg = error?.response?.data?.message || t("Có lỗi khi xác thực OTP hoặc thanh toán", "An error occurred while verifying the OTP or processing the payment");
      message.error(msg);
    } finally {
      setIsPaying(false);
      setPayingMethod(null);
    }
  };

  const isCompleted = fullBooking.status === "COMPLETED";
  const { originalPrice, computedDiscount: rawDiscount, finalPrice, depositAmount } = calculateBookingDiscountAndTotal(fullBooking);
  const amountToPay = Math.max(0, finalPrice - depositAmount);
  const paidAmount = isCompleted ? amountToPay : 0;
  const remainingAmount = Math.max(0, amountToPay - paidAmount);

  const bookingCode =
    fullBooking.bookingCode || (fullBooking as any).booking_code || "";
  const startTime =
    fullBooking.startTime || (fullBooking as any).start_time || "";
  const bookingDate =
    fullBooking.bookingDate || (fullBooking as any).booking_date || "";

  const barberNameDisplay =
    fullBooking.barberName ||
    fullBooking.barber?.employee?.user?.fullName ||
    t("Thợ cắt tóc", "Barber");

  const serviceNamesList =
    fullBooking.serviceNames ||
    fullBooking.bookingServices
      ?.map((s: any) => s.service?.serviceName || s.service?.name || s.serviceDetails?.name || s.name || "")
      .filter(Boolean) ||
    fullBooking.services
      ?.map((s: any) => s.serviceName || s.name || s.service?.name || s.serviceDetails?.name || "") || [];

  const serviceNamesDisplay =
    serviceNamesList.length > 0 ? serviceNamesList : [t("Dịch vụ cắt tóc", "Haircut service")];

  const bookingStatusEn: Record<string, string> = {
    PENDING_CONFIRMATION: "Pending confirmation",
    CONFIRMED: "Confirmed",
    CHECKED_IN: "Checked in",
    IN_PROGRESS: "In progress",
    COMPLETED: "Completed",
    CANCELLED: "Cancelled",
    NO_SHOW: "No-show",
  };
  const paymentStatusEn: Record<string, string> = {
    UNPAID: "Unpaid",
    WAITING_DEPOSIT: "Awaiting deposit",
    DEPOSITED: "Deposit paid",
    PARTIAL: "Partially paid",
    PAID: "Paid",
    CUSTOMER_NOT_PAID: "Customer unpaid / On account",
    REFUNDING: "Refunding",
    REFUNDED: "Refunded",
  };

  const methodLabel =
    deposit > 0 && (!paymentMethod || paymentMethod === "CASH")
      ? t("Chuyển khoản", "Bank transfer")
      : paymentMethod === "VIETQR"
        ? "VietQR"
        : paymentMethod === "MOMO"
          ? "MoMo"
          : paymentMethod === "ZALOPAY"
            ? "ZaloPay"
            : paymentMethod === "VNPAY"
              ? "VNPay"
              : paymentMethod === "WALLET"
                ? t("Ví", "Wallet")
                : paymentMethod === "BANK_TRANSFER"
                  ? t("Chuyển khoản", "Bank transfer")
                  : t("Tiền mặt", "Cash");

  return (
    <>
      {isReviewVisible && (
        <ReviewModal
          visible={isReviewVisible}
          onClose={() => setIsReviewVisible(false)}
          booking={fullBooking}
          allInvolvedBarberIds={allInvolvedBarberIds}
          reviewedBarberIds={reviewedBarberIds}
          onSuccess={() => {
            setIsReviewVisible(false);
            refetchReview();
          }}
        />
      )}
      <div className="container" style={{ padding: "120px 20px 60px", maxWidth: "800px", margin: "0 auto" }}>
        <Button
          icon={<ArrowLeftOutlined />}
          onClick={() => navigate('/user/history')}
          style={{
            marginBottom: "24px",
            borderRadius: "20px",
            padding: "0 20px",
            height: "40px",
            fontWeight: 500,
            fontSize: "15px",
            display: "inline-flex",
            alignItems: "center",
            boxShadow: "0 2px 8px rgba(0,0,0,0.08)",
            border: "1px solid #f3f4f6",
            color: "#374151",
            background: "#ffffff",
            transition: "all 0.3s"
          }}
          onMouseEnter={(e) => {
            (e.currentTarget as HTMLButtonElement).style.transform = "translateX(-4px)";
            (e.currentTarget as HTMLButtonElement).style.boxShadow = "0 4px 12px rgba(0,0,0,0.12)";
          }}
          onMouseLeave={(e) => {
            (e.currentTarget as HTMLButtonElement).style.transform = "translateX(0)";
            (e.currentTarget as HTMLButtonElement).style.boxShadow = "0 2px 8px rgba(0,0,0,0.08)";
          }}
        >
          {t("Quay lại danh sách", "Back to list")}
        </Button>
        <Card title={<span style={{ fontSize: "20px" }}>{t("Chi tiết lịch hẹn", "Booking Details")}</span>} bordered={false} className="shadow-sm" style={{ borderRadius: "12px", overflow: "hidden" }}>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "12px",
              marginTop: "16px",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <span style={{ color: "#6b7280" }}>{t("Mã lịch hẹn:", "Booking code:")}</span>
              <span style={{ fontWeight: 700 }}>{bookingCode}</span>
            </div>

            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <span style={{ color: "#6b7280" }}>{t("Trạng thái:", "Status:")}</span>
              <Tag color={BOOKING_STATUS_COLOR[fullBooking.status] || "default"}>
                {t(BOOKING_STATUS_LABEL[fullBooking.status] || fullBooking.status, bookingStatusEn[fullBooking.status] || fullBooking.status)}
              </Tag>
            </div>

            {fullBooking.status === "CANCELLED" && (
              <div
                style={{
                  marginTop: "12px",
                  padding: "10px 14px",
                  background: "#fff1f0",
                  border: "1px solid #ffa39e",
                  borderRadius: "8px",
                  color: "#a8071a",
                  fontSize: "13px",
                  lineHeight: "1.5",
                }}
              >
                <strong>{t("⚠️ Lý do hủy:", "⚠️ Cancellation reason:")}</strong>{" "}
                {(() => {
                  const cancelLog = fullBooking.statusLogs?.find(
                    (log: any) =>
                      log.newStatus === "CANCELLED" ||
                      log.new_status === "CANCELLED"
                  );
                  return (
                    cancelLog?.changeReason ||
                    (fullBooking as any).cancelReason ||
                    t("Đơn đặt lịch đã bị hủy bởi hệ thống", "This booking was cancelled by the system")
                  );
                })()}
              </div>
            )}

            {((fullBooking as any).proposalStatus === "PENDING_CONFIRMATION" || (fullBooking as any).proposal_status === "PENDING_CONFIRMATION") && (() => {
              const pType = (fullBooking as any).proposalType || (fullBooking as any).proposal_type;
              const pData = (fullBooking as any).proposalData || (fullBooking as any).proposal_data || {};
              return (
                <div
                  style={{
                    marginTop: "12px",
                    padding: "12px 16px",
                    background: "#eff6ff",
                    border: "1px solid #93c5fd",
                    borderRadius: "8px",
                    color: "#1e40af",
                    fontSize: "13px",
                    lineHeight: "1.6",
                  }}
                >
                  <div style={{ fontWeight: 600, marginBottom: "4px" }}>
                    {t("🔔 YÊU CẦU XÁC NHẬN THAY ĐỔI LỊCH HẸN", "🔔 BOOKING CHANGE CONFIRMATION REQUEST")}
                  </div>
                  {pType === "BARBER" && (
                    <div>
                      {t("Salon đề xuất đổi thợ phụ trách lịch hẹn của bạn sang: ", "The salon proposes changing the barber for your appointment to: ")}<strong>{pData.pending_barber_name || t(`Thợ ID ${pData.pending_barber_id}`, `Barber ID ${pData.pending_barber_id}`)}</strong>.
                      {pData.reason && <div>{t("Lý do: ", "Reason: ")}<em>{pData.reason}</em></div>}
                    </div>
                  )}
                  {pType === "RESCHEDULE" && (
                    <div>
                      {t("Salon đề xuất dời lịch hẹn của bạn sang: ", "The salon proposes rescheduling your appointment to: ")}<strong>{t("Khung giờ ", "Time slot ")}{pData.pending_start_time?.slice(0, 5)}{t(" ngày ", " on ")}{pData.pending_date}</strong>.
                      {pData.reason && <div>{t("Lý do: ", "Reason: ")}<em>{pData.reason}</em></div>}
                    </div>
                  )}
                  <div style={{ display: "flex", gap: "8px", marginTop: "10px" }}>
                    <Button
                      type="primary"
                      size="small"
                      style={{ background: "#2563eb", fontWeight: 600 }}
                      loading={confirmProposalMutation.isPending}
                      onClick={() => confirmProposalMutation.mutate()}
                    >
                      {t("Đồng ý thay đổi", "Accept change")}
                    </Button>
                    <Button
                      danger
                      size="small"
                      loading={rejectProposalMutation.isPending}
                      onClick={() => rejectProposalMutation.mutate()}
                    >
                      {t("Từ chối", "Decline")}
                    </Button>
                  </div>
                </div>
              );
            })()}

            <Divider style={{ margin: "8px 0" }} />

            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <span style={{ color: "#6b7280" }}>{t("Thời gian:", "Time:")}</span>
              <span style={{ fontWeight: 500 }}>
                {startTime.slice(0, 5)} - {formatDate(bookingDate)}
              </span>
            </div>

            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <span style={{ color: "#6b7280" }}>Barber:</span>
              <span style={{ fontWeight: 500 }}>{barberNameDisplay}</span>
            </div>

            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-start",
              }}
            >
              <span style={{ color: "#6b7280", minWidth: "80px" }}>{t("Dịch vụ:", "Services:")}</span>
              <div style={{ textAlign: "right" }}>
                {serviceNamesDisplay.map((s, idx) => (
                  <div key={idx} style={{ fontWeight: 500, marginBottom: "4px" }}>
                    {s}
                  </div>
                ))}
              </div>
            </div>

            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginTop: "12px",
              }}
            >
              <span style={{ color: "#6b7280" }}>{t("Tổng thời gian dự kiến:", "Estimated total duration:")}</span>
              <span style={{ fontWeight: 500 }}>
                {fullBooking.totalDuration || (fullBooking as any).total_duration || 0}{" "}
                {t("phút", "min")}
              </span>
            </div>

            <Divider style={{ margin: "16px 0" }} />

            <h4
              style={{ fontSize: "15px", marginBottom: "12px", color: "#374151" }}
            >
              {t("Chi tiết thanh toán", "Payment Details")}
            </h4>
            <div
              style={{
                border: "1px solid #e5e7eb",
                borderRadius: "8px",
                overflow: "hidden",
              }}
            >
              <table
                style={{
                  width: "100%",
                  borderCollapse: "collapse",
                  fontSize: "14px",
                }}
              >
                <tbody>
                  <tr>
                    <td
                      style={{
                        padding: "10px 12px",
                        borderBottom: "1px solid #e5e7eb",
                        width: "50%",
                        color: "#4b5563",
                      }}
                    >
                      {t("Voucher sử dụng", "Voucher applied")}
                    </td>
                    <td
                      style={{
                        padding: "10px 12px",
                        borderBottom: "1px solid #e5e7eb",
                        textAlign: "right",
                        fontWeight: 500,
                      }}
                    >
                      {fullBooking.voucher
                        ? `${fullBooking.voucher.code || ""} ${fullBooking.voucher.name ? `(${fullBooking.voucher.name})` : ""
                          }`.trim() || `Voucher #${fullBooking.voucherId || (fullBooking as any).voucher_id}`
                        : fullBooking.voucherId || (fullBooking as any).voucher_id
                          ? `Voucher #${fullBooking.voucherId || (fullBooking as any).voucher_id}`
                          : t("Không", "None")}
                    </td>
                  </tr>
                  <tr>
                    <td
                      style={{
                        padding: "10px 12px",
                        borderBottom: "1px solid #e5e7eb",
                        color: "#4b5563",
                      }}
                    >
                      {t("Tạm tính (Giá gốc)", "Subtotal (Original price)")}
                    </td>
                    <td
                      style={{
                        padding: "10px 12px",
                        borderBottom: "1px solid #e5e7eb",
                        textAlign: "right",
                        fontWeight: 500,
                      }}
                    >
                      {formatVnd(originalPrice)}
                    </td>
                  </tr>
                  <tr>
                    <td
                      style={{
                        padding: "10px 12px",
                        borderBottom: "1px solid #e5e7eb",
                        color: "#4b5563",
                      }}
                    >
                      {t("Số tiền được giảm", "Discount")}
                    </td>
                    <td
                      style={{
                        padding: "10px 12px",
                        borderBottom: "1px solid #e5e7eb",
                        textAlign: "right",
                        fontWeight: 500,
                        color: "#16a34a",
                      }}
                    >
                      {rawDiscount > 0 ? `- ${formatVnd(rawDiscount)}` : formatVnd(0)}
                    </td>
                  </tr>

                  {deposit > 0 && (
                    <tr>
                      <td
                        style={{
                          padding: "10px 12px",
                          borderBottom: "1px solid #e5e7eb",
                          color: "#4b5563",
                        }}
                      >
                        {t("Số tiền cọc (yêu cầu)", "Deposit (required)")}
                      </td>
                      <td
                        style={{
                          padding: "10px 12px",
                          borderBottom: "1px solid #e5e7eb",
                          textAlign: "right",
                          fontWeight: 500,
                          color: "#b91c1c",
                        }}
                      >
                        {formatVnd(deposit)}
                      </td>
                    </tr>
                  )}
                  <tr>
                    <td
                      style={{
                        padding: "10px 12px",
                        borderBottom: "1px solid #e5e7eb",
                        color: "#4b5563",
                      }}
                    >
                      {t("Phương thức thanh toán", "Payment method")}
                    </td>
                    <td
                      style={{
                        padding: "10px 12px",
                        borderBottom: "1px solid #e5e7eb",
                        textAlign: "right",
                        fontWeight: 500,
                      }}
                    >
                      {methodLabel}
                    </td>
                  </tr>
                  <tr>
                    <td
                      style={{
                        padding: "10px 12px",
                        borderBottom: "1px solid #e5e7eb",
                        color: "#4b5563",
                      }}
                    >
                      {t("Trạng thái thanh toán", "Payment status")}
                    </td>
                    <td
                      style={{
                        padding: "10px 12px",
                        borderBottom: "1px solid #e5e7eb",
                        textAlign: "right",
                      }}
                    >
                      <Tag
                        style={{ margin: 0 }}
                        color={
                          fullBooking.status === "COMPLETED" ||
                            fullBooking.paymentStatus === "PAID"
                            ? "green"
                            : PAYMENT_STATUS_COLOR[fullBooking.paymentStatus] ||
                            "default"
                        }
                      >
                        {fullBooking.status === "COMPLETED"
                          ? t("Đã thanh toán", "Paid")
                          : fullBooking.paymentStatus === "PAID"
                            ? t("Đã thanh toán cọc", "Deposit paid")
                            : fullBooking.paymentStatus === "UNPAID" &&
                              (paymentMethod === "CASH" || deposit === 0)
                              ? t("Chưa thanh toán", "Unpaid")
                              : t(PAYMENT_STATUS_LABEL[fullBooking.paymentStatus], paymentStatusEn[fullBooking.paymentStatus]) ||
                              fullBooking.paymentStatus}
                      </Tag>
                    </td>
                  </tr>
                  {fullBooking.status === "CANCELLED" &&
                    ((fullBooking as any).refund_amount > 0 ||
                      (fullBooking.paymentStatus === "PAID" && deposit > 0)) && (
                      <tr>
                        <td
                          style={{
                            padding: "10px 12px",
                            borderBottom: "1px solid #e5e7eb",
                            color: "#4b5563",
                          }}
                        >
                          {t("Số tiền hoàn lại", "Refund amount")}
                        </td>
                        <td
                          style={{
                            padding: "10px 12px",
                            borderBottom: "1px solid #e5e7eb",
                            textAlign: "right",
                            fontWeight: 500,
                            color: "#16a34a",
                          }}
                        >
                          {formatVnd(
                            (fullBooking as any).refund_amount || deposit
                          )}
                        </td>
                      </tr>
                    )}

                  <tr>
                    <td
                      style={{
                        padding: "10px 12px",
                        borderBottom: "1px solid #e5e7eb",
                        color: "#4b5563",
                        fontWeight: 600,
                      }}
                    >
                      {t("Tổng tiền phải trả", "Total payable")}
                    </td>
                    <td
                      style={{
                        padding: "10px 12px",
                        borderBottom: "1px solid #e5e7eb",
                        textAlign: "right",
                        fontWeight: 700,
                        color: "#c8a97e",
                      }}
                    >
                      {formatVnd(Math.max(0, finalPrice - depositAmount))}
                    </td>
                  </tr>
                  <tr>
                    <td
                      style={{
                        padding: "10px 12px",
                        borderBottom: "1px solid #e5e7eb",
                        color: "#4b5563",
                        fontWeight: 600,
                      }}
                    >
                      {t("Số tiền đã thanh toán", "Amount paid")}
                    </td>
                    <td
                      style={{
                        padding: "10px 12px",
                        borderBottom: "1px solid #e5e7eb",
                        textAlign: "right",
                        fontWeight: 700,
                        color: "#C8A97E",
                        fontSize: "15px",
                      }}
                    >
                      {formatVnd(paidAmount)}
                    </td>
                  </tr>
                  {fullBooking.status !== "COMPLETED" &&
                    fullBooking.status !== "CANCELLED" && (
                      <tr>
                        <td
                          style={{
                            padding: "10px 12px",
                            color: "#b91c1c",
                            fontWeight: 600,
                          }}
                        >
                          {t("Còn lại cần thanh toán", "Remaining balance")}
                        </td>
                        <td
                          style={{
                            padding: "10px 12px",
                            textAlign: "right",
                            fontWeight: 700,
                            color: "#b91c1c",
                            fontSize: "15px",
                          }}
                        >
                          {formatVnd(remainingAmount)}
                        </td>
                      </tr>
                    )}
                </tbody>
              </table>
            </div>

            {isWaitingDeposit && (
              <div style={{ marginTop: "24px", display: "flex", flexDirection: "column", gap: "12px" }}>
                <div style={{ fontWeight: 600, fontSize: "15px", color: "#374151" }}>{t("Tiếp tục thanh toán qua:", "Continue payment with:")}</div>
                <div style={{ display: "flex", gap: "12px" }}>
                  <Button
                    type="primary"
                    danger
                    loading={isPaying && payingMethod === "VNPAY"}
                    disabled={isPaying && payingMethod !== "VNPAY"}
                    onClick={() => handleContinuePayment("VNPAY")}
                    style={{ flex: 1, borderRadius: "8px", fontWeight: 600, height: "42px" }}
                    size="large"
                  >
                    VNPay
                  </Button>
                  <Button
                    type="primary"
                    loading={isPaying && payingMethod === "ZALOPAY"}
                    disabled={isPaying && payingMethod !== "ZALOPAY"}
                    onClick={() => handleContinuePayment("ZALOPAY")}
                    style={{ flex: 1, borderRadius: "8px", fontWeight: 600, height: "42px", backgroundColor: "#0068FF", borderColor: "#0068FF" }}
                    size="large"
                  >
                    ZaloPay
                  </Button>
                  <Button
                    type="primary"
                    loading={isPaying && payingMethod === "WALLET"}
                    disabled={isPaying && payingMethod !== "WALLET"}
                    onClick={() => handleContinuePayment("WALLET")}
                    style={{ flex: 1, borderRadius: "8px", fontWeight: 600, height: "42px", backgroundColor: "#52c41a", borderColor: "#52c41a" }}
                    size="large"
                  >
                    {t("Ví", "Wallet")}
                  </Button>
                </div>
              </div>
            )}

            {isCancelable && (
              <div style={{ marginTop: "12px", display: "flex", gap: "12px" }}>
                <Button
                  danger
                  onClick={handleCancelClick}
                  style={{ flex: 1, borderRadius: "8px", fontWeight: 600 }}
                  size="large"
                >
                  {t("Hủy lịch hẹn", "Cancel Booking")}
                </Button>
              </div>
            )}

            {fullBooking.status === "COMPLETED" && (
              <div
                style={{
                  marginTop: "16px",
                  padding: "16px",
                  background: "#fdfbf7",
                  borderRadius: "8px",
                  border: "1px solid #f0e6d2",
                }}
              >
                <h3
                  style={{
                    margin: "0 0 12px 0",
                    fontSize: "16px",
                    color: "#C8A97E",
                  }}
                >
                  {t("Đánh giá dịch vụ", "Service Review")}
                </h3>
                {reviews && reviews.length > 0 ? (
                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: "12px",
                    }}
                  >
                    {reviews.map((r: any, idx: number) => (
                      <div
                        key={idx}
                        style={{
                          background: "#fff",
                          padding: "20px",
                          borderRadius: "12px",
                          border: "1px solid #e8e8e8",
                          marginBottom: "16px",
                          boxShadow: "0 4px 12px rgba(0,0,0,0.03)"
                        }}
                      >
                        {/* Header: Barber & Service Info */}
                        <div style={{ display: "flex", flexWrap: "wrap", gap: "24px", marginBottom: "16px", paddingBottom: "16px", borderBottom: "1px dashed #eee" }}>

                          {/* Barber Rating */}
                          <div style={{ display: "flex", alignItems: "flex-start", gap: "12px", flex: "1 1 200px" }}>
                            <Avatar size={40} src={fullBooking.barber?.employee?.user?.avatarUrl || r.barber?.avatarUrl || "https://placehold.co/100x100/111/c8a97e?text=B"} style={{ border: "2px solid #C8A97E", flexShrink: 0 }} />
                            <div>
                              <div style={{ fontSize: "14px", color: "#333", fontWeight: 700, marginBottom: "4px" }}>{t("Thợ cắt:", "Barber:")} {barberNameDisplay}</div>
                              <Rate disabled defaultValue={r.barberRating || r.barber_rating} style={{ color: "#C8A97E", fontSize: "14px" }} />
                            </div>
                          </div>

                          {/* Service Rating */}
                          <div style={{ display: "flex", flexWrap: "wrap", gap: "16px", flex: "1 1 200px", flexDirection: "column" }}>
                            {r.serviceReviews && r.serviceReviews.length > 0 ? (
                              r.serviceReviews.map((sr: any, sIdx: number) => (
                                <div key={sIdx} style={{ display: "flex", alignItems: "flex-start", gap: "12px" }}>
                                  <div style={{ width: "40px", height: "40px", borderRadius: "50%", background: "#f9f9f9", display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid #ddd", flexShrink: 0 }}>
                                    <span className="icon icon-icon-1-6" style={{ color: "#C8A97E", fontSize: "20px" }}></span>
                                  </div>
                                  <div>
                                    <div style={{ fontSize: "14px", color: "#333", fontWeight: 700, marginBottom: "4px" }}>
                                      {sr.bookingService?.service?.name || t("Đánh giá dịch vụ", "Service Review")}
                                    </div>
                                    <Rate disabled defaultValue={sr.rating} style={{ color: "#C8A97E", fontSize: "14px" }} />
                                  </div>
                                </div>
                              ))
                            ) : (
                              <div style={{ display: "flex", alignItems: "flex-start", gap: "12px" }}>
                                <div style={{ width: "40px", height: "40px", borderRadius: "50%", background: "#f9f9f9", display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid #ddd", flexShrink: 0 }}>
                                  <span className="icon icon-icon-1-6" style={{ color: "#C8A97E", fontSize: "20px" }}></span>
                                </div>
                                <div>
                                  <div style={{ fontSize: "14px", color: "#333", fontWeight: 700, marginBottom: "4px" }}>{t("Đánh giá dịch vụ", "Service Review")}</div>
                                  <Rate disabled defaultValue={r.service_rating || 5} style={{ color: "#C8A97E", fontSize: "14px" }} />
                                </div>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Comment Section */}
                        {r.comment && (
                          <div style={{ background: "#fcfaf5", padding: "16px", borderRadius: "8px", borderLeft: "4px solid #C8A97E", marginBottom: "16px" }}>
                            <p style={{ margin: 0, fontSize: "15px", color: "#444", lineHeight: "1.6", fontStyle: "italic" }}>"{r.comment}"</p>
                          </div>
                        )}

                        {/* Image Section */}
                        {(r.imageUrl || r.image_url) && (
                          <div style={{ marginTop: "8px" }}>
                            <div style={{ width: "120px", height: "120px", borderRadius: "8px", overflow: "hidden", border: "1px solid #eee", boxShadow: "0 2px 8px rgba(0,0,0,0.05)" }}>
                              <img
                                src={r.imageUrl || r.image_url}
                                alt="Review image"
                                style={{ width: "100%", height: "100%", objectFit: "cover", transition: "transform 0.3s" }}
                                onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.1)'}
                                onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}
                              />
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                    {canReviewMore && (
                      <Button
                        type="dashed"
                        onClick={() => setIsReviewVisible(true)}
                        style={{
                          marginTop: "8px",
                          color: "#C8A97E",
                          borderColor: "#C8A97E",
                        }}
                      >
                        {t("Đánh giá thêm", "Add another review")}
                      </Button>
                    )}
                  </div>
                ) : (
                  <div>
                    <p
                      style={{
                        margin: "0 0 12px 0",
                        fontSize: "14px",
                        color: "#666",
                      }}
                    >
                      {t("Bạn chưa đánh giá lịch hẹn này. Hãy chia sẻ cảm nhận của bạn nhé!", "You haven't reviewed this booking yet. Share your experience with us!")}
                    </p>
                    <Button
                      type="primary"
                      onClick={() => setIsReviewVisible(true)}
                      style={{ background: "#C8A97E", borderColor: "#C8A97E" }}
                    >
                      {t("Đánh giá ngay", "Review Now")}
                    </Button>
                  </div>
                )}
              </div>
            )}
          </div>
        </Card>
      </div>

      {/* Modal Xác nhận hủy */}
      <Modal
        title={t("Xác nhận hủy lịch", "Confirm Cancellation")}
        open={isConfirmCancelVisible}
        zIndex={1050}
        onCancel={() => setIsConfirmCancelVisible(false)}
        footer={[
          <Button key="back" onClick={() => setIsConfirmCancelVisible(false)}>
            {t("Không, giữ lịch", "No, keep my booking")}
          </Button>,
          <Button
            key="submit"
            danger
            type="primary"
            loading={cancelMutation.isPending}
            onClick={confirmCancel}
          >
            {t("Đồng ý hủy", "Yes, cancel")}
          </Button>,
        ]}
        centered
      >
        <p style={{ fontSize: "15px", marginBottom: "16px" }}>
          {t("Bạn có chắc chắn muốn hủy lịch hẹn ", "Are you sure you want to cancel booking ")}<b>{bookingCode}</b>{t(" không?", "?")}
        </p>

        <div style={{ marginBottom: "16px" }}>
          <div
            style={{ marginBottom: "8px", fontWeight: 500, color: "#334155" }}
          >
            {t("Lý do hủy (không bắt buộc):", "Cancellation reason (optional):")}
          </div>
          <TextArea
            rows={3}
            placeholder={t("Vui lòng cho chúng tôi biết lý do bạn hủy lịch...", "Please let us know why you are cancelling...")}
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
            style={{ borderRadius: "8px" }}
          />
        </div>

        {(() => {
          let expectedRefund = 0;
          let hoursDiff = 0;
          let isEligible = false;
          let canRefund = false;

          if (
            deposit > 0 &&
            (fullBooking.paymentStatus === "PAID" ||
              fullBooking.paymentStatus === "DEPOSITED" ||
              (fullBooking.paymentStatus as string) === "COMPLETED" ||
              (fullBooking.status as string) === "COMPLETED")
          ) {
            canRefund = true;
            const bookingDateObj = new Date(`${fullBooking.bookingDate}T${fullBooking.startTime}`);
            const nowObj = new Date();
            hoursDiff = (bookingDateObj.getTime() - nowObj.getTime()) / (1000 * 60 * 60);
            if (hoursDiff >= 24) {
              expectedRefund = deposit;
              isEligible = true;
            }
          }

          if (!canRefund) return null;

          return (
            <div
              style={{
                background: "#fff1f0",
                border: "1px solid #ffa39e",
                padding: "12px",
                borderRadius: "8px",
              }}
            >
              <p
                style={{ color: "#cf1322", fontWeight: 600, margin: "0 0 8px 0" }}
              >
                {t("Chính sách hoàn cọc (theo quy định của hệ thống):", "Deposit refund policy (as per system regulations):")}
              </p>
              <ul
                style={{
                  color: "#cf1322",
                  margin: "0 0 8px 0",
                  paddingLeft: "20px",
                  fontSize: "13px",
                }}
              >
                <li>
                  <b>{t("Hủy trước ≥ 24 giờ:", "Cancelled ≥ 24 hours in advance:")}</b> {t("Hoàn 100% tiền cọc", "100% deposit refund")}
                </li>
                <li>
                  <b>{t("Hủy trong vòng < 24 giờ:", "Cancelled within < 24 hours:")}</b> {t("Không hoàn cọc", "No deposit refund")}
                </li>
              </ul>
              
              <div style={{ 
                marginTop: "12px", 
                paddingTop: "12px", 
                borderTop: "1px dashed #ffa39e",
                display: "flex",
                flexDirection: "column",
                gap: "4px"
              }}>
                <div style={{ display: "flex", justifyContent: "space-between", color: "#cf1322", fontSize: "13px" }}>
                  <span>{t("Thời gian còn lại đến lịch hẹn:", "Time remaining until appointment:")}</span>
                  <b>{hoursDiff > 0 ? t(`${Math.floor(hoursDiff)} giờ`, `${Math.floor(hoursDiff)} hours`) : t("Đã quá hạn", "Overdue")}</b>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", color: "#cf1322", fontSize: "14px", fontWeight: "bold" }}>
                  <span>{t("Số tiền cọc dự kiến hoàn về ví:", "Expected deposit refund to wallet:")}</span>
                  <span style={{ fontSize: "16px" }}>{formatVnd(expectedRefund)}</span>
                </div>
                {!isEligible && (
                  <p style={{ fontSize: "12px", color: "#cf1322", margin: "4px 0 0 0", fontStyle: "italic" }}>
                    {t("* Lịch hẹn của bạn được hủy quá sát giờ (< 24h) nên sẽ không được hoàn cọc theo quy định.", "* Your appointment is being cancelled too close to the start time (< 24h), so the deposit is non-refundable per policy.")}
                  </p>
                )}
                {isEligible && (
                  <p style={{ fontSize: "12px", color: "#cf1322", margin: "4px 0 0 0", fontStyle: "italic" }}>
                    {t("* Số tiền ", "* The amount of ")}{formatVnd(expectedRefund)}{t(" sẽ được hoàn tự động vào Ví của bạn sau khi hủy thành công.", " will be automatically refunded to your Wallet after the cancellation.")}
                  </p>
                )}
              </div>
            </div>
          );
        })()}
      </Modal>

      <Modal
        title={t("Xác thực OTP Thanh Toán Ví", "Wallet Payment OTP Verification")}
        open={isOtpModalVisible}
        onCancel={() => {
          setIsOtpModalVisible(false);
          setOtpCode("");
        }}
        onOk={handleVerifyOtp}
        confirmLoading={isPaying}
        okText={t("Xác nhận", "Confirm")}
        cancelText={t("Hủy", "Cancel")}
        okButtonProps={{ disabled: otpCode.length !== 6 }}
      >
        <div style={{ padding: "12px 0", textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center" }}>
          <p style={{ marginBottom: "16px", color: "#666" }}>
            {t("Vui lòng nhập mã OTP 6 chữ số đã được gửi đến email của bạn để xác nhận thanh toán cọc.", "Please enter the 6-digit OTP code sent to your email to confirm the deposit payment.")}
          </p>
          <Input
            size="large"
            placeholder={t("Nhập mã OTP (6 số)", "Enter OTP (6 digits)")}
            value={otpCode}
            onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
            style={{ width: "200px", textAlign: "center", fontSize: "18px", letterSpacing: "4px", margin: "0 auto" }}
            maxLength={6}
          />
          <div style={{ marginTop: "16px" }}>
            <a
              href="#"
              onClick={async (e) => {
                e.preventDefault();
                try {
                  await walletService.sendPaymentOtp();
                  message.success(t("Đã gửi lại mã OTP đến email của bạn", "The OTP code has been resent to your email"));
                } catch (error: any) {
                  message.error(error?.response?.data?.message || t("Có lỗi khi gửi lại OTP", "An error occurred while resending the OTP"));
                }
              }}
              style={{ color: "#1890ff", fontSize: "14px", textDecoration: "underline" }}
            >
              {t("Gửi lại mã OTP", "Resend OTP")}
            </a>
          </div>
        </div>
      </Modal>
    </>
  );
}
