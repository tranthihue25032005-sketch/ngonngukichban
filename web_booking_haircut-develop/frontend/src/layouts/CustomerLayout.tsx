import { useEffect, useState } from "react";
import { Link, Outlet, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import NotificationDropdown from "../components/common/NotificationDropdown";
import { USER_ROLE_CUSTOMER } from "../lib/constants";
import ChatWidget from "../components/chatbot/ChatWidget";

import SmoothScrollManager from "../components/customer/SmoothScrollManager";
import LanguageSwitcher from "../components/customer/LanguageSwitcher";
import "../assets/account-theme.css";
import { useLanguage } from "../contexts/LanguageContext";

export default function CustomerLayout() {
  const { user, isAuthenticated, logout } = useAuth();
  // Chỉ hiển thị trạng thái đã đăng nhập trên giao diện khách hàng nếu role là CUSTOMER
  const isCustomerAuthenticated = isAuthenticated && user?.role === USER_ROLE_CUSTOMER;
  const navigate = useNavigate();
  const location = useLocation();
  const { t } = useLanguage();

  const hideNavFooter = location.pathname === '/invoice-payment-result';

  // Preloader state - sử dụng sessionStorage để chỉ chạy 1 lần khi app khởi động
  const [loaded, setLoaded] = useState(() => {
    // Kiểm tra nếu đã từng load rồi thì không hiện preloader
    return sessionStorage.getItem("preloaderShown") === "true";
  });

  useEffect(() => {
    // Nếu chưa từng load, hiện preloader và đánh dấu đã load
    if (!sessionStorage.getItem("preloaderShown")) {
      const timer = setTimeout(() => {
        setLoaded(true);
        sessionStorage.setItem("preloaderShown", "true");
      }, 800);

      return () => clearTimeout(timer);
    }
  }, []);

  // Reset scroll to top mỗi khi đổi route (tránh giữ scrollY cũ gây nhảy xuống cuối trang ngắn)
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
  }, [location.pathname]);

  // Chặn mọi <a href="#"> placeholder gây nhảy lên đầu trang
  useEffect(() => {
    const handlePlaceholderClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      const anchor = target?.closest("a");
      if (!anchor) return;
      const href = anchor.getAttribute("href");
      // Chỉ chặn href="#" trống (placeholder), KHÔNG chặn href="#section-id"
      if (href === "#" || href === "" || href === "#!") {
        e.preventDefault();
      }
    };
    document.addEventListener("click", handlePlaceholderClick);
    return () =>
      document.removeEventListener("click", handlePlaceholderClick);
  }, []);

