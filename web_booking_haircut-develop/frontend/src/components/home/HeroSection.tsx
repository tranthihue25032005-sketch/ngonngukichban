import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useBookingNavigation } from "../../hooks/useBookingNavigation";
import { tl, useLanguage } from "../../contexts/LanguageContext";

const getSlides = () => [
  {
    image: "/customer/img/slider/2.jpg",
    subtitle: tl("Sắc nét · Phong cách", "Sharp · Stylish"),
    title: tl("Không chỉ là tiệm cắt tóc, mà là phong cách sống", "More than a barbershop — it's a way of life"),
    info: tl("123 Đường Cầu Giấy, Hà Nội · Hotline: 0989.123.999", "123 Cau Giay Street, Hanoi · Hotline: 0989.123.999"),
  },
  {
    image: "/customer/img/slider/22.jpg",
    subtitle: tl("Thời thượng · Chuẩn Form", "Trendsetting · Flawless Form"),
    title: tl("Nghệ thuật tạo kiểu dành riêng cho quý ông hiện đại", "The art of styling, made for the modern gentleman"),
    info: tl("Đội ngũ Senior & Master Barber tay nghề cao · Mở cửa 08:00 – 20:00", "Highly skilled Senior & Master Barbers · Open 08:00 – 20:00"),
  },
  {
    image: "/customer/img/slider/3.jpg",
    subtitle: tl("Cá tính · Đẳng cấp", "Bold · Refined"),
    title: tl("Phong cách xứng đáng dành cho bạn mỗi ngày", "The style you deserve, every single day"),
    info: tl("Đặt lịch trực tuyến 30 giây · Không cần chờ đợi", "Book online in 30 seconds · No waiting"),
  },
];

export default function HeroSection() {
  const { t } = useLanguage();
  const slides = getSlides();
  const handleBookingClick = useBookingNavigation();
  const [activeIndex, setActiveIndex] = useState(0);
  const bgLayerRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  // Tự động chuyển slide điện ảnh mỗi 6.5 giây
  useEffect(() => {
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % getSlides().length);
    }, 6500);
    return () => clearInterval(timer);
  }, []);

  // Hiệu ứng GPU Parallax siêu mượt khi kéo chuột xuống (không gây re-render React)
  useEffect(() => {
    let rafId = 0;
    const updateParallax = () => {
      const y = window.scrollY;
      const vh = window.innerHeight || 800;
      if (y <= vh * 1.4) {
        if (bgLayerRef.current) {
          const offset = y * 0.34;
          const zoom = 1 + Math.min(0.12, (y / vh) * 0.1);
          bgLayerRef.current.style.transform = `translate3d(0, ${offset}px, 0) scale(${zoom})`;
        }
        if (contentRef.current) {
          const progress = Math.min(1, y / (vh * 0.65));
          contentRef.current.style.transform = `translate3d(0, ${y * 0.22}px, 0)`;
          contentRef.current.style.opacity = String(Math.max(0, 1 - progress * 1.15));
        }
      }
      rafId = 0;
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(updateParallax);
      }
    };

    updateParallax();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  const currentSlide = slides[activeIndex];

  const handleScrollDown = () => {
    window.scrollTo({ top: window.innerHeight, behavior: "smooth" });
  };

  return (
    <header className="vf-hero">
      {/* Lớp ảnh nền chuyển động Ken Burns + Parallax */}
      <div ref={bgLayerRef} className="vf-hero-bg-layer">
        {slides.map((slide, idx) => (
          <div
            key={slide.image}
            className={`vf-hero-slide${idx === activeIndex ? " is-active" : ""}`}
            style={{ backgroundImage: `url('${slide.image}')` }}
          />
        ))}
      </div>

      <div className="vf-hero-overlay" />

      {/* Nội dung trung tâm chuyển động mượt theo từng slide */}
      <div ref={contentRef} className="vf-hero-content" key={activeIndex}>
        <div className="vf-hero-subtitle">{currentSlide.subtitle}</div>
        <h1 className="vf-hero-title">{currentSlide.title}</h1>
        <p className="vf-hero-info">{currentSlide.info}</p>
        <div className="vf-hero-actions">
          <button
            type="button"
            onClick={handleBookingClick}
            className="hero-booking-btn"
          >
            <i className="ti-calendar" />
            <span>{t("Đặt lịch hẹn ngay", "Book Your Appointment")}</span>
            <i className="ti-arrow-right" />
          </button>
          <Link to="/services" className="vf-hero-secondary-btn">
            {t("Khám phá dịch vụ", "Explore Services")}
          </Link>
        </div>
      </div>

      {/* Thanh chấm chuyển slide kèm thanh tiến độ */}
      <div className="vf-hero-dots" role="tablist" aria-label={t("Chọn ảnh banner", "Choose banner image")}>
        {slides.map((_, idx) => (
          <button
            key={idx}
            type="button"
            className={`vf-hero-dot${idx === activeIndex ? " is-active" : ""}`}
            onClick={() => setActiveIndex(idx)}
            aria-label={`Slide ${idx + 1}`}
          />
        ))}
      </div>

      {/* Nút gợi ý cuộn xuống */}
      <button type="button" className="vf-scroll-cue" onClick={handleScrollDown}>
        <span>{t("Cuộn khám phá", "Scroll to explore")}</span>
        <span className="vf-scroll-cue-line" />
      </button>
    </header>
  );
}
