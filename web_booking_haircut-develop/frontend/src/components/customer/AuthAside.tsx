import { useLanguage } from "../../contexts/LanguageContext";

// Cột giới thiệu bên trái của trang Đăng nhập / Đăng ký
export default function AuthAside({ mode }: { mode: "login" | "register" }) {
  const { t } = useLanguage();
  return (
    <aside className="vf-auth-aside">
      <div className="vf-auth-brand">
        <span className="crest">
          <i className="ti-cut" />
        </span>
        <div>
          <strong>VINTAGE FADE</strong>
          <span>BARBER SHOP</span>
        </div>
      </div>

      <div>
        <h2>
          {mode === "login" ? t("Chào mừng", "Welcome") : t("Gia nhập", "Join the")}
          <br />
          <em>{mode === "login" ? t("Quý ông trở lại", "back, gentleman") : t("Câu lạc bộ Vintage Fade", "Vintage Fade club")}</em>
        </h2>
        <p>
          {mode === "login"
            ? t(
                "Đăng nhập để xem lịch hẹn, quản lý ví và đặt lịch cùng thợ yêu thích chỉ trong vài giây.",
                "Sign in to view your appointments, manage your wallet and book your favourite barber in seconds."
              )
            : t(
                "Tạo tài khoản miễn phí để giữ lịch ưu tiên, nhận ưu đãi và theo dõi lịch sử chăm sóc của bạn.",
                "Create a free account to hold priority slots, receive offers and keep track of your grooming history."
              )}
        </p>
      </div>

      <ul className="vf-auth-perks">
        <li>
          <i className="ti-calendar" />
          {t("Đặt lịch online 24/7, chọn đúng thợ quen", "Book online 24/7 with your preferred barber")}
        </li>
        <li>
          <i className="ti-wallet" />
          {t("Ví điện tử tích hợp, thanh toán cọc nhanh", "Built-in wallet for quick deposits")}
        </li>
        <li>
          <i className="ti-star" />
          {t("Ưu đãi & voucher dành riêng cho thành viên", "Exclusive member offers & vouchers")}
        </li>
      </ul>
    </aside>
  );
}
