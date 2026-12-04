import { useEffect } from "react";
import { Outlet, NavLink, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { useLanguage } from "../contexts/LanguageContext";
import { App } from "antd";

export default function UserLayout() {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { message } = App.useApp();
  const { t } = useLanguage();

  // Redirect to login if not authenticated
  useEffect(() => {
    if (!isAuthenticated) {
      message.warning(t("Vui lòng đăng nhập để truy cập trang này.", "Please log in to access this page."));
      navigate("/login", { replace: true });
    }
  }, [isAuthenticated, navigate, message, t]);

  if (!isAuthenticated || !user) {
    return null; // Will redirect via useEffect
  }

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  const navItems = [
    {
      path: "/user/profile",
      label: t("Thông tin cá nhân", "Personal profile"),
      icon: "ti-user",
    },
    {
      path: "/user/history",
      label: t("Lịch sử đặt lịch", "Booking history"),
      icon: "ti-calendar",
    },
  ];

  return (
    <>
      <div className="user-layout-wrap">
        <div className="user-header-banner"></div>
        <div className="user-container">
          {/* Sidebar */}
          <aside className="user-sidebar">
            <div className="user-sidebar-header">
              <div className="user-avatar">
                {user.full_name?.charAt(0) || "U"}
              </div>
              <h3 className="user-name">{user.full_name}</h3>
              <p className="user-phone">{user.phone}</p>
            </div>
            <ul className="user-nav">
              {navItems.map((item) => (
                <li key={item.path} className="user-nav-item">
                  <NavLink
                    to={item.path}
                    className={({ isActive }) =>
                      `user-nav-link ${isActive ? "active" : ""}`
                    }
                  >
                    <i className={item.icon}></i>
                    {item.label}
                  </NavLink>
                </li>
              ))}
              <li className="user-nav-item" style={{ borderTop: "1px solid #f3f4f6", marginTop: "8px", paddingTop: "8px" }}>
                <button className="user-nav-logout" onClick={handleLogout}>
                  <i className="ti-power-off"></i>
                  {t("Đăng xuất", "Log out")}
                </button>
              </li>
            </ul>
          </aside>

          {/* Main Content */}
          <main className="user-content">
            <Outlet />
          </main>
        </div>
      </div>
    </>
  );
}
