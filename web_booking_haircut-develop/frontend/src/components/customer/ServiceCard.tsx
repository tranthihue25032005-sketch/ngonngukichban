import { useBookingNavigation } from "../../hooks/useBookingNavigation";
import { StarFilled } from "@ant-design/icons";
import { useLanguage } from "../../contexts/LanguageContext";

interface ServiceCardProps {
  id: number;
  title: string;
  price: string;
  duration: string;
  description?: string;
  category: string;
  status?: string;
  imageUrl?: string;
  averageRating?: number;
  reviewCount?: number;
}

const FALLBACK_IMAGES = [
  "/customer/img/barber.jpg",
  "/customer/img/about.jpg",
  "/customer/img/about2.jpg",
  "/customer/img/about3.jpg",
  "/customer/img/kids.jpg"
];

function getImageUrl(id: number, providedUrl?: string) {
  // If the provided URL is a placeholder (e.g. from placehold.co) or empty, use a random real photo
  if (!providedUrl || providedUrl.includes("placehold.co")) {
    return FALLBACK_IMAGES[id % FALLBACK_IMAGES.length];
  }
  return providedUrl;
}
export default function ServiceCard({
  id,
  title,
  price,
  duration,
  description,
  category,
  imageUrl,
  averageRating,
  reviewCount,
}: ServiceCardProps) {
  const { t } = useLanguage();
  const goBooking = useBookingNavigation(id);
  return (
    <div className="service-card" id={`service-${id}`}>
      <div className="service-card__media">
        <img
          src={getImageUrl(id, imageUrl)}
          alt={title}
          loading="lazy"
          onError={(e) => {
            (e.currentTarget as HTMLImageElement).src = FALLBACK_IMAGES[id % FALLBACK_IMAGES.length];
          }}
        />
        <span className="service-card__category">{category}</span>
      </div>
      <div className="service-card__body">
        <h3 className="service-card__title">{title}</h3>
        <p className="service-card__desc">{description}</p>
        <div className="service-card__meta">
          <span className="service-card__duration" style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <span><i className="ti-timer" /> {duration}</span>
            {averageRating !== undefined && reviewCount !== undefined && reviewCount > 0 && (
              <span style={{ display: "inline-flex", alignItems: "center", gap: "4px", fontFamily: "system-ui, -apple-system, sans-serif" }}>
                <StarFilled style={{ color: "#fadb14", fontSize: "14px" }} />
                <span className="service-card__rating-val" style={{ color: "#333", fontWeight: 600, fontSize: "14px" }}>{averageRating.toFixed(1)}</span>
                <span className="service-card__rating-cnt" style={{ color: "#8c8c8c", fontSize: "14px" }}>({reviewCount})</span>
              </span>
            )}
          </span>
        </div>
        <div className="service-card__footer">
          <div className="service-card__price">{price}</div>
          <button type="button" onClick={goBooking} className="button-4" style={{ borderRadius: "30px" }}>
            <span>{t("Đặt lịch", "Book Now")}</span>
          </button>
        </div>
      </div>
    </div>
  );
}