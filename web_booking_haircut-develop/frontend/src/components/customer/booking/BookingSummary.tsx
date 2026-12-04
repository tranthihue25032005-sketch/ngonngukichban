import { useState, useRef } from "react";
import { App, Radio, Modal, Input } from "antd";
import { useNavigate } from "react-router-dom";
import { useQueryClient, useQuery } from "@tanstack/react-query";
import { useBooking } from "../../../contexts/useBooking";
import { useCreateBooking } from "../../../hooks/useBookingQueries";
import { validateCustomerInfo, formatVnd } from "../../../lib/helper";
import axiosClient from "../../../api/axiosClient";
import { walletService } from "../../../services/wallet.service";
import SummaryIcon from "./SummaryIcon";
import { useLanguage } from "../../../contexts/LanguageContext";

const formatDateLabel = (date: string): string => {
  // YYYY-MM-DD → dd/MM/yyyy
  const [y, m, d] = date.split("-");
  if (!y || !m || !d) return "--/--/----";
  return `${d}/${m}/${y}`;
};

// Bảng tóm tắt thông tin đặt lịch và nút xác nhận
export default function BookingSummary() {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const { message } = App.useApp();
  const queryClient = useQueryClient();
  const booking = useBooking();

  const v = validateCustomerInfo(booking.customer);
  const createBooking = useCreateBooking();
  const [depositMethod, setDepositMethod] = useState<"VNPAY" | "ZALOPAY" | "WALLET">("VNPAY");
  const [isPaymentMethodModalOpen, setIsPaymentMethodModalOpen] = useState(false);
  const [isOtpModalOpen, setIsOtpModalOpen] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const otpCodeRef = useRef(""); // Ref để tránh stale closure trong Modal.onOk
  const [isSendingOtp, setIsSendingOtp] = useState(false);

  // Lấy thông tin ví
  const { data: walletData } = useQuery({
    queryKey: ["myWallet"],
    queryFn: async () => {
      const res = await axiosClient.get("/wallet/my-wallet");
      return res.data.data;
    },
    enabled: isPaymentMethodModalOpen, // Chỉ gọi khi mở modal
  });

  const hasServices = booking.selectedServiceIds.length > 0;
  const hasDate = booking.selectedDate !== "";
  const hasTime = booking.selectedTime !== "";
  const hasBarber = booking.selectedBarber !== null;
  const customerOk = v.isValid;
  const isReady =
    hasServices &&
    hasDate &&
    hasTime &&
    hasBarber &&
    customerOk &&
    !createBooking.isPending;

  const executeBooking = (walletOtp?: string) => {
    console.log('[executeBooking] walletOtp param:', walletOtp, 'depositMethod:', depositMethod);
    // Tính endTime = startTime + totalDuration (minutes)
    const [sh, sm] = booking.selectedTime.split(":").map(Number);
    const endMins = (sh ?? 0) * 60 + (sm ?? 0) + booking.totalDuration;
    const endTime = `${String(Math.floor(endMins / 60)).padStart(2, "0")}:${String(endMins % 60).padStart(2, "0")}`;

    createBooking.mutate(
      {
        barberId: booking.selectedBarber?.id ?? null,
        serviceIds: booking.selectedServiceIds,
        bookingDate: booking.selectedDate,
        startTime: booking.selectedTime,
        endTime,
        note: booking.note || undefined,
        voucherId: booking.selectedVoucher?.id ?? null,
        paymentMethod: booking.depositAmount > 0 ? depositMethod : booking.paymentMethod,
        totalDuration: booking.totalDuration,
        totalAmount: booking.totalAmount,
        discountAmount: booking.discountAmount,
        finalAmount: booking.finalAmount,
        depositAmount: booking.depositAmount,
        customerName: booking.customer.fullName,
        customerPhone: booking.customer.phone,
        customerEmail: booking.customer.email,
        ...(walletOtp ? { walletOtp } : {}),
      },
      {
        onSuccess: async (res: any) => {
          queryClient.invalidateQueries({ queryKey: ["customerBookings"] });
          queryClient.invalidateQueries({ queryKey: ["availableSlots"] });
          
          if (depositMethod === "WALLET") {
            // Booking tạo xong, ví đã bị trừ (backend xử lý), về trang success
            setIsPaymentMethodModalOpen(false);
            setIsOtpModalOpen(false);
            setOtpCode("");
            navigate(`/booking/success?code=${res.bookingCode}`);
            return;
          }
          
          if (booking.paymentMethod === "VNPAY" || (res.depositAmount && res.depositAmount > 0)) {
            try {
              const amountToPay = res.depositAmount > 0 ? res.depositAmount : res.totalAmount;
              if (amountToPay > 0) {
                const method = res.depositAmount > 0 ? depositMethod : "VNPAY";
                if (method === "ZALOPAY") {
                  message.info(t("Đang mở cổng thanh toán ZaloPay...", "Opening the ZaloPay payment gateway..."));
                  const { paymentService } = await import("../../../services/payment.service");
                  const started = await paymentService.payWithZaloPay({
                    amount: amountToPay,
                    bookingCode: res.bookingCode,
                  });
                  if (started) return;
                } else {
                  message.info(t("Đang chuyển hướng sang VNPay...", "Redirecting to VNPay..."));
                  const { paymentService } = await import("../../../services/payment.service");
                  const vnpUrl = await paymentService.createPaymentUrl({
                    amount: amountToPay,
                    bookingCode: res.bookingCode
                  });
                  if (vnpUrl) {
                    window.location.href = vnpUrl;
                    return;
                  }
                }
              }
            } catch (error) {
              console.error("Lỗi khi tạo payment URL:", error);
              message.error(t("Có lỗi khi kết nối cổng thanh toán, vui lòng thanh toán sau.", "There was a problem connecting to the payment gateway. Please pay later."));
              return; 
            }
          }

          navigate(`/booking/success?code=${res.bookingCode}`);
        },
        onError: (err: any) => {
          const msg = err?.response?.data?.message || err.message || "";
          if (/slot|409|trùng|booked/i.test(msg)) {
            message.error(
              t("Khung giờ vừa có người đặt. Vui lòng chọn khung giờ khác.", "This time slot was just booked by someone else. Please choose another time slot."),
            );
            queryClient.invalidateQueries({ queryKey: ["availableSlots"] });
            booking.setSelectedTime("");
          } else {
            message.error(msg || t("Đặt lịch thất bại, vui lòng thử lại", "Booking failed. Please try again."));
          }
        },
      },
    );
  };

  const handleSubmit = () => {
    if (!customerOk) {
      message.error(t("Vui lòng nhập đầy đủ và chính xác thông tin cá nhân (Họ tên, SĐT).", "Please enter your personal details completely and correctly (full name, phone number)."));
      const el = document.getElementById("booking-step-customer");
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
        const input = el.querySelector('input');
        if (input) input.focus();
      }
      return;
    }
    if (!hasServices) {
      message.error(t("Vui lòng chọn ít nhất 1 dịch vụ.", "Please select at least 1 service."));
      document.getElementById("booking-step-services")?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    if (!hasDate) {
      message.error(t("Vui lòng chọn ngày cắt.", "Please choose a date for your haircut."));
      document.getElementById("booking-step-date")?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    if (!hasTime) {
      message.error(t("Vui lòng chọn khung giờ cắt.", "Please choose a time slot for your haircut."));
      document.getElementById("booking-step-time")?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    if (!hasBarber) {
      message.error(t("Vui lòng chọn thợ cắt (hoặc chọn 'Chọn thợ ngẫu nhiên').", "Please choose a barber (or choose 'Random pick')."));
      document.getElementById("booking-step-barber")?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }

    if (booking.depositAmount > 0) {
      setIsPaymentMethodModalOpen(true);
    } else {
      executeBooking();
    }
  };

  // Xử lý khi bấm "Xác nhận thanh toán" trên modal chọn phương thức
  const handleConfirmPaymentMethod = async () => {
    if (depositMethod === "WALLET") {
      // WALLET: gửi OTP trước, chưa đặt lịch
      try {
        setIsSendingOtp(true);
        await walletService.sendPaymentOtp();
        message.success(t("Đã gửi mã OTP đến email của bạn", "The OTP code has been sent to your email"));
        setIsPaymentMethodModalOpen(false);
        setIsOtpModalOpen(true);
      } catch (error: any) {
        const msg = error?.response?.data?.message || t("Có lỗi khi gửi OTP", "Something went wrong while sending the OTP");
        message.error(msg);
      } finally {
        setIsSendingOtp(false);
      }
    } else {
      // VNPay / ZaloPay: đặt lịch ngay
      executeBooking();
    }
  };

  // Sau khi nhập OTP đúng → đặt lịch thật sự
  const handleVerifyOtpAndBook = async () => {
    const currentOtp = otpCodeRef.current || otpCode; // Ưu tiên ref để tránh stale closure
    console.log('[OTP] otpCode state:', otpCode, '| otpCodeRef:', otpCodeRef.current, '| using:', currentOtp);
    if (!currentOtp || currentOtp.length !== 6) {
      return message.error(t("Vui lòng nhập mã OTP 6 chữ số", "Please enter the 6-digit OTP code"));
    }
    // Truyền OTP vào request createBooking để backend xác thực
    console.log('[OTP] calling executeBooking with otp:', currentOtp);
    executeBooking(currentOtp);
  };

  return (
    <>

      <div className="bs-wrap">
        <div className="bs-header">
          <h3 className="bs-header-title">{t("Tóm tắt đặt lịch", "Booking Summary")}</h3>
        </div>

        <div className="bs-body">
          <InfoRow
            icon={<SummaryIcon kind="user" />}
            label="Barber"
            value={booking.isRandomBarber ? t("Thợ ngẫu nhiên", "Random barber") : booking.selectedBarber?.fullName}
            emptyText={t("Chưa chọn barber", "No barber selected")}
          />
          <InfoRow
            icon={<SummaryIcon kind="clock" />}
            label={t("Thời gian", "Time")}
            value={
              (booking.selectedTime && booking.selectedDate) 
                ? `${booking.selectedTime} - ${formatDateLabel(booking.selectedDate)}` 
                : undefined
            }
            emptyText="--:-- - --/--/----"
          />
          <div className="bs-divider" />
          <ServicesList />
          <div className="bs-divider" />
          <Pricing />
        </div>

      {booking.depositAmount > 0 ? (
        <>
          <Footer
            totalLabel={t("Số tiền cần đặt cọc trước", "Deposit due now")}
            total={booking.depositAmount}
            isReady={isReady}
            isSubmitting={createBooking.isPending}
            onSubmit={handleSubmit}
            hasVoucher={!!booking.selectedVoucher}
          />
        </>
      ) : (
        <Footer
          totalLabel={t("Tổng thanh toán", "Total")}
          total={booking.totalAmount}
          isReady={isReady}
          isSubmitting={createBooking.isPending}
          onSubmit={handleSubmit}
          hasVoucher={!!booking.selectedVoucher}
        />
      )}
      </div>

        <Modal
          title={t("Chọn phương thức thanh toán cọc", "Choose a deposit payment method")}
          open={isPaymentMethodModalOpen}
          onCancel={() => !createBooking.isPending && setIsPaymentMethodModalOpen(false)}
          okText={createBooking.isPending ? t("Đang xử lý...", "Processing...") : t("Xác nhận thanh toán", "Confirm payment")}
          cancelText={t("Hủy", "Cancel")}
          onOk={handleConfirmPaymentMethod}
          okButtonProps={{ disabled: createBooking.isPending || isSendingOtp, loading: isSendingOtp }}
          cancelButtonProps={{ disabled: createBooking.isPending || isSendingOtp }}
        >
          <div style={{ marginTop: "16px", marginBottom: "16px" }}>
            <div style={{ fontWeight: 600, marginBottom: "12px" }}>{t("Chọn cổng thanh toán cọc:", "Choose a deposit payment gateway:")}</div>
            <Radio.Group 
              value={depositMethod} 
              onChange={(e) => setDepositMethod(e.target.value)}
              style={{ display: "flex", flexDirection: "column", gap: "16px" }}
            >
              <Radio value="VNPAY" style={{ display: "flex", alignItems: "center" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                  <div style={{ width: "32px", display: "flex", justifyContent: "center" }}>
                    <img src="https://vinadesign.vn/uploads/images/2023/05/vnpay-logo-vinadesign-25-12-57-55.jpg" alt="VNPay" style={{ height: "24px", objectFit: "contain" }} />
                  </div>
                  <span>{t("Thanh toán qua VNPay", "Pay with VNPay")}</span>
                </div>
              </Radio>
              <Radio value="ZALOPAY" style={{ display: "flex", alignItems: "center" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                  <div style={{ width: "32px", display: "flex", justifyContent: "center" }}>
                    <img src="https://cdn.haitrieu.com/wp-content/uploads/2022/10/Logo-ZaloPay-Square.png" alt="ZaloPay" style={{ height: "24px", objectFit: "contain" }} />
                  </div>
                  <span>{t("Thanh toán qua ZaloPay", "Pay with ZaloPay")}</span>
                </div>
              </Radio>
              <Radio 
                value="WALLET" 
                style={{ display: "flex", alignItems: "center" }}
                disabled={!walletData || walletData.balance < booking.depositAmount}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                  <div style={{ width: "32px", display: "flex", justifyContent: "center" }}>
                    <i className="ti-wallet" style={{ fontSize: "24px", color: "#1890ff" }}></i>
                  </div>
                  <div>
                    <span>{t("Thanh toán bằng Ví của tôi", "Pay with My Wallet")}</span>
                    {walletData && (
                      <div style={{ fontSize: "12px", color: walletData.balance < booking.depositAmount ? "#ff4d4f" : "#52c41a" }}>
                        ({t("Số dư:", "Balance:")} {formatVnd(Number(walletData.balance))})
                        {walletData.balance < booking.depositAmount && t(" - Không đủ số dư", " - Insufficient balance")}
                      </div>
                    )}
                  </div>
                </div>
              </Radio>
            </Radio.Group>
          </div>
        </Modal>

        {/* Modal nhập OTP cho thanh toán Ví */}
        <Modal
          title={t("Xác thực OTP Thanh Toán Ví", "Wallet Payment OTP Verification")}
          open={isOtpModalOpen}
          onCancel={() => {
            if (!createBooking.isPending) {
              setIsOtpModalOpen(false);
              setOtpCode("");
            }
          }}
          onOk={handleVerifyOtpAndBook}
          confirmLoading={createBooking.isPending}
          okText={t("Xác nhận & Đặt lịch", "Confirm & Book")}
          cancelText={t("Hủy", "Cancel")}
          okButtonProps={{ disabled: otpCode.length !== 6 }}
        >
          <div style={{ padding: "12px 0", textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center" }}>
            <p style={{ marginBottom: "16px", color: "#555" }}>
              {t("Vui lòng nhập mã OTP 6 chữ số đã gửi đến email của bạn để xác nhận đặt lịch bằng Ví.", "Please enter the 6-digit OTP code sent to your email to confirm your booking with your Wallet.")}
            </p>
            <Input
              size="large"
              placeholder={t("Nhập mã OTP (6 số)", "Enter OTP code (6 digits)")}
              value={otpCode}
              onChange={(e) => {
                const val = e.target.value.replace(/\D/g, '').slice(0, 6);
                setOtpCode(val);
                otpCodeRef.current = val; // Sync ref nhất định không bị stale closure
              }}
              style={{ width: "200px", textAlign: "center", fontSize: "18px", letterSpacing: "4px", margin: "0 auto" }}
              maxLength={6}
            />
            <div style={{ marginTop: "12px" }}>
              <a
                href="#"
                onClick={async (e) => {
                  e.preventDefault();
                  try {
                    setIsSendingOtp(true);
                    await walletService.sendPaymentOtp();
                    message.success(t("Đã gửi lại mã OTP đến email của bạn", "The OTP code has been resent to your email"));
                    setOtpCode("");
                    otpCodeRef.current = "";
                  } catch (err: any) {
                    message.error(err?.response?.data?.message || t("Lỗi khi gửi lại OTP", "Failed to resend the OTP"));
                  } finally {
                    setIsSendingOtp(false);
                  }
                }}
                style={{ fontSize: "13px", color: "#1890ff" }}
              >
                {isSendingOtp ? t("Đang gửi...", "Sending...") : t("Gửi lại mã OTP", "Resend OTP code")}
              </a>
            </div>
          </div>
        </Modal>
    </>
  );
}

function InfoRow({
  icon,
  label,
  value,
  emptyText,
}: {
  icon: React.ReactNode;
  label: string;
  value?: string;
  emptyText: string;
}) {
  const display = value ?? emptyText;
  const isEmpty = !value;
  return (
    <div className="bs-row">
      <div className="bs-row-icon">{icon}</div>
      <div className="bs-row-content">
        <p className="bs-row-label">{label}</p>
        <p className={`bs-row-value${isEmpty ? " is-empty" : ""}`}>{display}</p>
      </div>
    </div>
  );
}

function ServicesList() {
  const { t } = useLanguage();
  const { selectedServices, totalDuration, hasSpaServices } = useBooking();
  if (selectedServices.length === 0) {
    return (
      <div>
        <p className="bs-services-label">{t("Dịch vụ", "Services")}</p>
        <p className="bs-empty-services">{t("Chưa chọn dịch vụ nào.", "No services selected yet.")}</p>
      </div>
    );
  }
  return (
    <div>
      <p className="bs-services-label">{t("Dịch vụ", "Services")}</p>
      <div className="bs-services-list">
        {selectedServices.map((s) => (
          <div key={s.id} className="bs-service-item">
            <span className="bs-service-name">{s.name}</span>
            <span className="bs-service-price">{formatVnd(s.price)}</span>
          </div>
        ))}
      </div>
      <p className="bs-duration">
        {t("Tổng thời gian dự kiến:", "Estimated total time:")}{" "}
        <span className="bs-duration-value">{totalDuration} {t("phút", "min")}</span>
      </p>
      {hasSpaServices && (
        <div style={{ fontSize: "12px", color: "#6b7280", marginTop: "8px", fontStyle: "italic", lineHeight: "1.4" }}>
          {t("* Lưu ý: Thời gian của các dịch vụ SPA/Gội đầu sẽ không tính vào thời gian chiếm dụng ghế của thợ cắt tóc, vì sẽ được nhân viên SPA phụ trách riêng.", "* Note: SPA/shampoo service time is not counted toward the barber's chair time, as it is handled separately by our SPA staff.")}
        </div>
      )}
    </div>
  );
}

function Pricing() {
  const { t } = useLanguage();
  const {
    totalAmount,
    discountAmount,
    finalAmount,
    depositAmount,
    selectedVoucher,
  } = useBooking();

  return (
    <div className="bs-pricing">
      <PriceLine label={t("Tạm tính", "Subtotal")} value={formatVnd(totalAmount)} />
      {selectedVoucher && (
        <PriceLine
          label={t(`Giảm giá (${selectedVoucher.code})`, `Discount (${selectedVoucher.code})`)}
          value={`-${formatVnd(discountAmount)}`}
          variant="green"
        />
      )}
      {depositAmount > 0 ? (
        <PriceLine label={t("Đặt cọc (30%)", "Deposit (30%)")} value={formatVnd(depositAmount)} variant="gold" />
      ) : (
        <PriceLine label={t("Đặt cọc", "Deposit")} value={t("Không yêu cầu", "Not required")} variant="muted" />
      )}
      {depositAmount > 0 && depositAmount < finalAmount && (
        <PriceLine
          label={t("Thanh toán tại salon", "Pay at the salon")}
          value={formatVnd(finalAmount - depositAmount)}
        />
      )}
      {totalAmount >= 200000 && (
        <div style={{ fontSize: "12px", color: "#ef4444", marginTop: "12px", fontStyle: "italic", textAlign: "right", borderTop: "1px dashed #e5e7eb", paddingTop: "8px" }}>
          {t("* Yêu cầu đặt cọc 30% với tổng đơn từ 200.000đ trở lên", "* A 30% deposit is required for orders of 200.000đ or more")}
        </div>
      )}
    </div>
  );
}

function PriceLine({
  label,
  value,
  variant,
}: {
  label: string;
  value: string;
  variant?: "green" | "gold" | "muted";
}) {
  const valueClass =
    variant === "green"
      ? "bs-price-value--green"
      : variant === "gold"
        ? "bs-price-value--gold"
        : variant === "muted"
          ? "bs-price-value--muted"
          : "";

  return (
    <div className="bs-price-line">
      <span className="bs-price-label">{label}</span>
      <span className={`bs-price-value ${valueClass}`}>{value}</span>
    </div>
  );
}

function Footer({
  totalLabel,
  total,
  isReady,
  isSubmitting,
  onSubmit,
  hasVoucher,
}: {
  totalLabel: string;
  total: number;
  isReady: boolean;
  isSubmitting: boolean;
  onSubmit: () => void;
  hasVoucher?: boolean;
}) {
  const { t } = useLanguage();
  return (
    <div className="bs-footer">
      <div className="bs-total-row">
        <span className="bs-total-label">{totalLabel}</span>
        <span className="bs-total-value">{formatVnd(total)}</span>
      </div>
      {hasVoucher && (
        <div style={{ color: "#e74c3c", fontSize: "13px", textAlign: "center", marginBottom: "16px", fontStyle: "italic", fontWeight: 500 }}>
          {t("* Voucher sẽ được áp dụng khi thanh toán tại salon sau khi sử dụng xong dịch vụ", "* Your voucher will be applied when you pay at the salon after your service")}
        </div>
      )}
      <button
        type="button"
        className="bs-submit-btn"
        onClick={onSubmit}
        disabled={isSubmitting}
      >
        {isSubmitting ? t("Đang đặt lịch...", "Booking...") : t("Đặt lịch", "Book now")}
      </button>
      <p className="bs-terms">
        {t("Bằng việc nhấn \"Đặt lịch\", bạn đồng ý với", "By clicking \"Book now\", you agree to our")}{" "}
        <span className="bs-terms-link">{t("điều khoản dịch vụ", "terms of service")}</span>
      </p>
    </div>
  );
}