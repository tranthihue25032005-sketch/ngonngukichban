import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useServices } from "../../hooks/useService";
import { useServiceCategories } from "../../hooks/useServiceCategory";
import { formatVND } from "../../lib/helper";
import { useBookingNavigation } from "../../hooks/useBookingNavigation";
import Atelier3DScene from "../../components/customer/Atelier3DScene";
import { useLanguage } from "../../contexts/LanguageContext";
import ReviewsShowcase from "../../components/customer/ReviewsShowcase";

const getFallbackMenu = (t: (vi: string, en: string) => string) => [
  { id: 0, name: t("Cắt Master", "Master Cut"), price: 200000, duration_minutes: 60, description: t("Cắt chuyên sâu cùng Master Barber, gội xả & tạo kiểu sáp cao cấp", "In-depth cut with a Master Barber, rinse & premium wax styling") },
  { id: 0, name: t("Cắt Senior", "Senior Cut"), price: 120000, duration_minutes: 45, description: t("Cắt tạo form sắc nét từng chi tiết, tư vấn dáng đầu", "Sharp, detailed shaping with head-shape consultation") },
  { id: 0, name: t("Uốn tiêu chuẩn", "Standard Perm"), price: 349000, duration_minutes: 90, description: t("Uốn nếp Hàn Quốc tự nhiên, giữ nếp mềm mại dễ chăm", "Natural Korean-style waves that stay soft and easy to maintain") },
  { id: 0, name: t("Uốn cao cấp", "Premium Perm"), price: 499000, duration_minutes: 120, description: t("Thuốc uốn chính hãng cao cấp bảo vệ cấu trúc sợi tóc", "Authentic premium perm solution that protects hair fiber structure") },
  { id: 0, name: t("Nhuộm tiêu chuẩn", "Standard Color"), price: 299000, duration_minutes: 90, description: t("Bảng màu cơ bản bền đẹp, tôn da và ít hư tổn", "Classic long-lasting shades that flatter your skin tone with minimal damage") },
  { id: 0, name: t("Nhuộm thời trang", "Fashion Color"), price: 499000, duration_minutes: 120, description: t("Màu xu hướng cá tính kết hợp phục hồi dưỡng chất", "Bold trending colors combined with nourishing hair restoration") },
  { id: 0, name: t("Gội dưỡng sinh cổ vai gáy", "Wellness Wash with Neck & Shoulder Massage"), price: 99000, duration_minutes: 45, description: t("Thư giãn sâu thảo dược, giải tỏa căng thẳng vai gáy", "Deep herbal relaxation that relieves neck and shoulder tension") },
  { id: 0, name: t("Combo Cắt + Gội dưỡng sinh", "Cut + Wellness Wash Combo"), price: 129000, duration_minutes: 75, description: t("Gói chăm sóc toàn diện được khách hàng yêu thích nhất", "Our complete care package, a customer favorite") },
];

