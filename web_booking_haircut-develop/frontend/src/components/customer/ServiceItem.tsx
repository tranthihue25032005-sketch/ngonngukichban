import { useBookingNavigation } from "../../hooks/useBookingNavigation";
import { useLanguage } from "../../contexts/LanguageContext";

interface ServiceItemProps {
  id?: string | number;
  title: string;
  price: string;
  duration: string;
  description?: string;
  category: string;
  status?: string;
}

export default function ServiceItem({
  id,
  title,
  price,
  duration,
  description,
  category,
  status,
}: ServiceItemProps) {
  const { t } = useLanguage();
  const goBooking = useBookingNavigation(typeof id === "number" ? id : null);
  return (
    <div className="menu-list mb-10" id={id ? `service-${id}` : undefined}>
      <div className="item">
        <div className="flex">
          <div className="title">{title}</div>
          <div className="dots"></div>
          <div className="price">{price}</div>
        </div>
        <p>
          <i>{description}</i>
        </p>
        <div className="service-meta">
          <span className="meta-chip">{category}</span>
          <span className="meta-sep">—</span>
          <span className="meta-duration">{duration}</span>
          {status ? (
            <>
              <span className="meta-sep">—</span>
              <span className={`meta-status meta-status--${status.toLowerCase()}`}>
                {status}
              </span>
            </>
          ) : null}
        </div>
        <button type="button" onClick={goBooking} className="button-4 mt-15">
          <span>{t("Đặt lịch", "Book Now")}</span>
        </button>
      </div>
    </div>
  );
}
