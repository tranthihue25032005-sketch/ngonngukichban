import { lazy } from "react";
import { RouteObject, Navigate } from "react-router-dom";

// Lazy load the pages for receptionist
const ReceptionistDashboardPage = lazy(() => import("../pages/receptionist/ReceptionistDashboardPage"));
const BookingListPage = lazy(() => import("../pages/receptionist/bookings/BookingListPage"));
const BookingDetailPage = lazy(() => import("../pages/receptionist/bookings/BookingDetailPage"));
const CustomerListPage = lazy(() => import("../pages/receptionist/customers/CustomerListPage"));
const PaymentListPage = lazy(() => import("../pages/receptionist/payments/PaymentListPage"));
const ChatSupportPage = lazy(() => import("../pages/receptionist/ChatSupportPage"));

export const receptionistRoutes: RouteObject[] = [
  {
    path: "dashboard",
    element: <ReceptionistDashboardPage />,
  },
  {
    path: "bookings",
    element: <BookingListPage />,
  },
  {
    path: "bookings/:id",
    element: <BookingDetailPage />,
  },
  {
    path: "customers",
    element: <CustomerListPage />,
  },
  {
    path: "payments",
    element: <PaymentListPage />,
  },
  {
    path: "*",
    element: <Navigate to="dashboard" replace />,
  },
  {
    path: "chat",
    element: <ChatSupportPage />,
  },
];
