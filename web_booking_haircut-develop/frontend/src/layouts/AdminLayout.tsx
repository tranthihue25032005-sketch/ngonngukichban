import { Outlet, useNavigate, useLocation, Navigate } from "react-router-dom";
import { MessageOutlined } from "@ant-design/icons";
import { Dropdown } from "antd";
import type { MenuProps } from "antd";
import { useEffect, useState } from "react";
import { useAuth } from "../contexts/AuthContext";
import { enableAdminTheme, disableAdminTheme } from "../lib/adminTheme";
import { USER_ROLE_ADMIN } from "../lib/constants";
import NotificationDropdown from "../components/common/NotificationDropdown";
import LanguageSwitcher from "../components/customer/LanguageSwitcher";
import { useLanguage } from "../contexts/LanguageContext";
import { socketService } from "../lib/socket";

const MENU = [
  { key: "/admin/dashboard", icon: "ti-layout-dashboard", label: "Tổng quan", labelEn: "Dashboard" },
  { key: "/admin/bookings", icon: "ti-calendar", label: "Lịch hẹn", labelEn: "Bookings" },
  { key: "/admin/users", icon: "ti-user", label: "Khách hàng", labelEn: "Customers" },
  { key: "/admin/employees", icon: "ti-users", label: "Nhân viên", labelEn: "Employees" },
  { key: "/admin/schedule", icon: "ti-calendar-time", label: "Lịch làm việc", labelEn: "Work schedule" },
  { key: "/admin/reviews", icon: "ti-star", label: "Đánh giá", labelEn: "Reviews" },
  { key: "/admin/services", icon: "ti-article", label: "Dịch vụ", labelEn: "Services" },
  { key: "/admin/service-categories", icon: "ti-category", label: "Danh mục dịch vụ", labelEn: "Service categories" },
  { key: "/admin/invoices", icon: "ti-receipt", label: "Hóa đơn", labelEn: "Invoices" },
  { key: "/admin/withdraw-requests", icon: "ti-wallet", label: "Quản lý ví", labelEn: "Wallet management" },
  { key: "/admin/revenue", icon: "ti-currency-dollar", label: "Doanh thu", labelEn: "Revenue" },
  { key: "/admin/vouchers", icon: "ti-ticket", label: "Khuyến mãi", labelEn: "Promotions" },
];

const ADMIN_BOOTSTRAP_ID = "admin-bootstrap-css";
const ADMIN_FONT_ID = "admin-font-css";
const ADMIN_ICONS_ID = "admin-icons-css";
const ADMIN_STYLES_ID = "admin-styles-css";
const ADMIN_CUSTOM_ID = "admin-custom-css";

const ADMIN_CSS_IDS = [
  ADMIN_BOOTSTRAP_ID,
  ADMIN_FONT_ID,
  ADMIN_ICONS_ID,
  ADMIN_STYLES_ID,
  ADMIN_CUSTOM_ID,
];

const ensureAdminStylesheet = (
  id: string,
  href: string,
  extra?: Partial<HTMLLinkElement>,
) => {
  if (document.getElementById(id)) return;
  const link = document.createElement("link");
  link.id = id;
  link.rel = "stylesheet";
  link.href = href;
  Object.assign(link, extra ?? {});
  document.head.appendChild(link);
};

const injectAdminCSS = () => {
  if (typeof document === "undefined") return;

  ensureAdminStylesheet(
    ADMIN_BOOTSTRAP_ID,
    "https://cdn.jsdelivr.net/npm/bootstrap@5.2.3/dist/css/bootstrap.min.css",
    { crossOrigin: "anonymous" },
  );
  ensureAdminStylesheet(
    ADMIN_FONT_ID,
    "https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;600;700;800;900&family=Inter:wght@300;400;500;600;700;800&display=swap",
  );
  ensureAdminStylesheet(
    ADMIN_ICONS_ID,
    "/modernize/css/icons/tabler-icons/tabler-icons.css",
  );
  ensureAdminStylesheet(
    ADMIN_STYLES_ID,
    "/modernize/css/styles.css",
  );
  ensureAdminStylesheet(
    ADMIN_CUSTOM_ID,
    "/css/admin/admin.css",
  );
};

const removeAdminCSS = () => {
  if (typeof document === "undefined") return;
  ADMIN_CSS_IDS.forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.remove();
  });
};

