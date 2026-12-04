import { useMemo, useEffect } from "react";
import { USER_ROLE_CUSTOMER } from "../../lib/constants";
import { useSearchParams, useNavigate } from "react-router-dom";
import { BookingProvider } from "../../contexts/BookingContext";
import { useBooking } from "../../contexts/useBooking";
import { useAuth } from "../../contexts/AuthContext";
import CustomerInfoCard from "../../components/customer/booking/CustomerInfoCard";
import ServiceSelector from "../../components/customer/booking/ServiceSelector";
import RemainingBookingSections from "../../components/customer/booking/RemainingBookingSections";
import BookingSummary from "../../components/customer/booking/BookingSummary";
import Atelier3DScene from "../../components/customer/Atelier3DScene";
import { useLanguage, tl } from "../../contexts/LanguageContext";

export default function BookingPage() {
  const [searchParams] = useSearchParams();
  const { user, isAuthenticated, isInitialized } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  // Chặn: chỉ khách hàng (role=customer) mới được đặt lịch
  useEffect(() => {
    if (!isInitialized) return;
    if (!isAuthenticated || user?.role !== USER_ROLE_CUSTOMER) {
      navigate("/login", {
        replace: true,
        state: { from: "/booking", message: tl("Bạn cần đăng nhập để đặt lịch", "Please sign in to book an appointment") },
      });
    }
  }, [isInitialized, isAuthenticated, user, navigate]);

  // ?serviceId=N hoặc ?serviceId=1,2,3 → prefill các DV tương ứng.
  const prefillServiceIds = useMemo<number[] | undefined>(() => {
    const raw = searchParams.get("serviceId");
    if (raw === null) return undefined;
    const ids = raw
      .split(",")
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isFinite(n) && n > 0);
    return ids;
  }, [searchParams]);

  const prefillNote = useMemo<string | undefined>(() => {
    const raw = searchParams.get("note");
    return raw ? raw : undefined;
  }, [searchParams]);

  // Đợi Auth khởi tạo xong mới render
  if (!isInitialized || !isAuthenticated || user?.role !== USER_ROLE_CUSTOMER) return null;

  return (
    <BookingProvider prefillServiceIds={prefillServiceIds} prefillNote={prefillNote}>
      <BookingFlow />
    </BookingProvider>
  );
}

function BookingFlow() {
  const { selectedServiceIds } = useBooking();
  const { t } = useLanguage();
  const hasServices = selectedServiceIds.length > 0;

  return (
    <div className="vf-subpage-root vf-subpage-booking">
      <Atelier3DScene variant="booking" />
      <style>{LAYOUT_STYLES}</style>

      <div className="vf-subpage-content">
        {/* Editorial 3D Hero */}
        <section className="vf-subpage-hero">
          <div className="vf-subpage-container">
            <div className="vf-subpage-hero-inner">
              <div className="vf-3d-eyebrow">{t("ĐẶT LỊCH HẸN TRỰC TUYẾN", "BOOK ONLINE")}</div>
              <h1 className="vf-3d-headline">
                {t("Giữ Ghế Riêng", "Reserve Your Chair")}
                <br />
                <em>{t("Chọn Thợ Yêu Thích", "Choose Your Favorite Barber")}</em>
              </h1>
              <p className="vf-3d-lead" style={{ marginBottom: "18px" }}>
                {t("Trải nghiệm dịch vụ cắt tóc đẳng cấp tại Vintage Fade Barber. Đặt lịch nhanh chóng, chọn đúng khung giờ trống và không cần chờ đợi.", "Enjoy a premium haircut experience at Vintage Fade Barber. Book quickly, pick the exact time slot that suits you, and skip the wait.")}
              </p>
              <div className="vf-subpage-hero-meta" style={{ marginTop: "14px" }}>
                <div className="vf-subpage-hero-chip">
                  <strong>01</strong> {t("Chọn dịch vụ", "Choose services")}
                </div>
                <div className="vf-subpage-hero-chip">
                  <strong>02</strong> {t("Chọn ngày & khung giờ", "Pick a date & time slot")}
                </div>
                <div className="vf-subpage-hero-chip">
                  <strong>03</strong> {t("Chọn Barber & xác nhận", "Choose a barber & confirm")}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Nội dung đặt lịch 2 cột kính khói trên nền 3D Atelier */}
        <div className="bp-wrap">
          <div className="bp-content">
            <div className={`bp-grid ${hasServices ? "is-expanded" : "is-collapsed"}`}>
              <div className="bp-col-main">
                <div id="booking-step-customer">
                  <CustomerInfoCard />
                </div>
                <div id="booking-step-services">
                  <ServiceSelector />
                </div>
                <div id="booking-step-remaining">
                  <RemainingBookingSections />
                </div>
              </div>
              {/* Luôn render BookingSummary nhưng ẩn khi chưa có DV.
                  QUAN TRỌNG: không unmount khi state thay đổi để tránh cancel
                  axios request đang bay (mutation POST /payments) → page reload. */}
              <div
                className="bp-col-side"
                style={{ display: hasServices ? undefined : "none" }}
              >
                <BookingSummary />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

const LAYOUT_STYLES = `
.bp-wrap { min-height: 100vh; background: transparent; transition: padding 0.2s ease; }
.bp-content { max-width: 1220px; margin: 0 auto; padding: 12px 16px 84px; }
@media (min-width: 640px) { .bp-content { padding: 12px 24px 84px; } }
@media (min-width: 1024px) { .bp-content { padding: 12px 36px 96px; } }
.bp-grid { display: grid; grid-template-columns: 1fr; gap: 20px; min-width: 0; }
.bp-grid.is-collapsed {
  max-width: 900px;
  margin: 0 auto;
}
@media (min-width: 1024px) {
  .bp-grid.is-expanded {
    grid-template-columns: 7fr 3fr;
    gap: 24px;
  }
}
.bp-col-main { display: flex; flex-direction: column; gap: 20px; min-width: 0; }
.bp-col-side { min-width: 0; }
@media (min-width: 1024px) {
  .bp-col-side { position: sticky; top: 100px; align-self: start; }
}
`;
