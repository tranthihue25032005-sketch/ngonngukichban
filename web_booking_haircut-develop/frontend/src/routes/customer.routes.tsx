import HomePage from "../pages/customer/HomePage";
import LoginPage from "../pages/customer/LoginPage";
import RegisterPage from "../pages/customer/RegisterPage";
import PostDetailPage from "../pages/customer/PostDetailPage";
import AboutPage from "../pages/customer/AboutPage";
import ServicesPage from "../pages/customer/ServicesPage";
import BookingPage from "../pages/customer/BookingPage";
import BookingSuccessPage from "../pages/customer/BookingSuccessPage";
import ProfilePage from "../pages/customer/ProfilePage";
import HistoryPage from "../pages/customer/HistoryPage";
import ContactPage from "../pages/customer/ContactPage";
import PricingPage from "../pages/customer/PricingPage";
import PaymentResultPage from "../pages/customer/PaymentResultPage";
import InvoicePaymentResultPage from "../pages/customer/InvoicePaymentResultPage";
import AIHairstylePage from "../pages/customer/AIHairstylePage";
import WalletPage from "../pages/customer/WalletPage";
import Protected from "../components/Protected";
import BookingDetailPage from "../pages/customer/BookingDetailPage";
import { useLanguage } from "../contexts/LanguageContext";

const PlaceholderPage = ({ vi, en }: { vi: string; en: string }) => {
  const { t } = useLanguage();
  return (
    <div className="container" style={{ padding: "100px 0", textAlign: "center" }}>
      <h1>{t(vi, en)}</h1>
      <p>{t("Trang đang được xây dựng...", "Page under construction...")}</p>
    </div>
  );
};

export const customerRoutes = [
  {
    path: "ai-stylist",
    element: <Protected><AIHairstylePage /></Protected>,
  },
  {
    path: "user/wallet",
    element: <Protected><WalletPage /></Protected>,
  },
  {
    path: "",
    element: <HomePage />,
  },
  {
    path: "login",
    element: <LoginPage />,
  },
  {
    path: "register",
    element: <RegisterPage />,
  },
  {
    path: "about",
    element: <AboutPage />,
  },
  {
    path: "services",
    element: <ServicesPage />,
  },
  {
    path: "booking",
    element: <BookingPage />,
  },
  {
    path: "booking/success",
    element: <BookingSuccessPage />,
  },

  {
    path: "payment-result",
    element: <PaymentResultPage />,
  },
  {
    path: "invoice-payment-result",
    element: <InvoicePaymentResultPage />,
  },
  {
    path: "pricing",
    element: <PricingPage />,
  },
  {
    path: "portfolio",
    element: <PlaceholderPage vi="Danh mục" en="Portfolio" />,
  },
  {
    path: "team",
    element: <PlaceholderPage vi="Đội ngũ" en="Our Team" />,
  },
  {
    path: "contact",
    element: <ContactPage />,
  },
  {
    path: "faq",
    element: <PlaceholderPage vi="Câu hỏi thường gặp" en="FAQ" />,
  },
  {
    path: "team-details",
    element: <PlaceholderPage vi="Chi tiết đội ngũ" en="Team Details" />,
  },
  {
    path: "post",
    element: <PlaceholderPage vi="Bài viết chi tiết" en="Post Details" />,
  },
  {
    path: "404",
    element: <PlaceholderPage vi="404 - Không tìm thấy" en="404 - Not Found" />,
  },
  {
    path: "coming-soon",
    element: <PlaceholderPage vi="Sắp ra mắt" en="Coming Soon" />,
  },
  {
    path: "post/:id",
    element: <PostDetailPage />,
  },
  {
    path: "contact",
    element: <PlaceholderPage vi="Liên hệ" en="Contact" />,
  },
  {
    path: "user/profile",
    element: <ProfilePage />,
  },
  {
    path: "user/history",
    element: <HistoryPage />,
  },
  {
    path: "user/history/:id",
    element: <Protected><BookingDetailPage /></Protected>,
  },
];