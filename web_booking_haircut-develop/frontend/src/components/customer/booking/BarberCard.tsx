import type { IBarberWithRelations } from "../../../types/barber";
import { useLanguage } from "../../../contexts/LanguageContext";

interface BarberCardProps {
  barber: IBarberWithRelations;
  isSelected: boolean;
  onSelect: () => void;
  isAvailable?: boolean;
}

const FALLBACK_AVATAR = "https://via.placeholder.com/100x100?text=Avatar";

export default function BarberCard({
  barber,
  isSelected,
  onSelect,
  isAvailable = true,
}: BarberCardProps) {
  const { t } = useLanguage();
  return (
    <>
      <button
        type="button"
        className={`bc-root ${isSelected ? "is-selected" : ""} ${!isAvailable ? "opacity-60 cursor-not-allowed bg-gray-50 border-gray-200 grayscale-[0.3]" : ""}`}
        onClick={() => { if (isAvailable) onSelect(); }}
        aria-pressed={isSelected}
        disabled={!isAvailable}
      >
        <span className="bc-indicator" aria-hidden>
          {isSelected ? "✓" : ""}
        </span>
        <Avatar
          src={barber.avatar}
          alt={barber.fullName}
        />
        <div className="bc-body">
          <h3 className="bc-name" style={!isAvailable ? { color: '#6b7280' } : {}}>
            {barber.fullName || (barber as any).name || (barber as any).full_name}
            {!isAvailable && <span className="block mt-1 text-xs font-semibold text-red-500" style={{ display: 'block', marginTop: '4px', fontSize: '12px', color: '#ef4444' }}>{t("Không có khung giờ trống", "No available time slots")}</span>}
          </h3>
          <p className="bc-desc" style={!isAvailable ? { color: '#9ca3af' } : {}}>{barber.description || t("Thợ cắt tóc", "Barber")}</p>
          <div className="bc-meta-row">
            <RatingStars
              value={barber.averageRating}
              count={barber.totalReviews}
            />
          </div>
        </div>
      </button>
    </>
  );
}

function Avatar({
  src,
  alt,
}: {
  src?: string;
  alt: string;
}) {
  return (
    <div className="bc-avatar-wrap">
      <img src={src || FALLBACK_AVATAR} alt={alt} className="bc-avatar" />
    </div>
  );
}

function RatingStars({ value, count }: { value: number; count: number }) {
  return (
    <div className="bc-rating">
      <svg fill="currentColor" viewBox="0 0 20 20" aria-hidden>
        <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.286 3.969a1 1 0 00.95.69h4.178c.969 0 1.371 1.24.588 1.81l-3.382 2.46a1 1 0 00-.364 1.118l1.287 3.97c.299.921-.756 1.688-1.539 1.118L10 14.347l-3.382 2.46c-.783.57-1.838-.197-1.539-1.118l1.287-3.97a1 1 0 00-.364-1.118L2.62 8.14c-.783-.57-.38-1.81.588-1.81h4.178a1 1 0 00.95-.69l1.286-3.969z" />
      </svg>
      <span className="bc-rating-value">{value}</span>
      <span className="bc-rating-count">({count})</span>
    </div>
  );
}