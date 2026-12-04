import SchedulePage from "../pages/admin/schedule/SchedulePage";
import DashboardPage from "../pages/admin/dashboard/DashboardPage";
import BookingListPage from "../pages/admin/bookings/BookingListPage";
import BookingDetailPage from "../pages/admin/bookings/BookingDetailPage";
import UserListPage from "../pages/admin/users/UserListPage";
import ServiceListPage from "../pages/admin/service/ServiceListPage";
import RevenuePage from "../pages/admin/revenue/RevenuePage";
import EmployeeListPage from "../pages/admin/employees/EmployeeListPage";
import ServiceCategoryListPage from "../pages/admin/service/category/ServiceCategoryListPage";
import InvoiceListPage from "../pages/admin/invoices/InvoiceListPage";
import WalletManagementPage from "../pages/admin/wallet/WalletManagementPage";
import SalaryListPage from "../pages/admin/salaries/SalaryListPage";
import VoucherPage from "../pages/admin/voucher/VoucherPage";
import ReviewListPage from "../pages/admin/review/ReviewListPage";
import { lazy } from "react";

const ChatSupportPage = lazy(() => import("../pages/receptionist/ChatSupportPage"));

export const adminRoutes = [
  { path: "dashboard", element: <DashboardPage /> },
  { path: "schedule", element: <SchedulePage /> },
  { path: "bookings", element: <BookingListPage /> },
  { path: "bookings/:id", element: <BookingDetailPage /> },
  { path: "users", element: <UserListPage /> },
  { path: "employees", element: <EmployeeListPage /> },
  { path: "services", element: <ServiceListPage /> },
  { path: "revenue", element: <RevenuePage /> },
  { path: "service-categories", element: <ServiceCategoryListPage /> },
  { path: "salaries", element: <SalaryListPage /> },
  { path: "withdraw-requests", element: <WalletManagementPage /> },
  { path: "invoices", element: <InvoiceListPage /> },
  { path: "vouchers", element: <VoucherPage /> },
  { path: "reviews", element: <ReviewListPage /> },
  { path: "chat", element: <ChatSupportPage /> },
];