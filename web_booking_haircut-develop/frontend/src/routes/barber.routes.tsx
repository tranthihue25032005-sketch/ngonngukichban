import BarberDashboardPage from "../pages/barber/BarberDashboardPage";
import BarberRevenuePage from "../pages/barber/BarberRevenuePage";
import BarberViewSchedulePage from "../pages/barber/BarberViewSchedulePage";
import BarberReviewPage from "../pages/barber/BarberReviewPage";
import BarberProfilePage from "../pages/barber/BarberProfilePage";

export const barberRoutes = [
  { path: "dashboard", element: <BarberDashboardPage /> },
  { path: "view-schedule", element: <BarberViewSchedulePage /> },
  { path: "revenue", element: <BarberRevenuePage /> },
  { path: "reviews", element: <BarberReviewPage /> },
  { path: "profile", element: <BarberProfilePage /> },
];