export default function PricingPage() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const handleBookingClick = useBookingNavigation();
  const { data: services = [], isLoading } = useServices({ status: "ACTIVE" });
  const { data: categories = [] } = useServiceCategories({ status: "ACTIVE" });
  const [activeCategoryId, setActiveCategoryId] = useState<number | "all">("all");

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const visibleServices =
    services.length > 0
      ? activeCategoryId === "all"
        ? services
        : services.filter((s) => s.category_id === activeCategoryId)
      : getFallbackMenu(t);

  const handleDirectBook = (serviceId: number) => {
    if (serviceId > 0) {
      navigate(`/booking?serviceId=${serviceId}`);
    } else {
      navigate("/booking");
    }
  };

  return (
    <div className="vf-subpage-root vf-subpage-pricing">
      <Atelier3DScene variant="pricing" />

      <div className="vf-subpage-content">
        {/* Editorial 3D Hero */}
        <section className="vf-subpage-hero">
          <div className="vf-subpage-container">
            <div className="vf-subpage-hero-inner">
              <div className="vf-3d-eyebrow">{t("NIÊM YẾT MINH BẠCH · BẢNG GIÁ", "TRANSPARENT PRICING · PRICE LIST")}</div>
              <h1 className="vf-3d-headline">
                {t("Bảng Giá", "Pricing")}
                <br />
                <em>{t("Chuẩn Đẳng Cấp", "Of Distinction")}</em>
              </h1>
              <p className="vf-3d-lead">
                {t("Mọi liệu trình đều niêm yết công khai, không phát sinh phụ phí — trọn vẹn tư vấn dáng mặt, gội xả thư giãn và tạo kiểu cao cấp.", "Every service is priced openly with no surcharges — including face-shape consultation, a relaxing rinse and premium styling.")}
              </p>
              <div className="vf-3d-actions">
                <a
                  href="/booking"
                  onClick={handleBookingClick}
                  className="vf-3d-primary-btn"
                >
                  <span>{t("Đặt lịch ngay", "Book Now")}</span>
                  <i className="ti-arrow-right" />
                </a>
                <Link to="/services" className="vf-3d-ghost-link">
                  <span>{t("Xem chi tiết dịch vụ", "View Service Details")}</span>
                  <i className="ti-arrow-top-right" />
                </Link>
              </div>
              <div className="vf-subpage-hero-meta">
                <div className="vf-subpage-hero-chip">
                  <strong>0đ</strong> {t("Phụ phí ẩn", "Hidden fees")}
                </div>
                <div className="vf-subpage-hero-chip">
                  <strong>{t("Trọn gói", "All-inclusive")}</strong> {t("Tư vấn & tạo kiểu", "Consultation & styling")}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Bảng giá tương tác + Menu hình ảnh đóng khung đồng */}
        <div className="vf-subpage-body">
          <div className="vf-subpage-container">
            {/* Bảng giá trực tuyến đồng bộ từ hệ thống */}
            <div className="vf-glass-panel" style={{ padding: "38px 36px", marginBottom: "42px" }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "flex-end",
                  flexWrap: "wrap",
                  gap: "16px",
                  marginBottom: "28px",
                }}
              >
                <div>
                  <div className="vf-section-kicker">{t("BẢNG GIÁ NIÊM YẾT", "PUBLISHED PRICE LIST")}</div>
                  <h2 className="vf-section-heading" style={{ marginBottom: 0 }}>
                    {t("Danh Mục", "Detailed")} <em>{t("Dịch Vụ Chi Tiết", "Service Menu")}</em>
                  </h2>
                </div>
                <span style={{ fontSize: "13px", color: "rgba(223, 192, 143, 0.8)" }}>
                  {t(`Hiển thị ${visibleServices.length} liệu trình`, `Showing ${visibleServices.length} ${visibleServices.length === 1 ? "treatment" : "treatments"}`)}
                </span>
              </div>

              {services.length > 0 && categories.length > 0 && (
                <div className="vf-pricing-tabs">
                  <button
                    type="button"
                    className={`vf-pricing-tab${activeCategoryId === "all" ? " is-active" : ""}`}
                    onClick={() => setActiveCategoryId("all")}
                  >
                    {t("Tất cả", "All")}
                  </button>
                  {categories
                    .filter((cat) => services.some((s) => s.category_id === cat.id))
                    .map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        className={`vf-pricing-tab${activeCategoryId === cat.id ? " is-active" : ""}`}
                        onClick={() => setActiveCategoryId(cat.id)}
                      >
                        {cat.name}
                      </button>
                    ))}
                </div>
              )}

              {isLoading ? (
                <p className="vf-section-desc">{t("Đang cập nhật bảng giá mới nhất...", "Updating the latest prices...")}</p>
              ) : (
                <div className="vf-pricing-live-grid">
                  {visibleServices.map((item, idx) => (
                    <div key={`${item.id}-${idx}`} className="vf-pricing-item-row">
                      <div className="vf-fp-price-head">
                        <span className="vf-fp-price-title">{item.name}</span>
                        <span className="vf-fp-price-dots" />
                        <span className="vf-fp-price-val">{formatVND(item.price)}</span>
                      </div>
                      <p className="vf-fp-price-desc">
                        {item.description || t("Liệu trình chăm sóc chuyên nghiệp chuẩn Vintage Fade", "Professional care treatment to the Vintage Fade standard")}{" "}
                        · <span style={{ color: "#dfc08f" }}>{item.duration_minutes} {t("phút", "min")}</span>
                      </p>
                      <button
                        type="button"
                        className="vf-pricing-mini-btn"
                        onClick={() => handleDirectBook(item.id)}
                      >
                        <span>{t("Đặt lịch dịch vụ này", "Book This Service")}</span>
                        <i className="ti-arrow-right" style={{ fontSize: "10px" }} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <ReviewsShowcase />

            {/* Menu bảng giá chính thức tại tiệm đóng khung vàng đồng */}
            <div className="vf-glass-panel" style={{ padding: "36px 32px", textAlign: "center" }}>
              <div className="vf-section-kicker" style={{ justifyContent: "center" }}>
                {t("OFFICIAL SALON MENU", "OFFICIAL SALON MENU")}
              </div>
              <h2 className="vf-section-heading">
                {t("Ấn Bản", "The In-Salon")} <em>{t("Bảng Giá Tại Tiệm", "Price Menu")}</em>
              </h2>
              <p className="vf-section-desc" style={{ maxWidth: "560px", margin: "0 auto 28px" }}>
                {t("Tham khảo nhanh toàn bộ gói dịch vụ & combo chăm sóc dành riêng cho quý ông tại Vintage Fade Barber Hà Nội.", "A quick look at all our service packages & grooming combos made for gentlemen at Vintage Fade Barber Hanoi.")}
              </p>
              <div className="vf-pricing-poster-frame" style={{ maxWidth: "920px", margin: "0 auto" }}>
                <img
                  src="/img/pricing-menu.jpg"
                  alt={t("Bảng giá dịch vụ Vintage Fade Barbershop", "Vintage Fade Barbershop service price list")}
                  className="img-fluid"
                  style={{ width: "100%", display: "block" }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
