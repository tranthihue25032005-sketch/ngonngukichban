import { useEffect } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { getServices } from "../../services/service.service";
import { reviewService } from "../../services/review.service";
import { Rate, Skeleton, Empty, Avatar } from "antd";
import { UserOutlined, StarFilled } from "@ant-design/icons";
import { formatVnd } from "../../lib/helper";
import { useBookingNavigation } from "../../hooks/useBookingNavigation";
import Atelier3DScene from "../../components/customer/Atelier3DScene";
import { useLanguage } from "../../contexts/LanguageContext";

const getAtelierPillars = (t: (vi: string, en: string) => string) => [
  {
    num: "01",
    title: t("Kỹ Nghệ Thủ Công", "Handcrafted Mastery"),
    desc: t("Từng đường kéo, nếp fade và phom tóc đều được đo đạc tinh chỉnh theo cấu trúc đầu và chất tóc riêng của từng quý ông.", "Every snip, fade and silhouette is precisely tailored to each gentleman's head shape and hair type."),
  },
  {
    num: "02",
    title: t("Sản Phẩm Chính Hãng", "Authentic Products"),
    desc: t("100% sáp tạo kiểu, thuốc uốn nhuộm và tinh dầu dưỡng tóc nhập khẩu cao cấp, an toàn tuyệt đối cho da đầu.", "100% premium imported styling wax, perm and color products and hair-nourishing oils, completely safe for your scalp."),
  },
  {
    num: "03",
    title: t("Không Gian Cổ Điển", "Classic Atmosphere"),
    desc: t("Nội thất gỗ óc chó, da bò cognac, ánh đèn Edison ấm áp và âm nhạc cổ điển giúp bạn thư giãn trọn vẹn mỗi lần ghé tiệm.", "Walnut wood interiors, cognac leather, warm Edison lighting and classical music let you fully unwind every time you visit."),
  },
];

