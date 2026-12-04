import { Outlet, useNavigate, useLocation } from "react-router-dom";
import { MessageOutlined } from "@ant-design/icons";
import { Dropdown, MenuProps, message } from "antd";
import { useEffect, useState } from "react";
import { useAuth } from "../contexts/AuthContext";
import { enableAdminTheme, disableAdminTheme } from "../lib/adminTheme";
import NotificationDropdown from "../components/common/NotificationDropdown";
import LanguageSwitcher from "../components/customer/LanguageSwitcher";
import { useLanguage } from "../contexts/LanguageContext";
import { USER_ROLE_RECEPTIONIST } from "../lib/constants";
import { socketService } from "../lib/socket";

const MENU = [
  { key: "/receptionist/dashboard", icon: "ti-layout-dashboard", label: "Tổng quan", labelEn: "Dashboard" },
  { key: "/receptionist/bookings", icon: "ti-calendar", label: "Lịch hẹn", labelEn: "Bookings" },
  { key: "/receptionist/payments", icon: "ti-cash", label: "Thanh toán", labelEn: "Payments" },
];

const RECEPT_BOOTSTRAP_ID = "recept-bootstrap-css";
const RECEPT_FONT_ID = "recept-font-css";
const RECEPT_ICONS_ID = "recept-icons-css";
const RECEPT_STYLES_ID = "recept-styles-css";

const RECEPT_CSS_IDS = [
  RECEPT_BOOTSTRAP_ID,
  RECEPT_FONT_ID,
  RECEPT_ICONS_ID,
  RECEPT_STYLES_ID,
];

const ensureStylesheet = (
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

const injectCSS = () => {
  if (typeof document === "undefined") return;

  ensureStylesheet(
    RECEPT_BOOTSTRAP_ID,
    "https://cdn.jsdelivr.net/npm/bootstrap@5.2.3/dist/css/bootstrap.min.css",
    { crossOrigin: "anonymous" },
  );
  ensureStylesheet(
    RECEPT_FONT_ID,
    "https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;600;700;800;900&family=Inter:wght@300;400;500;600;700;800&display=swap",
  );
  ensureStylesheet(
    RECEPT_ICONS_ID,
    "/modernize/css/icons/tabler-icons/tabler-icons.css",
  );
  ensureStylesheet(
    RECEPT_STYLES_ID,
    "/modernize/css/styles.css",
  );
};

const removeCSS = () => {
  if (typeof document === "undefined") return;
  RECEPT_CSS_IDS.forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.remove();
  });
};

export default function ReceptionistLayout() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { user, isAuthenticated, logout, isInitialized } = useAuth();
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

  useEffect(() => {
    if (!isInitialized) return;
    if (!isAuthenticated || user?.role !== USER_ROLE_RECEPTIONIST) {
      message.error(t("Bạn cần đăng nhập bằng tài khoản Lễ tân để truy cập", "Please log in with a Receptionist account to access this page"));
      navigate("/admin/login", { replace: true });
    }
  }, [isInitialized, isAuthenticated, user, navigate, t]);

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
            <h6 className="mb-0 fw-semibold">{user?.full_name || t("Lễ tân", "Receptionist")}</h6>
            <span className="text-muted fs-2">{user?.email || ""}</span>
          </div>
        </div>
      ),
    },
    {
      key: 'profile',
      label: (
        <span className="d-flex align-items-center gap-2 px-3">
          <i className="ti ti-user fs-6"></i>
          <span className="fs-3">{t("Hồ sơ của tôi", "My profile")}</span>
        </span>
      ),
    },
    {
      key: 'account',
      label: (
        <span className="d-flex align-items-center gap-2 px-3">
          <i className="ti ti-mail fs-6"></i>
          <span className="fs-3">{t("Tài khoản của tôi", "My account")}</span>
        </span>
      ),
    },
    {
      key: 'tasks',
      label: (
        <span className="d-flex align-items-center gap-2 px-3">
          <i className="ti ti-list-check fs-6"></i>
          <span className="fs-3">{t("Công việc của tôi", "My tasks")}</span>
        </span>
      ),
    },
    {
      key: 'logout',
      style: { padding: '8px 16px', marginTop: '8px' },
      label: (
        <span className="btn btn-outline-primary d-block w-100" onClick={handleLogout}>
          {t("Đăng xuất", "Log out")}
        </span>
      ),
    },
  ];

  useEffect(() => {
    injectCSS();
    enableAdminTheme();
    return () => {
      removeCSS();
      disableAdminTheme();
    };
  }, []);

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
                navigate("/receptionist/dashboard");
              }}
              href="/receptionist/dashboard"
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
                  (item.key !== "/receptionist/dashboard" &&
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
                        <i className={`ti ${item.icon}`}></i>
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

      <div className="body-wrapper" style={{
        backgroundColor: "#f5f7fb"
      }}>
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
                <a className="nav-link nav-icon-hover cursor-pointer" onClick={() => { setHasNewChat(false); setIsShakingChat(false); navigate("/receptionist/chat"); }}>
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
                          {user?.full_name || t("Lễ tân", "Receptionist")}
                        </div>
                        <div className="text-muted fw-normal" style={{ fontSize: "0.75rem", lineHeight: 1 }}>
                          {t("Lễ tân", "Receptionist")}
                        </div>
                      </div>
                      <img
                        src={user?.avatar || "/modernize/images/profile/user-1.jpg"}
                        alt=""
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

        <div className="container-fluid" style={{ paddingTop: "110px", paddingBottom: "30px"}}>
          <Outlet />
        </div>
      </div>
    </div>
  );
}