// Navbar scroll effect - add/remove nav-scroll class
  useEffect(() => {
    const handleScroll = () => {
      const navbar = document.querySelector(".navbar");
      if (!navbar) return;

      if (window.scrollY > 100) {
        navbar.classList.add("nav-scroll");
      } else {
        navbar.classList.remove("nav-scroll");
      }
    };

    window.addEventListener("scroll", handleScroll);
    return () => {
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);

  // Close navbar when clicking dropdown item
  useEffect(() => {
    const handleClick = (e: Event) => {
      const target = e.target as HTMLElement;
      if (target.closest(".navbar-nav .dropdown-item a")) {
        const navbarCollapse = document.querySelector(".navbar-collapse");
        if (navbarCollapse) {
          navbarCollapse.classList.remove("show");
        }
      }
    };

    document.addEventListener("click", handleClick);
    return () => {
      document.removeEventListener("click", handleClick);
    };
  }, []);

  // Progress scroll to top
  useEffect(() => {
    const progressPath = document.querySelector('.progress-wrap path') as SVGPathElement | null;
    if (!progressPath) return;

    const pathLength = progressPath.getTotalLength();
    progressPath.style.transition = 'none';
    progressPath.style.strokeDasharray = `${pathLength} ${pathLength}`;
    progressPath.style.strokeDashoffset = `${pathLength}`;
    progressPath.getBoundingClientRect();
    progressPath.style.transition = 'stroke-dashoffset 10ms linear';

    const updateProgress = () => {
      const scroll = window.scrollY;
      const height = document.documentElement.scrollHeight - window.innerHeight;
      const progress = pathLength - (scroll * pathLength / height);
      progressPath.style.strokeDashoffset = `${progress}`;
    };

    updateProgress();
    window.addEventListener('scroll', updateProgress);

    const handleScroll = () => {
      const progressWrap = document.querySelector('.progress-wrap');
      if (progressWrap) {
        if (window.scrollY > 150) {
          progressWrap.classList.add('active-progress');
        } else {
          progressWrap.classList.remove('active-progress');
        }
      }
    };

    window.addEventListener('scroll', handleScroll);

    const handleProgressClick = () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const progressWrap = document.querySelector('.progress-wrap');
    progressWrap?.addEventListener('click', handleProgressClick);

    return () => {
      window.removeEventListener('scroll', updateProgress);
      window.removeEventListener('scroll', handleScroll);
      progressWrap?.removeEventListener('click', handleProgressClick);
    };
  }, []);

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  // Cuộn lên đầu trang khi click vào link của trang hiện tại
  const handleNavClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    targetPath: string
  ) => {
    if (location.pathname === targetPath) {
      e.preventDefault();
      window.scrollTo({ top: 0, left: 0, behavior: "auto" });
    }
  };

  return (
    <div className="customer-motion-scope">
      <SmoothScrollManager />
      {/* Preloader - chỉ hiển thị khi chưa loaded và chưa từng load trước đó */}
      {!loaded && (
        <>
          <div className="preloader-bg"></div>
          <div id="preloader">
            <div id="preloader-status">
              <div className="preloader-position loader">
                <span></span>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Style che phủ preloader cũ - chỉ giữ khi cần hiển thị */}

      {/* Progress scroll totop */}
      <div className="progress-wrap cursor-pointer">
        <svg
          className="progress-circle svg-content"
          width="100%"
          height="100%"
          viewBox="-1 -1 102 102"
        >
          <path d="M50,1 a49,49 0 0,1 0,98 a49,49 0 0,1 0,-98" />
        </svg>
      </div>

      {/* Navbar */}
      {!hideNavFooter && (
      <nav className="navbar navbar-expand-lg">
        <div className="container">
          {/* Logo Vintage Fade Barber */}
          <div className="logo-wrapper">
            <Link
              className="logo vf-brand-logo"
              to="/"
              onClick={(e) => handleNavClick(e, "/")}
              aria-label={t("Vintage Fade Barber - Trang chủ", "Vintage Fade Barber - Home")}
            >
              <span className="vf-brand-crest" aria-hidden="true">
                <svg width="48" height="48" viewBox="0 0 64 64" fill="none">
                  <defs>
                    <linearGradient id="vfNavGoldMain" x1="8" y1="6" x2="56" y2="58" gradientUnits="userSpaceOnUse">
                      <stop offset="0%" stopColor="#fff1d0" />
                      <stop offset="48%" stopColor="#dfc08f" />
                      <stop offset="100%" stopColor="#9c723d" />
                    </linearGradient>
                    <linearGradient id="vfNavBlade" x1="16" y1="14" x2="48" y2="44" gradientUnits="userSpaceOnUse">
                      <stop offset="0%" stopColor="#fff7e6" />
                      <stop offset="55%" stopColor="#e3c38f" />
                      <stop offset="100%" stopColor="#a77d46" />
                    </linearGradient>
                  </defs>
                  {/* Vòng tròn huy hiệu cổ điển thoáng nền */}
                  <circle cx="32" cy="32" r="29" stroke="url(#vfNavGoldMain)" strokeWidth="1.4" />
                  <circle cx="32" cy="32" r="25.6" stroke="rgba(223,192,143,0.3)" strokeWidth="0.75" />
                  {/* Điểm nhấn kim cương đỉnh */}
                  <path d="M32 8.2L34.1 11.4L32 14.4L29.9 11.4Z" fill="url(#vfNavGoldMain)" />
                  <circle cx="24.8" cy="11.6" r="1.15" fill="#dfc08f" opacity="0.85" />
                  <circle cx="39.2" cy="11.6" r="1.15" fill="#dfc08f" opacity="0.85" />
                  {/* Kéo Barber Nhật đan chéo lưỡi vát tinh xảo */}
                  <g className="vf-brand-shears-left">
                    <path d="M25.6 35.8L46.8 15.2C47.7 14.3 49.0 15.3 48.1 16.6L30.0 37.8Z" fill="url(#vfNavBlade)" />
                    <path d="M27.8 36.8L22.6 41.2" stroke="url(#vfNavGoldMain)" strokeWidth="2.1" strokeLinecap="round" />
                    <ellipse cx="19.2" cy="43.2" rx="4.1" ry="3.3" transform="rotate(-34 19.2 43.2)" stroke="url(#vfNavGoldMain)" strokeWidth="1.8" />
                    <path d="M15.4 45.2C13.6 46.2 13.4 48.0 15.0 48.4" stroke="url(#vfNavGoldMain)" strokeWidth="1.35" strokeLinecap="round" />
                  </g>
                  <g className="vf-brand-shears-right">
                    <path d="M38.4 35.8L17.2 15.2C16.3 14.3 15.0 15.3 15.9 16.6L34.0 37.8Z" fill="url(#vfNavBlade)" />
                    <path d="M36.2 36.8L41.4 41.2" stroke="url(#vfNavGoldMain)" strokeWidth="2.1" strokeLinecap="round" />
                    <ellipse cx="44.8" cy="43.2" rx="4.1" ry="3.3" transform="rotate(34 44.8 43.2)" stroke="url(#vfNavGoldMain)" strokeWidth="1.8" />
                    <path d="M48.6 45.2C50.4 46.2 50.6 48.0 49.0 48.4" stroke="url(#vfNavGoldMain)" strokeWidth="1.35" strokeLinecap="round" />
                  </g>
                  {/* Chốt đồng tâm kéo */}
                  <circle cx="32" cy="30.2" r="2.7" fill="#18100a" stroke="url(#vfNavGoldMain)" strokeWidth="1.2" />
                  <circle cx="32" cy="30.2" r="1.15" fill="#fff5de" />
                  {/* Râu quý ông cổ điển phía dưới */}
                  <path
                    d="M32 47.6C30.3 45.1 26.3 45.1 24.1 47.3C22.5 48.8 20.8 49.0 19.8 47.7C19.4 49.6 21.5 51.3 24.5 51.1C27.6 50.9 30.2 49.6 32 49.0C33.8 49.6 36.4 50.9 39.5 51.1C42.5 51.3 44.6 49.6 44.2 47.7C43.2 49.0 41.5 48.8 39.9 47.3C37.7 45.1 33.7 45.1 32 47.6Z"
                    fill="url(#vfNavGoldMain)"
                  />
                </svg>
              </span>
              <span className="vf-brand-wordmark">
                <span className="vf-brand-title">VINTAGE FADE</span>
                <span className="vf-brand-sub">BARBER SHOP</span>
              </span>
            </Link>
          </div>


          {/* Button */}
          <button
            className="navbar-toggler"
            type="button"
            data-bs-toggle="collapse"
            data-bs-target="#navbar"
            aria-controls="navbar"
            aria-expanded="false"
            aria-label={t("Mở hoặc đóng menu điều hướng", "Toggle navigation menu")}
          >
            <span className="navbar-toggler-icon">
              <i className="ti-menu"></i>
            </span>
          </button>

          {/* Menu */}
          <div className="collapse navbar-collapse" id="navbar">
            <ul className="navbar-nav ms-auto">
              <li className="nav-item">
                <Link
                  className={`nav-link ${location.pathname === '/' ? 'active' : ''}`}
                  to="/"
                  onClick={(e) => handleNavClick(e, "/")}
                >
                  {t("Trang chủ", "Home")}
                </Link>
              </li>
              <li className="nav-item">
                <Link
                  className={`nav-link ${location.pathname === '/about' ? 'active' : ''}`}
                  to="/about"
                  onClick={(e) => handleNavClick(e, "/about")}
                >
                  {t("Giới thiệu", "About")}
                </Link>
              </li>
              <li className="nav-item">
                <Link
                  className={`nav-link ${location.pathname === '/services' ? 'active' : ''}`}
                  to="/services"
                  onClick={(e) => handleNavClick(e, "/services")}
                >
                  {t("Dịch vụ", "Services")}
                </Link>
              </li>
              <li className="nav-item">
                <Link
                  className={`nav-link ${location.pathname === '/pricing' ? 'active' : ''}`}
                  to="/pricing"
                  onClick={(e) => handleNavClick(e, "/pricing")}
                >
                  {t("Bảng giá", "Pricing")}
                </Link>
              </li>
              <li className="nav-item">
                <Link
                  className={`nav-link ${location.pathname === '/contact' ? 'active' : ''}`}
                  to="/contact"
                  onClick={(e) => handleNavClick(e, "/contact")}
                >
                  {t("Liên hệ", "Contact")}
                </Link>
              </li>
            </ul>

            {/* Nút Đăng nhập / User */}
            {isCustomerAuthenticated ? (
              <ul className="navbar-nav ms-auto align-items-center">
                <li className="nav-item me-3">
                  <NotificationDropdown />
                </li>
                <li className="nav-item dropdown">
                  <a
                    className="nav-link dropdown-toggle"
                    href="#"
                    role="button"
                    data-bs-toggle="dropdown"
                    aria-expanded="false"
                  >
                    {t("Xin chào", "Hello")}, {user?.full_name}
                  </a>
                  <ul className="dropdown-menu dropdown-menu-end vf-user-menu">
                    <li>
                      <Link className="dropdown-item" to="/user/profile" onClick={() => document.querySelector(".navbar-collapse")?.classList.remove("show")}>
                        <i className="ti-user" style={{ marginRight: '8px', width: '16px', textAlign: 'center' }}></i>
                        {t("Trang cá nhân", "My profile")}
                      </Link>
                    </li>
                    <li>
                      <Link className="dropdown-item" to="/user/history" onClick={() => document.querySelector(".navbar-collapse")?.classList.remove("show")}>
                        <i className="ti-calendar" style={{ marginRight: '8px', width: '16px', textAlign: 'center' }}></i>
                        {t("Lịch sử đặt lịch", "Booking history")}
                      </Link>
                    </li>
                    <li>
                      <Link className="dropdown-item" to="/user/wallet" onClick={() => document.querySelector(".navbar-collapse")?.classList.remove("show")}>
                        <i className="ti-wallet" style={{ marginRight: '8px', width: '16px', textAlign: 'center' }}></i>
                        {t("Ví của tôi", "My wallet")}
                      </Link>
                    </li>
                    <li><hr className="dropdown-divider" /></li>
                    <li>
                      <button
                        className="dropdown-item text-danger"
                        onClick={handleLogout}
                      >
                        <i className="ti-power-off" style={{ marginRight: '8px', width: '16px', textAlign: 'center' }}></i>
                        {t("Đăng xuất", "Log out")}
                      </button>
                    </li>
                  </ul>
                </li>
              </ul>
            ) : (
              <ul className="navbar-nav ms-auto">
                <li className="nav-item">
                  <Link className="nav-link" to="/login">
                    {t("Đăng nhập", "Log in")}
                  </Link>
                </li>
              </ul>
            )}
            <LanguageSwitcher />
          </div>
        </div>
      </nav>
      )}

      {/* Main Content - Outlet for child routes */}
      <main>
        <Outlet />
      </main>

      {/* Footer Luxury Editorial */}
      {!hideNavFooter && (
        <footer className="footer vf-footer">
          <div className="vf-footer-glow-line" aria-hidden="true" />
          <div className="vf-footer-inner">
            <div className="vf-footer-grid">
              {/* Cột 1: Thương hiệu & Mạng xã hội */}
              <div className="vf-footer-brand">
                <Link
                  to="/"
                  className="vf-footer-logo vf-brand-logo"
                  onClick={(e) => handleNavClick(e, "/")}
                >
                  <span className="vf-brand-crest" aria-hidden="true">
                    <svg width="50" height="50" viewBox="0 0 64 64" fill="none">
                      <defs>
                        <linearGradient id="vfFootGoldMain" x1="8" y1="6" x2="56" y2="58" gradientUnits="userSpaceOnUse">
                          <stop offset="0%" stopColor="#fff1d0" />
                          <stop offset="48%" stopColor="#dfc08f" />
                          <stop offset="100%" stopColor="#9c723d" />
                        </linearGradient>
                        <linearGradient id="vfFootBlade" x1="16" y1="14" x2="48" y2="44" gradientUnits="userSpaceOnUse">
                          <stop offset="0%" stopColor="#fff7e6" />
                          <stop offset="55%" stopColor="#e3c38f" />
                          <stop offset="100%" stopColor="#a77d46" />
                        </linearGradient>
                      </defs>
                      <circle cx="32" cy="32" r="29" stroke="url(#vfFootGoldMain)" strokeWidth="1.4" />
                      <circle cx="32" cy="32" r="25.6" stroke="rgba(223,192,143,0.3)" strokeWidth="0.75" />
                      <path d="M32 8.2L34.1 11.4L32 14.4L29.9 11.4Z" fill="url(#vfFootGoldMain)" />
                      <circle cx="24.8" cy="11.6" r="1.15" fill="#dfc08f" opacity="0.85" />
                      <circle cx="39.2" cy="11.6" r="1.15" fill="#dfc08f" opacity="0.85" />
                      <path d="M25.6 35.8L46.8 15.2C47.7 14.3 49.0 15.3 48.1 16.6L30.0 37.8Z" fill="url(#vfFootBlade)" />
                      <path d="M27.8 36.8L22.6 41.2" stroke="url(#vfFootGoldMain)" strokeWidth="2.1" strokeLinecap="round" />
                      <ellipse cx="19.2" cy="43.2" rx="4.1" ry="3.3" transform="rotate(-34 19.2 43.2)" stroke="url(#vfFootGoldMain)" strokeWidth="1.8" />
                      <path d="M38.4 35.8L17.2 15.2C16.3 14.3 15.0 15.3 15.9 16.6L34.0 37.8Z" fill="url(#vfFootBlade)" />
                      <path d="M36.2 36.8L41.4 41.2" stroke="url(#vfFootGoldMain)" strokeWidth="2.1" strokeLinecap="round" />
                      <ellipse cx="44.8" cy="43.2" rx="4.1" ry="3.3" transform="rotate(34 44.8 43.2)" stroke="url(#vfFootGoldMain)" strokeWidth="1.8" />
                      <circle cx="32" cy="30.2" r="2.7" fill="#18100a" stroke="url(#vfFootGoldMain)" strokeWidth="1.2" />
                      <circle cx="32" cy="30.2" r="1.15" fill="#fff5de" />
                      <path
                        d="M32 47.6C30.3 45.1 26.3 45.1 24.1 47.3C22.5 48.8 20.8 49.0 19.8 47.7C19.4 49.6 21.5 51.3 24.5 51.1C27.6 50.9 30.2 49.6 32 49.0C33.8 49.6 36.4 50.9 39.5 51.1C42.5 51.3 44.6 49.6 44.2 47.7C43.2 49.0 41.5 48.8 39.9 47.3C37.7 45.1 33.7 45.1 32 47.6Z"
                        fill="url(#vfFootGoldMain)"
                      />
                    </svg>
                  </span>
                  <span className="vf-brand-wordmark">
                    <span className="vf-brand-title">VINTAGE FADE</span>
                    <span className="vf-brand-sub">BARBER SHOP</span>
                  </span>
                </Link>
                <p className="vf-footer-tagline">
                  {t("Không gian cắt tóc thủ công chuẩn quý ông giữa lòng Hà Nội — tỉ mỉ trong từng đường kéo và trải nghiệm thư giãn trọn vẹn.", "A handcrafted gentleman's barbershop in the heart of Hanoi — precision in every cut and a fully relaxing experience.")}
                </p>
                <div className="vf-footer-socials">
                  <a href="#" aria-label="Instagram">
                    <i className="ti-instagram" />
                  </a>
                  <a href="#" aria-label="TikTok">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M19.59 6.69a4.83 4.83 0 01-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 01-5.2 1.74 2.89 2.89 0 012.31-4.64 2.93 2.93 0 01.88.13V9.4a6.84 6.84 0 00-1-.05A6.33 6.33 0 005 20.1a6.34 6.34 0 0010.86-4.43v-7a8.16 8.16 0 004.77 1.52v-3.4a4.85 4.85 0 01-1-.1z" />
                    </svg>
                  </a>
                  <a href="#" aria-label="Facebook">
                    <i className="ti-facebook" />
                  </a>
                  <a href="#" aria-label="YouTube">
                    <i className="ti-youtube" />
                  </a>
                </div>
              </div>

              {/* Cột 2: Điều hướng nhanh */}
              <div className="vf-footer-col">
                <h4 className="vf-footer-heading">{t("Khám phá", "Explore")}</h4>
                <ul className="vf-footer-links">
                  <li>
                    <Link to="/" onClick={(e) => handleNavClick(e, "/")}>
                      {t("Trang chủ", "Home")}
                    </Link>
                  </li>
                  <li>
                    <Link to="/about">{t("Giới thiệu", "About")}</Link>
                  </li>
                  <li>
                    <Link to="/services">{t("Dịch vụ", "Services")}</Link>
                  </li>
                  <li>
                    <Link to="/pricing">{t("Bảng giá", "Pricing")}</Link>
                  </li>
                  <li>
                    <Link to="/ai-stylist">{t("AI Tư vấn tóc", "AI Hair Advisor")}</Link>
                  </li>
                  <li>
                    <Link to="/contact">{t("Liên hệ", "Contact")}</Link>
                  </li>
                </ul>
              </div>

              {/* Cột 3: Giờ mở cửa tinh gọn */}
              <div className="vf-footer-col">
                <h4 className="vf-footer-heading">{t("Giờ mở cửa", "Opening hours")}</h4>
                <div className="vf-footer-hours">
                  <div className="vf-footer-hour-row">
                    <span>{t("Thứ 2 – Thứ 7", "Mon – Sat")}</span>
                    <strong>08:00 – 20:00</strong>
                  </div>
                  <div className="vf-footer-hour-row">
                    <span>{t("Chủ Nhật", "Sunday")}</span>
                    <strong>08:00 – 21:00</strong>
                  </div>
                </div>
                <div className="vf-footer-open-pill">
                  <span className="vf-footer-open-dot" />
                  <span>{t("Mở cửa phục vụ mỗi ngày", "Open every day")}</span>
                </div>
              </div>

              {/* Cột 4: Liên hệ & Đặt lịch */}
              <div className="vf-footer-col">
                <h4 className="vf-footer-heading">{t("Liên hệ & Đặt hẹn", "Contact & Booking")}</h4>
                <div className="vf-footer-contact-list">
                  <div className="vf-footer-contact-item">
                    <i className="ti-location-pin" />
                    <span>{t("125 Cầu Giấy, Quận Cầu Giấy, Hà Nội", "125 Cau Giay, Cau Giay District, Hanoi")}</span>
                  </div>
                  <a href="tel:0989123999" className="vf-footer-contact-item vf-footer-phone">
                    <i className="ti-mobile" />
                    <span>0989.123.999</span>
                  </a>
                  <a href="mailto:vintagefade@barber.com" className="vf-footer-contact-item">
                    <i className="ti-email" />
                    <span>vintagefade@barber.com</span>
                  </a>
                </div>
                <Link to="/booking" className="vf-footer-book-btn">
                  <span>{t("Đặt lịch hẹn ngay", "Book an appointment")}</span>
                  <i className="ti-arrow-right" />
                </Link>
              </div>
            </div>

            <div className="vf-footer-bottom">
              <p>© {new Date().getFullYear()} Vintage Fade Barber. {t("Bảo lưu mọi quyền.", "All rights reserved.")}</p>
              <p className="vf-footer-bottom-meta">{t("Nhà sáng lập: Trần Xuân Dũng · Hà Nội", "Founder: Trần Xuân Dũng · Hanoi")}</p>
            </div>
          </div>
        </footer>
      )}
      <div style={{ display: location.pathname === "/" ? "block" : "none" }}>
        <ChatWidget />
      </div>
    </div>
  );
}
