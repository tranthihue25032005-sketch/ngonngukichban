import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { reviewService } from "../../services/review.service";
import { useLanguage } from "../../contexts/LanguageContext";
import "../../assets/reviews-showcase.css";

// "Nguyễn Văn An" -> "Nguyễn Văn A." (ẩn bớt tên thật của khách)
export const maskName = (full?: string, fallback = "Khách hàng") => {
  const parts = (full || "").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return fallback;
  if (parts.length === 1) return parts[0];
  const last = parts[parts.length - 1];
  return `${parts.slice(0, -1).join(" ")} ${last.charAt(0).toUpperCase()}.`;
};

const Stars = ({ value }: { value: number }) => (
  <span className="vf-rv-stars" aria-label={`${value}/5`}>
    {[1, 2, 3, 4, 5].map((i) => (
      <i key={i} className={i <= Math.round(value) ? "is-on" : ""}>
        ★
      </i>
    ))}
  </span>
);

export default function ReviewsShowcase({ compact = false }: { compact?: boolean }) {
  const { t, lang } = useLanguage();
  const trackRef = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(false);

  const { data: reviewsRaw } = useQuery({
    queryKey: ["reviews_showcase"],
    queryFn: () => reviewService.getReviewsByBarberId(undefined, 40),
    staleTime: 5 * 60 * 1000,
  });
  const { data: summary } = useQuery({
    queryKey: ["reviews_summary"],
    queryFn: () => reviewService.getSummary(),
    staleTime: 5 * 60 * 1000,
  });

  // Chỉ lấy đánh giá tốt (>= 4 sao) có nội dung để khoe lên web
  const reviews = useMemo(
    () =>
      (reviewsRaw || [])
        .filter((r: any) => Number(r.barberRating) >= 4 && (r.comment || "").trim().length >= 8)
        .slice(0, 12),
    [reviewsRaw]
  );

  const scrollByCard = (dir: 1 | -1) => {
    const el = trackRef.current;
    if (!el) return;
    const card = el.querySelector<HTMLElement>(".vf-rv-card");
    const step = (card?.offsetWidth || 320) + 18;
    const atEnd = dir === 1 && el.scrollLeft + el.clientWidth >= el.scrollWidth - 8;
    if (atEnd) el.scrollTo({ left: 0, behavior: "smooth" });
    else el.scrollBy({ left: dir * step, behavior: "smooth" });
  };

  // Tự trượt nhẹ sau mỗi 5 giây, dừng khi rê chuột vào
  useEffect(() => {
    if (paused || reviews.length < 3) return;
    const id = setInterval(() => scrollByCard(1), 5000);
    return () => clearInterval(id);
  }, [paused, reviews.length]);

  if (reviews.length === 0) return null;

  const total = summary?.approved || reviews.length;
  const average = summary?.average || 5;
  const dist = summary?.distribution || {};
  const maxDist = Math.max(1, ...[1, 2, 3, 4, 5].map((s) => Number(dist[String(s)] || 0)));

  return (
    <section className={`vf-glass-panel vf-rv-section${compact ? " is-compact" : ""}`}>
      <div className="vf-rv-head">
        <div>
          <div className="vf-section-kicker">{t("KHÁCH HÀNG ĐÁNH GIÁ", "CUSTOMER REVIEWS")}</div>
          <h2 className="vf-section-heading" style={{ marginBottom: 6 }}>
            {t("Lời Khen Từ", "Words From Our")} <em>{t("Quý Ông Đã Trải Nghiệm", "Gentlemen")}</em>
          </h2>
          <p className="vf-section-desc" style={{ margin: 0 }}>
            {t(
              "Những đánh giá thật, được kiểm duyệt từ khách hàng sau mỗi lần cắt tại Vintage Fade.",
              "Real, moderated reviews from clients after every visit to Vintage Fade."
            )}
          </p>
        </div>

        <div className="vf-rv-score">
          <div className="vf-rv-score-num">{average.toFixed(1)}</div>
          <div>
            <Stars value={average} />
            <div className="vf-rv-score-sub">
              {t(`${total} đánh giá`, `${total} review${total === 1 ? "" : "s"}`)}
            </div>
          </div>
          <div className="vf-rv-bars" aria-hidden="true">
            {[5, 4, 3, 2, 1].map((s) => (
              <div key={s} className="vf-rv-bar-row">
                <span>{s}</span>
                <div className="vf-rv-bar">
                  <div style={{ width: `${(Number(dist[String(s)] || 0) / maxDist) * 100}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div
        className="vf-rv-wrap"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
      >
        <button type="button" className="vf-rv-nav is-prev" onClick={() => scrollByCard(-1)} aria-label="Previous">
          ‹
        </button>
        <div className="vf-rv-track" ref={trackRef}>
          {reviews.map((r: any) => {
            const name = maskName(r.customer?.fullName, t("Khách hàng", "Customer"));
            const barber = r.barber?.employee?.user?.fullName;
            const services: string[] = Array.from(
              new Set(
                (r.serviceReviews || [])
                  .map((sr: any) => sr.bookingService?.service?.name)
                  .filter(Boolean)
              )
            ) as string[];
            return (
              <article key={r.id} className="vf-rv-card">
                <div className="vf-rv-quote-mark">“</div>
                <Stars value={Number(r.barberRating)} />
                <p className="vf-rv-text">{r.comment}</p>
                <div className="vf-rv-author">
                  {r.customer?.avatarUrl ? (
                    <img src={r.customer.avatarUrl} alt={name} />
                  ) : (
                    <span className="vf-rv-avatar">{name.charAt(0).toUpperCase()}</span>
                  )}
                  <div>
                    <strong>{name}</strong>
                    <span>
                      {barber ? `${t("Thợ", "Barber")}: ${barber}` : ""}
                      {barber && services.length ? " · " : ""}
                      {services.slice(0, 2).join(", ")}
                    </span>
                  </div>
                  <time>{new Date(r.createdAt).toLocaleDateString(lang === "en" ? "en-GB" : "vi-VN")}</time>
                </div>
              </article>
            );
          })}
        </div>
        <button type="button" className="vf-rv-nav is-next" onClick={() => scrollByCard(1)} aria-label="Next">
          ›
        </button>
      </div>
    </section>
  );
}
