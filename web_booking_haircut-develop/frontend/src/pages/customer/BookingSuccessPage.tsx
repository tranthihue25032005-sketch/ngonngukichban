import { Link, useSearchParams } from "react-router-dom";
import { useLanguage } from "../../contexts/LanguageContext";

export default function BookingSuccessPage() {
  const [params] = useSearchParams();
  const { t } = useLanguage();
  const code = params.get("code") ?? "BK000000";

  return (
    <>
      <div className="bs-success-wrap">
        <div className="bs-success-card">
          <div className="bs-success-icon" aria-hidden>✓</div>
          <h1 className="bs-success-title" style={{ fontSize: "28px", marginBottom: "16px" }}>{t("Gửi yêu cầu đặt lịch thành công!", "Booking request sent successfully!")}</h1>
          
          <div style={{ color: "#4b5563", fontSize: "15px", lineHeight: "1.6", marginBottom: "32px", padding: "0 10px", textAlign: "center" }}>
            <p style={{ margin: "0 0 12px 0" }}>
              {t("Cảm ơn bạn đã lựa chọn ", "Thank you for choosing ")}<strong style={{ color: "#1f2937" }}>Vintage Fade Barber</strong>.
            </p>
            <p style={{ margin: "0 0 12px 0" }}>
              {t("Yêu cầu đặt lịch của bạn đã được tiếp nhận và đang ở trạng thái ", "Your booking request has been received and is currently ")}<span style={{ color: "#b45309", fontWeight: 600, padding: "4px 10px", background: "#fef3c7", borderRadius: "6px", display: "inline-block", marginTop: "4px" }}>{t("Chờ xác nhận", "Pending confirmation")}</span>
            </p>
            <p style={{ margin: "0 0 12px 0" }}>
              {t("Thông tin chi tiết đã được gửi đến email của bạn. Cửa hàng sẽ kiểm tra và xác nhận lịch hẹn trong thời gian sớm nhất.", "The details have been sent to your email. The shop will review and confirm your appointment as soon as possible.")}
            </p>
            <p style={{ margin: "0 0 16px 0" }}>
              {t("Bạn có thể theo dõi trạng thái tại mục ", "You can track the status under ")}<Link to="/user/history" style={{ color: "#C8A97E", fontWeight: 600, textDecoration: "none" }}>{t("Lịch sử đặt lịch", "Booking History")}</Link>.
            </p>
            
            <div style={{ marginTop: "24px", padding: "16px", background: "#f9fafb", borderRadius: "12px", border: "1px dashed #d1d5db", color: "#4b5563", fontSize: "13.5px", textAlign: "left", display: "flex", gap: "12px", alignItems: "flex-start" }}>
              <div style={{ fontSize: "20px" }}>⚠️</div>
              <div style={{ lineHeight: "1.5" }}>
                <strong style={{ color: "#1f2937" }}>{t("Lưu ý:", "Please note:")}</strong> {t("Việc gửi yêu cầu đặt lịch thành công không đồng nghĩa với việc lịch hẹn đã được xác nhận. Chúng tôi sẽ gửi thông báo ngay khi lịch hẹn của bạn được xác nhận hoặc có bất kỳ thay đổi nào.", "Submitting a booking request does not mean your appointment is confirmed. We will notify you as soon as it is confirmed or if anything changes.")}
              </div>
            </div>
          </div>

          <div className="bs-success-code">
            <p className="bs-success-code-label">{t("Mã booking của bạn", "Your booking code")}</p>
            <div className="bs-success-code-value">{code}</div>
          </div>

          <div className="bs-success-actions">
            <Link to="/user/history" className="bs-success-btn-primary">
              {t("Xem lịch sử đặt lịch", "View booking history")}
            </Link>
            <Link to="/services" className="bs-success-btn-secondary">
              {t("Đặt dịch vụ khác", "Book another service")}
            </Link>
          </div>
        </div>
      </div>
    </>
  );
}