import { lazy, Suspense } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import CustomerLayout from "../layouts/CustomerLayout";
import BarberLayout from "../layouts/BarberLayout";
import ReceptionistLayout from "../layouts/ReceptionistLayout";
import { adminRoutes } from "./admin.routes";
import { receptionistRoutes } from "./receptionist.routes";
import { customerRoutes } from "./customer.routes";
import { barberRoutes } from "./barber.routes";
import AdminLoginPage from "../pages/admin/AdminLoginPage";
import BarberDashboardPage from "../pages/barber/BarberDashboardPage";
import { useLanguage } from "../contexts/LanguageContext";

const NotFoundView = () => {
  const { t } = useLanguage();
  return (
    <div className="container" style={{ padding: "100px 0", textAlign: "center" }}>
      <h1>{t("404 - Không tìm thấy", "404 - Page not found")}</h1>
      <p>{t("Trang bạn yêu cầu không tồn tại.", "The page you requested does not exist.")}</p>
    </div>
  );
};

const AdminLayout = lazy(() => import("../layouts/AdminLayout"));

const AdminLoader = () => (
  <div
    style={{
      minHeight: "100vh",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      background: "#fff",
    }}
  >
    <div className="spinner-border text-primary" role="status" aria-hidden="true" />
  </div>
);

export default function AppRoutes() {
  return (
    <Routes>
      {/* Customer Layout - Public pages */}
      <Route path="/" element={<CustomerLayout />}>
        {customerRoutes.map((route) => (
          <Route key={route.path} path={route.path} element={route.element}>
            {/* @ts-ignore */}
            {route.children?.map((child: any) => (
              <Route key={child.path} path={child.path} element={child.element} />
            ))}
          </Route>
        ))}
        {/* Catch all - redirect to home */}
        <Route
          path="*"
          element={<NotFoundView />}
        />
      </Route>

      {/* Admin Login - Public */}
      <Route path="/admin/login" element={<AdminLoginPage />} />

      {/* Admin Layout - Protected pages */}
      <Route
        path="/admin"
        element={
          <Suspense fallback={<AdminLoader />}>
            <AdminLayout />
          </Suspense>
        }
      >
        <Route index element={<Navigate to="dashboard" replace />} />
        {adminRoutes.map((route) => (
          <Route key={route.path} path={route.path} element={route.element} />
        ))}
      </Route>

      {/* Barber Layout - Protected pages */}
      <Route path="/barber" element={<BarberLayout />}>
        <Route index element={<BarberDashboardPage />} />
        {barberRoutes.map((route) => (
          <Route key={route.path} path={route.path} element={route.element} />
        ))}
      </Route>

      {/* Receptionist Layout - Protected pages */}
      <Route
        path="/receptionist"
        element={
          <Suspense fallback={<AdminLoader />}>
            <ReceptionistLayout />
          </Suspense>
        }
      >
        <Route index element={<Navigate to="dashboard" replace />} />
        {receptionistRoutes.map((route) => (
          <Route key={route.path} path={route.path} element={route.element} />
        ))}
      </Route>
    </Routes>
  );
}