export default function AdminLayout() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { user, isAuthenticated, isInitialized, logout } = useAuth();
  const { t } = useLanguage();

  const [hasNewChat, setHasNewChat] = useState(false);
  const [isShakingChat, setIsShakingChat] = useState(false);

  useEffect(() => {
    if (!user) return;
    const socket = socketService.connect(user.id);
    socket?.emit("join_admin_room");

    const handleNewChatActivity = () => {
      setHasNewChat(true);
      setIsShakingChat(true);
    };

    socket?.on("new_support_request", handleNewChatActivity);
    socket?.on("chat_updated", handleNewChatActivity);

    return () => {
      socket?.off("new_support_request", handleNewChatActivity);
      socket?.off("chat_updated", handleNewChatActivity);
    };
  }, [user]);

  const handleLogout = () => {
    logout();
    navigate("/admin/login");
  };

  const userMenuItems: MenuProps['items'] = [
    {
      key: 'user-info',
      label: (
        <div className="d-flex align-items-center gap-3 py-2 px-3 bg-light rounded mb-2" style={{ minWidth: 200 }}>
          <img src="/modernize/images/profile/user-1.jpg" alt="user" className="rounded-circle" style={{ width: 40, height: 40, minWidth: 40, objectFit: "cover", flexShrink: 0 }} />
          <div>
            <h6 className="mb-0 fw-semibold">{user?.full_name || t("Quản trị viên", "Administrator")}</h6>
            <span className="text-muted fs-2">{user?.email || ""}</span>
          </div>
        </div>
      ),
    },
    {
      key: 'profile',
      label: (
        <span className="d-flex align-items-center gap-2">
          <i className="ti ti-user fs-6"></i>
          <span className="fs-3">{t("Hồ sơ của tôi", "My profile")}</span>
        </span>
      ),
    },
    {
      key: 'account',
      label: (
        <span className="d-flex align-items-center gap-2">
          <i className="ti ti-mail fs-6"></i>
          <span className="fs-3">{t("Tài khoản của tôi", "My account")}</span>
        </span>
      ),
    },
    {
      key: 'tasks',
      label: (
        <span className="d-flex align-items-center gap-2">
          <i className="ti ti-list-check fs-6"></i>
          <span className="fs-3">{t("Công việc của tôi", "My tasks")}</span>
        </span>
      ),
    },
    {
      key: 'logout',
      style: { padding: '8px 16px', marginTop: '8px' },
      onClick: handleLogout,
      label: (
        <span className="btn btn-outline-primary d-block w-100">
          {t("Đăng xuất", "Log out")}
        </span>
      ),
    },
  ];

  useEffect(() => {
    injectAdminCSS();
    enableAdminTheme();
    return () => {
      removeAdminCSS();
      disableAdminTheme();
    };
  }, []);

  if (!isInitialized) {
    return null;
  }

  if (!isAuthenticated || user?.role !== USER_ROLE_ADMIN) {
    return <Navigate to="/admin/login" replace />;
  }

  return (
    <div
      className="page-wrapper"
      id="main-wrapper"
      data-layout="vertical"
      data-navbarbg="skin6"
      data-sidebartype="full"
      data-sidebar-position="fixed"
      data-header-position="fixed"
    >
      <aside className="left-sidebar">
        <div>
          <div className="brand-logo d-flex align-items-center justify-content-between">
            <a
              className="text-nowrap logo-img d-flex align-items-center gap-2"
              onClick={(e) => {
                e.preventDefault();
                navigate("/admin/dashboard");
              }}
              href="/admin/dashboard"
            >
              <i
                className="ti ti-scissors"
                style={{ fontSize: "1.6rem", color: "#5D87FF" }}
              ></i>
              <span
                style={{
                  fontFamily:
                    "'Be Vietnam Pro', 'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
                  fontWeight: 800,
                  fontSize: "1.05rem",
                  lineHeight: 1.1,
                  letterSpacing: "-0.02em",
                  background:
                    "linear-gradient(135deg, #5D87FF 0%, #13DEB9 100%)",
                  WebkitBackgroundClip: "text",
                  WebkitTextFillColor: "transparent",
                  backgroundClip: "text",
                  whiteSpace: "nowrap",
                }}
              >
                Vintage Fade
                <br />
                Barber
              </span>
            </a>
            <div
              className="close-btn d-xl-none sidebartoggler cursor-pointer"
              onClick={() => undefined}
            >
              <i className="ti ti-x fs-8"></i>
            </div>
          </div>

          <nav className="sidebar-nav scroll-sidebar" data-simplebar="">
            <ul id="sidebarnav">
              {MENU.map((item) => {
                const isActive =
                  pathname === item.key ||
                  (item.key !== "/admin/dashboard" &&
                    pathname.startsWith(item.key));
                return (
                  <li key={item.key} className="sidebar-item">
                    <a
                      className={`sidebar-link ${isActive ? "active" : ""}`}
                      href={item.key}
                      onClick={(e) => {
                        e.preventDefault();
                        navigate(item.key);
                      }}
                    >
                      <span>
                        <i className={`ti ${item.icon}`} style={{ color: isActive ? "#fff" : "" }}></i>
                      </span>
                      <span className="hide-menu">{t(item.label, item.labelEn)}</span>
                    </a>
                  </li>
                );
              })}
            </ul>
          </nav>
        </div>
      </aside>

      <div className="body-wrapper d-flex flex-column min-vh-100">
        <header className="app-header">
          <nav className="navbar navbar-expand-lg navbar-light">
            <ul className="navbar-nav">
              <li className="nav-item d-block d-xl-none">
                <a
                  className="nav-link sidebartoggler nav-icon-hover cursor-pointer"
                  onClick={() => undefined}
                >
                  <i className="ti ti-menu-2"></i>
                </a>
              </li>
              <li className="nav-item d-flex align-items-center">
                <NotificationDropdown iconColor="#5a6a85" />
              </li>
              <li className="nav-item">
                <a className="nav-link nav-icon-hover cursor-pointer" onClick={() => { setHasNewChat(false); setIsShakingChat(false); navigate("/admin/chat"); }}>
                  <MessageOutlined className={isShakingChat ? "animate-shake" : ""} style={{ fontSize: '21px', color: '#5a6a85' }} />
                  {hasNewChat && <div className="notification bg-success rounded-circle"></div>}
                </a>
              </li>
            </ul>

            <div
              className="navbar-collapse justify-content-end px-0"
              id="navbarNav"
            >
              <ul className="navbar-nav flex-row ms-auto align-items-center justify-content-end">
                <li className="nav-item">
                  <Dropdown menu={{ items: userMenuItems }} placement="bottomRight" trigger={['click']}>
                    <a
                      className="nav-link cursor-pointer d-flex align-items-center gap-2"
                      onClick={(e) => e.preventDefault()}
                    >
                      <div className="d-none d-md-block text-end me-2">
                        <div className="fw-semibold text-dark fs-3 lh-1 mb-1" style={{ lineHeight: 1 }}>
                          {user?.full_name || "Admin"}
                        </div>
                        <div className="text-muted fw-normal" style={{ fontSize: "0.75rem", lineHeight: 1 }}>
                          {t("Quản trị viên", "Administrator")}
                        </div>
                      </div>
                      <img
                        src={user?.avatar || "/modernize/images/profile/user-1.jpg"}
                        alt="Profile"
                        style={{ width: 35, height: 35, objectFit: "cover" }}
                        className="rounded-circle"
                      />
                    </a>
                  </Dropdown>
                </li>
                <li className="nav-item d-flex align-items-center">
                  <LanguageSwitcher variant="light" />
                </li>
              </ul>
            </div>
          </nav>
        </header>

        <div className="container-fluid flex-grow-1" style={{ paddingTop: "110px", paddingBottom: "30px"}}>
          <Outlet />
        </div>

        <footer className="page-footer mt-auto">
          <div className="page-footer-brand">
            <i className="ti ti-scissors" aria-hidden="true"></i>
            <span className="page-footer-shop">Vintage Fade Barber</span>
          </div>
          <p className="page-footer-text text-gray-500 mb-1">
            Designed &amp; Developed for <strong>Vintage Fade Barber</strong> —{" "}
            {t("hệ thống quản lý & đặt lịch tiệm cắt tóc.", "barbershop management & booking system.")}
          </p>
          <p className="page-footer-meta text-gray-400 text-sm">
            © {new Date().getFullYear()} Vintage Fade Barber. All rights reserved.
          </p>
        </footer>
      </div>
    </div>
  );
}