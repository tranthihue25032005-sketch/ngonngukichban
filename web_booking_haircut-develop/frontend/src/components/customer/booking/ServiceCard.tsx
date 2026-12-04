import type { IService } from "../../../types/service";
import { formatVnd } from "../../../lib/helper";
import { message } from "antd";
import { useLanguage } from "../../../contexts/LanguageContext";

interface ServiceCardProps {
  service: IService;
  isSelected: boolean;
  disabled: boolean;
  disabledReason?: string;
  onToggle: () => void;
}

export default function ServiceCard({
  service,
  isSelected,
  disabled,
  disabledReason,
  onToggle,
}: ServiceCardProps) {
  const { t } = useLanguage();
  const rootClass = `sc-root${isSelected ? " sc-selected" : ""}${disabled ? " sc-disabled" : ""}`;
  const checkClass = `sc-check${isSelected ? " sc-check-on" : ""}`;
  const nameClass = `sc-name${isSelected ? " sc-name-on" : ""}`;
  const priceClass = `sc-price${isSelected ? " sc-price-on" : ""}`;

  return (
    <>

      <button
        type="button"
        className={rootClass}
        onClick={() => {
          if (disabled && disabledReason) {
            message.warning(disabledReason);
          } else if (!disabled) {
            onToggle();
          }
        }}
        aria-pressed={isSelected}
        title={disabled ? disabledReason : undefined}
      >
        <ServiceImage src={service.image_url} alt={service.name} serviceId={service.id} />
        <div className="sc-body">
          <h3 className={nameClass}>{service.name}</h3>
          {service.description && (
            <div className="sc-desc" style={{ fontSize: "12px", color: "#6b7280", marginTop: "2px", marginBottom: "4px", lineHeight: "1.4" }}>
              {service.description}
            </div>
          )}
          <div className="sc-meta">
            <span className={priceClass}>{formatVnd(service.price)}</span>
            <span className="sc-dot">•</span>
            <span className="sc-duration">{service.duration_minutes} {t("phút", "min")}</span>
          </div>
        </div>
        <span className={checkClass} aria-hidden>
          ✓
        </span>
      </button>
    </>
  );
}

const FALLBACK_IMAGES = [
  "/customer/img/barber.jpg",
  "/customer/img/about.jpg",
  "/customer/img/about2.jpg",
  "/customer/img/about3.jpg",
  "/customer/img/kids.jpg"
];

function ServiceImage({ src, alt, serviceId }: { src?: string; alt: string; serviceId: number }) {
  let finalSrc = src;
  if (!src || src.includes("placehold.co")) {
    finalSrc = FALLBACK_IMAGES[serviceId % FALLBACK_IMAGES.length];
  }

  if (finalSrc) {
    return (
      <div className="sc-image">
        <img 
          src={finalSrc} 
          alt={alt} 
          onError={(e) => {
            (e.currentTarget as HTMLImageElement).src = FALLBACK_IMAGES[serviceId % FALLBACK_IMAGES.length];
          }}
        />
      </div>
    );
  }
  return <div className="sc-image sc-image-fallback">No image</div>;
}