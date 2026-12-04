import { useEffect } from "react";
import { Link } from "react-router-dom";
import { useBookingNavigation } from "../../hooks/useBookingNavigation";
import Atelier3DScene from "../../components/customer/Atelier3DScene";
import { useLanguage } from "../../contexts/LanguageContext";
import ReviewsShowcase from "../../components/customer/ReviewsShowcase";

export default function ContactPage() {
  const { t } = useLanguage();
  const handleBookingClick = useBookingNavigation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="vf-subpage-root vf-subpage-contact">
      <Atelier3DScene variant="contact" />

      <div className="vf-subpage-content">
        {/* Editorial 3D Hero */}
        <section className="vf-subpage-hero">
          <div className="vf-subpage-container">
            <div className="vf-subpage-hero-inner">
              <div className="vf-3d-eyebrow">{t("LIÊN HỆ · VINTAGE FADE HÀ NỘI", "CONTACT · VINTAGE FADE HANOI")}</div>
              <h1 className="vf-3d-headline">
                {t("Ghé Thăm", "Visit")}
                <br />
                <em>{t("Vintage Fade Cầu Giấy", "Vintage Fade Cau Giay")}</em>
              </h1>
              <p className="vf-3d-lead">
                {t("Liên hệ đặt lịch ưu tiên, tư vấn kiểu tóc hoặc ghé trực tiếp không gian Vintage Fade Barber tại trung tâm quận Cầu Giấy, Hà Nội.", "Get in touch for priority bookings, hairstyle advice, or simply drop by Vintage Fade Barber in the heart of Cau Giay District, Hanoi.")}
              </p>
              <div className="vf-3d-actions">
                <a
                  href="/booking"
                  onClick={handleBookingClick}
                  className="vf-3d-primary-btn"
                >
                  <span>{t("Đặt lịch hẹn ngay", "Book Your Appointment")}</span>
                  <i className="ti-arrow-right" />
                </a>
                <a href="tel:0989123999" className="vf-3d-ghost-link">
                  <span>{t("Gọi 0989 123 999", "Call 0989 123 999")}</span>
                  <i className="ti-mobile" />
                </a>
              </div>
              <div className="vf-subpage-hero-meta">
                <div className="vf-subpage-hero-chip">
                  <strong>08:30 – 20:00</strong> {t("Mở cửa tất cả các ngày", "Open every day")}
                </div>
                <div className="vf-subpage-hero-chip">
                  <strong>{t("Miễn phí", "Free")}</strong> {t("Tư vấn & gửi xe rộng rãi", "Consultation & spacious parking")}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Thông tin liên hệ & Bản đồ trên nền 3D */}
        <div className="vf-subpage-body">
          <div className="vf-subpage-container">
            <div className="vf-contact-cards">
              <div className="vf-glass-panel vf-contact-card">
                <div className="vf-contact-icon">
                  <i className="ti-location-pin" />
                </div>
                <h3>{t("Địa Chỉ Salon", "Salon Address")}</h3>
                <p>{t("125 Cầu Giấy, Phường Quan Hoa, Quận Cầu Giấy, Hà Nội", "125 Cau Giay, Quan Hoa Ward, Cau Giay District, Hanoi")}</p>
                <a
                  href="https://www.google.com/maps/search/?api=1&query=125+Cầu+Giấy,+Hà+Nội,+Việt+Nam"
                  target="_blank"
                  rel="noreferrer"
                  className="vf-3d-ghost-link"
                  style={{ marginTop: "14px", fontSize: "11.5px" }}
                >
                  <span>{t("Chỉ đường Google Maps", "Get Directions on Google Maps")}</span>
                  <i className="ti-arrow-top-right" />
                </a>
              </div>

              <div className="vf-glass-panel vf-contact-card">
                <div className="vf-contact-icon">
                  <i className="ti-mobile" />
                </div>
                <h3>{t("Hotline Đặt Lịch", "Booking Hotline")}</h3>
                <p>
                  <a
                    href="tel:0989123999"
                    style={{
                      color: "#dfc08f",
                      fontSize: "20px",
                      fontWeight: 700,
                      letterSpacing: "0.8px",
                    }}
                  >
                    0989 123 999
                  </a>
                </p>
                <p style={{ marginTop: "8px", fontSize: "13px", color: "rgba(255,255,255,0.6)" }}>
                  {t("Tư vấn trực tiếp 08:30 – 20:00 (Thứ 2 – Chủ Nhật)", "Live support 08:30 – 20:00 (Monday – Sunday)")}
                </p>
              </div>

              <div className="vf-glass-panel vf-contact-card">
                <div className="vf-contact-icon">
                  <i className="ti-email" />
                </div>
                <h3>{t("Email & Hợp Tác", "Email & Partnerships")}</h3>
                <p>
                  <a href="mailto:vintagefade@barber.com" style={{ color: "#dfc08f" }}>
                    vintagefade@barber.com
                  </a>
                </p>
                <p style={{ marginTop: "8px", fontSize: "13px", color: "rgba(255,255,255,0.6)" }}>
                  {t("Phản hồi nhanh chóng mọi yêu cầu tư vấn & sự kiện", "Quick replies to all consultation & event inquiries")}
                </p>
              </div>
            </div>

            <ReviewsShowcase compact />

            {/* Bản đồ vị trí đóng khung vàng đồng */}
            <div className="vf-glass-panel" style={{ padding: "28px 28px 30px" }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: "16px",
                  marginBottom: "22px",
                }}
              >
                <div>
                  <div className="vf-section-kicker">{t("BẢN ĐỒ CHỈ ĐƯỜNG", "DIRECTIONS MAP")}</div>
                  <h2 className="vf-section-heading" style={{ marginBottom: 0 }}>
                    {t("Vị Trí", "Find")} <em>Vintage Fade Barber</em>
                  </h2>
                </div>
                <Link to="/services" className="vf-3d-ghost-link">
                  <span>{t("Xem dịch vụ trước khi ghé", "Browse Services Before You Visit")}</span>
                  <i className="ti-arrow-top-right" />
                </Link>
              </div>

              <div className="vf-contact-map-frame">
                <iframe
                  src="https://www.google.com/maps?q=125+Cầu+Giấy,+Hà+Nội,+Việt+Nam&output=embed"
                  allowFullScreen={false}
                  aria-hidden="false"
                  tabIndex={0}
                  title={t("Bản đồ Vintage Fade Barber - 125 Cầu Giấy, Hà Nội", "Vintage Fade Barber map - 125 Cau Giay, Hanoi")}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