export default function AboutPage() {
  const { t } = useLanguage();
  const handleBookingClick = useBookingNavigation();
  const pillars = getAtelierPillars(t);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const { data: servicesData, isLoading: isLoadingServices } = useQuery({
    queryKey: ["services_about"],
    queryFn: getServices,
  });

  const { data: reviewsData, isLoading: isLoadingReviews } = useQuery({
    queryKey: ["reviews_about"],
    queryFn: () => reviewService.getReviewsByBarberId(),
    staleTime: 0,
    refetchOnMount: true,
    refetchOnWindowFocus: true,
  });

  const getReviewsForService = (serviceId: number) => {
    return (
      reviewsData?.filter((r: any) => {
        if (!r.serviceReviews || !Array.isArray(r.serviceReviews)) return false;
        return r.serviceReviews.some((sr: any) => sr.bookingService?.service?.id === serviceId);
      }) || []
    );
  };

  const topServices =
    servicesData?.filter((service) => getReviewsForService(service.id).length > 0) || [];

  return (
    <div className="vf-subpage-root vf-subpage-about">
      <Atelier3DScene variant="about" />

      <div className="vf-subpage-content">
        {/* Editorial 3D Hero */}
        <section className="vf-subpage-hero">
          <div className="vf-subpage-container">
            <div className="vf-subpage-hero-inner">
              <div className="vf-3d-eyebrow">{t("CÂU CHUYỆN THƯƠNG HIỆU · TỪ 2006", "OUR BRAND STORY · SINCE 2006")}</div>
              <h1 className="vf-3d-headline">
                {t("Nghệ Thuật", "The Art of")}
                <br />
                <em>{t("Tạo Hình Quý Ông", "Gentleman's Grooming")}</em>
              </h1>
              <p className="vf-3d-lead">
                {t("Hơn 17 năm gìn giữ tinh hoa nghề Barber thủ công giữa lòng Hà Nội — nơi mỗi mái tóc là một tuyên ngôn phong thái riêng biệt.", "For over 17 years, we have preserved the finest traditions of handcrafted barbering in the heart of Hanoi — where every haircut is a statement of personal style.")}
              </p>
              <div className="vf-3d-actions">
                <a
                  href="/booking"
                  onClick={handleBookingClick}
                  className="vf-3d-primary-btn"
                >
                  <span>{t("Đặt lịch hẹn", "Book an Appointment")}</span>
                  <i className="ti-arrow-right" />
                </a>
                <Link to="/services" className="vf-3d-ghost-link">
                  <span>{t("Khám phá dịch vụ", "Explore Services")}</span>
                  <i className="ti-arrow-top-right" />
                </Link>
              </div>
              <div className="vf-subpage-hero-meta">
                <div className="vf-subpage-hero-chip">
                  <strong>17+</strong> {t("Năm kinh nghiệm", "Years of experience")}
                </div>
                <div className="vf-subpage-hero-chip">
                  <strong>4.9★</strong> {t("Hài lòng khách hàng", "Customer satisfaction")}
                </div>
                <div className="vf-subpage-hero-chip">
                  <strong>125 Cầu Giấy</strong> {t("Hà Nội", "Hanoi")}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Nội dung chính trên nền 3D Atelier */}
        <div className="vf-subpage-body">
          <div className="vf-subpage-container">
            {/* 3 Giá trị cốt lõi */}
            <div className="vf-about-pillars">
              {pillars.map((item) => (
                <div key={item.num} className="vf-glass-panel vf-about-pillar">
                  <div className="vf-about-pillar-num">{item.num}</div>
                  <h3>{item.title}</h3>
                  <p>{item.desc}</p>
                </div>
              ))}
            </div>

            {/* Câu chuyện nhà sáng lập Trần Xuân Dũng */}
            <div className="vf-glass-panel vf-about-story-grid">
              <div className="vf-about-story-photo">
                <img src="/customer/img/about3.jpg" alt={t("Không gian Vintage Fade Barber", "Vintage Fade Barber interior")} />
              </div>
              <div>
                <div className="vf-section-kicker">{t("17 NĂM KINH NGHIỆM", "17 YEARS OF EXPERIENCE")}</div>
                <h2 className="vf-section-heading">
                  {t("Làm cho mọi quý ông", "Helping every gentleman")}
                  <br />
                  <em>{t("tỏa sáng từ năm 2006", "shine since 2006")}</em>
                </h2>
                <p className="vf-section-desc" style={{ marginBottom: "22px" }}>
                  {t("Hãy đến trải nghiệm không gian Barber cổ điển đích thực cho mọi nhu cầu về tóc và râu. Với hơn một thập kỷ tận tâm phục vụ, Vintage Fade Barber tự hào mang đến cảm giác thư thái, sự chỉn chu trong từng đường kéo và phong cách vượt thời gian.", "Come and experience an authentic classic barbershop for all your hair and beard needs. With over a decade of dedicated service, Vintage Fade Barber is proud to offer a relaxing atmosphere, meticulous attention in every cut and timeless style.")}
                </p>
                <ul className="vf-fp-checklist">
                  <li>{t("Đội ngũ Master Barber chuyên nghiệp, đào tạo bài bản", "A professional team of Master Barbers with formal training")}</li>
                  <li>{t("Tư vấn kiểu tóc hài hòa gương mặt cùng công nghệ AI Stylist", "Face-flattering hairstyle consultation powered by AI Stylist technology")}</li>
                  <li>{t("Quy trình gội dưỡng sinh & khăn nóng chuẩn Gentleman Club", "Wellness hair wash & hot towel ritual in true Gentleman's Club style")}</li>
                </ul>
                <div className="vf-fp-founder">
                  <img
                    src="/customer/img/signature.svg"
                    alt={t("Chữ ký nhà sáng lập", "Founder's signature")}
                    className="vf-fp-signature"
                  />
                  <div>
                    <div className="vf-fp-founder-role">{t("Nhà sáng lập · Master Barber", "Founder · Master Barber")}</div>
                    <div className="vf-fp-founder-name">Trần Xuân Dũng</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Trải nghiệm dịch vụ & Đánh giá thực tế từ khách hàng */}
            <div style={{ marginBottom: "30px" }}>
              <div className="vf-section-kicker">{t("CẢM NHẬN THỰC TẾ", "REAL CUSTOMER FEEDBACK")}</div>
              <h2 className="vf-section-heading">
                {t("Dịch Vụ & ", "Services & ")}<em>{t("Đánh Giá Khách Hàng", "Customer Reviews")}</em>
              </h2>
              <p className="vf-section-desc" style={{ maxWidth: "640px" }}>
                {t("Những phản hồi chân thực được ghi nhận sau mỗi lượt trải nghiệm trực tiếp tại Vintage Fade Barber.", "Genuine feedback collected after every in-person visit to Vintage Fade Barber.")}
              </p>
            </div>

            <div>
              {isLoadingServices || isLoadingReviews ? (
                Array.from({ length: 2 }).map((_, i) => (
                  <div
                    key={i}
                    className="vf-glass-panel"
                    style={{ padding: "30px", marginBottom: "28px" }}
                  >
                    <Skeleton active paragraph={{ rows: 5 }} />
                  </div>
                ))
              ) : topServices.length > 0 ? (
                topServices.map((service: any, index: number) => {
                  const serviceReviews = getReviewsForService(service.id);
                  const topServiceReviews = [...serviceReviews].sort((a: any, b: any) => {
                    const dateA = new Date(a.createdAt || a.created_at || 0).getTime();
                    const dateB = new Date(b.createdAt || b.created_at || 0).getTime();
                    return dateB - dateA;
                  });
                  const avgScore =
                    serviceReviews.length > 0
                      ? (
                          serviceReviews.reduce(
                            (acc: number, review: any) =>
                              acc +
                              (review.serviceReviews?.find(
                                (sr: any) => sr.bookingService?.service?.id === service.id
                              )?.rating ||
                                review.service_rating ||
                                5),
                            0
                          ) / serviceReviews.length
                        ).toFixed(1)
                      : null;

                  return (
                    <div
                      key={service.id ?? index}
                      className="vf-glass-panel"
                      style={{ overflow: "hidden", marginBottom: "30px" }}
                    >
                      {/* Thông tin dịch vụ */}
                      <div
                        style={{
                          display: "flex",
                          flexWrap: "wrap",
                          gap: "24px",
                          padding: "28px 30px",
                          borderBottom: "1px solid rgba(223, 192, 143, 0.16)",
                          alignItems: "center",
                        }}
                      >
                        <div style={{ flex: "0 0 112px" }}>
                          {service.imageUrl || service.image_url ? (
                            <div
                              style={{
                                width: "112px",
                                height: "112px",
                                borderRadius: "6px",
                                overflow: "hidden",
                                border: "1px solid rgba(223, 192, 143, 0.34)",
                              }}
                            >
                              <img
                                src={service.imageUrl || service.image_url}
                                alt={service.name || service.serviceName}
                                style={{ width: "100%", height: "100%", objectFit: "cover" }}
                              />
                            </div>
                          ) : (
                            <div
                              style={{
                                width: "100px",
                                height: "100px",
                                borderRadius: "50%",
                                background: "rgba(223, 192, 143, 0.1)",
                                display: "flex",
                                justifyContent: "center",
                                alignItems: "center",
                                border: "1px solid rgba(223, 192, 143, 0.5)",
                              }}
                            >
                              <span
                                className="icon icon-icon-1-6"
                                style={{ fontSize: "38px", color: "#dfc08f" }}
                              />
                            </div>
                          )}
                        </div>

                        <div style={{ flex: 1, minWidth: "240px" }}>
                          <h3
                            style={{
                              fontFamily: '"Playfair Display", Georgia, serif',
                              color: "#ffffff",
                              margin: "0 0 8px",
                              fontSize: "24px",
                              display: "flex",
                              alignItems: "center",
                              flexWrap: "wrap",
                              gap: "12px",
                            }}
                          >
                            <span>{service.name || service.serviceName}</span>
                            {avgScore && (
                              <span
                                style={{
                                  display: "inline-flex",
                                  alignItems: "center",
                                  gap: "5px",
                                  fontSize: "14px",
                                  fontFamily: '"Be Vietnam Pro", sans-serif',
                                  padding: "3px 10px",
                                  borderRadius: "999px",
                                  background: "rgba(223, 192, 143, 0.14)",
                                  border: "1px solid rgba(223, 192, 143, 0.34)",
                                }}
                              >
                                <StarFilled style={{ color: "#facc15", fontSize: "13px" }} />
                                <strong style={{ color: "#ffffff" }}>{avgScore}</strong>
                                <span style={{ color: "rgba(255,255,255,0.62)" }}>
                                  ({serviceReviews.length})
                                </span>
                              </span>
                            )}
                          </h3>
                          <p
                            style={{
                              color: "rgba(255,255,255,0.68)",
                              margin: "0 0 18px",
                              fontSize: "14.5px",
                              lineHeight: 1.65,
                            }}
                          >
                            {service.description ||
                              t("Dịch vụ cắt tóc chất lượng cao, mang lại trải nghiệm thư giãn tuyệt vời.", "A high-quality haircut service that delivers a wonderfully relaxing experience.")}
                          </p>
                          <div
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              alignItems: "center",
                              flexWrap: "wrap",
                              gap: "14px",
                            }}
                          >
                            <span
                              style={{
                                fontSize: "22px",
                                fontWeight: 700,
                                color: "#dfc08f",
                              }}
                            >
                              {formatVnd(service.price)}
                            </span>
                            <Link
                              to={`/booking?serviceId=${service.id}`}
                              className="vf-3d-primary-btn"
                              style={{ height: "42px", padding: "0 20px", fontSize: "11.5px" }}
                            >
                              <span>{t("Đặt lịch ngay", "Book Now")}</span>
                              <i className="ti-arrow-right" />
                            </Link>
                          </div>
                        </div>
                      </div>

                      {/* Danh sách đánh giá của dịch vụ */}
                      <div style={{ padding: "26px 30px", background: "rgba(10, 7, 5, 0.45)" }}>
                        <div
                          style={{
                            color: "#dfc08f",
                            marginBottom: "18px",
                            fontSize: "13px",
                            fontWeight: 700,
                            letterSpacing: "1.6px",
                            textTransform: "uppercase",
                          }}
                        >
                          {t("Đánh giá barber & dịch vụ", "Barber & service reviews")} ({serviceReviews.length})
                        </div>

                        {topServiceReviews.length > 0 ? (
                          <div className="row vf-about-review-scroll">
                            {topServiceReviews.map((review: any, rIndex: number) => (
                              <div className="col-md-6 mb-4" key={rIndex}>
                                <div
                                  className="vf-glass-subcard"
                                  style={{ padding: "18px", display: "flex", gap: "14px", height: "100%" }}
                                >
                                  <Avatar
                                    size={42}
                                    src={review.customer?.avatarUrl || review.customer?.avatar}
                                    icon={<UserOutlined />}
                                    style={{
                                      border: "1px solid rgba(223, 192, 143, 0.5)",
                                      flexShrink: 0,
                                    }}
                                  />
                                  <div style={{ flex: 1, minWidth: 0 }}>
                                    <div
                                      style={{
                                        fontSize: "14.5px",
                                        color: "#ffffff",
                                        fontWeight: 600,
                                        marginBottom: "6px",
                                      }}
                                    >
                                      {review.customer?.fullName ||
                                        review.customer?.name ||
                                        t("Khách hàng", "Customer")}
                                    </div>
                                    <div
                                      style={{
                                        display: "flex",
                                        alignItems: "center",
                                        gap: "8px",
                                        marginBottom: "3px",
                                      }}
                                    >
                                      <span
                                        style={{
                                          color: "rgba(255,255,255,0.58)",
                                          fontSize: "12px",
                                          minWidth: "56px",
                                        }}
                                      >
                                        {t("Thợ cắt:", "Barber:")}
                                      </span>
                                      <Rate
                                        disabled
                                        value={review.barberRating || review.barber_rating || 5}
                                        style={{ color: "#dfc08f", fontSize: "12px" }}
                                      />
                                    </div>
                                    <div
                                      style={{
                                        display: "flex",
                                        alignItems: "center",
                                        gap: "8px",
                                        marginBottom: "8px",
                                      }}
                                    >
                                      <span
                                        style={{
                                          color: "rgba(255,255,255,0.58)",
                                          fontSize: "12px",
                                          minWidth: "56px",
                                        }}
                                      >
                                        {t("Dịch vụ:", "Service:")}
                                      </span>
                                      <Rate
                                        disabled
                                        value={
                                          review.serviceReviews?.find(
                                            (sr: any) =>
                                              sr.bookingService?.service?.id === service.id
                                          )?.rating ||
                                          review.service_rating ||
                                          5
                                        }
                                        style={{ color: "#dfc08f", fontSize: "12px" }}
                                      />
                                    </div>

                                    {review.comment && (
                                      <div
                                        style={{
                                          color: "rgba(255,255,255,0.76)",
                                          fontSize: "13.5px",
                                          lineHeight: 1.6,
                                          marginTop: "6px",
                                        }}
                                      >
                                        “{review.comment}”
                                      </div>
                                    )}

                                    {(review.imageUrl || review.image_url) && (
                                      <div
                                        style={{
                                          marginTop: "10px",
                                          width: "96px",
                                          height: "96px",
                                          borderRadius: "4px",
                                          overflow: "hidden",
                                          border: "1px solid rgba(223, 192, 143, 0.3)",
                                        }}
                                      >
                                        <img
                                          src={review.imageUrl || review.image_url}
                                          alt={t("Ảnh đánh giá khách hàng", "Customer review photo")}
                                          style={{
                                            width: "100%",
                                            height: "100%",
                                            objectFit: "cover",
                                          }}
                                        />
                                      </div>
                                    )}
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <Empty
                            description={
                              <span style={{ color: "rgba(255,255,255,0.55)" }}>
                                {t("Chưa có đánh giá nào cho dịch vụ này", "No reviews for this service yet")}
                              </span>
                            }
                            image={Empty.PRESENTED_IMAGE_SIMPLE}
                          />
                        )}
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="vf-glass-panel" style={{ padding: "48px 24px", textAlign: "center" }}>
                  <Empty
                    description={
                      <span style={{ color: "rgba(255,255,255,0.68)" }}>
                        {t("Các đánh giá dịch vụ đang được cập nhật.", "Service reviews are being updated.")}
                      </span>
                    }
                    image={Empty.PRESENTED_IMAGE_SIMPLE}
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
