import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useSearchServices, useServices } from "../../hooks/useService";
import { useServiceCategories } from "../../hooks/useServiceCategory";
import { reviewService } from "../../services/review.service";
import { useQuery } from "@tanstack/react-query";
import ServiceCard from "../../components/customer/ServiceCard";
import { formatVND } from "../../lib/helper";
import { useBookingNavigation } from "../../hooks/useBookingNavigation";
import Atelier3DScene from "../../components/customer/Atelier3DScene";
import { useLanguage } from "../../contexts/LanguageContext";

export default function ServicesPage() {
  const { t } = useLanguage();
  const handleBookingClick = useBookingNavigation();
  const { data: services = [], isLoading, isError, error } = useServices({ status: "ACTIVE" });
  const { data: categories = [] } = useServiceCategories({ status: "ACTIVE" });

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const { data: reviewsData } = useQuery({
    queryKey: ["reviews_services"],
    queryFn: () => reviewService.getReviewsByBarberId(),
    staleTime: 5 * 60 * 1000,
  });

  const [selectedCategory, setSelectedCategory] = useState<string>("");
  const [priceRange, setPriceRange] = useState("");
  const [searchKeyword, setSearchKeyword] = useState("");
  const [debouncedKeyword, setDebouncedKeyword] = useState("");
  const [isCategoryOpen, setIsCategoryOpen] = useState(false);
  const [isPriceOpen, setIsPriceOpen] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedKeyword(searchKeyword.trim());
    }, 200);
    return () => clearTimeout(timer);
  }, [searchKeyword]);

  const isSearching = debouncedKeyword.length > 0;
  const priceBounds =
    priceRange === "under100"
      ? { maxPrice: 99999 }
      : priceRange === "100to200"
        ? { minPrice: 100000, maxPrice: 200000 }
        : priceRange === "over200"
          ? { minPrice: 200001 }
          : {};

  const { data: searchResult } = useSearchServices(
    {
      q: debouncedKeyword,
      status: "ACTIVE",
      category_id: selectedCategory ? Number(selectedCategory) : undefined,
      ...priceBounds,
      limit: 100,
    },
    isSearching
  );

  const filteredServices = isSearching
    ? searchResult?.services || []
    : services.filter((s) => {
        if (selectedCategory && s.category_id !== Number(selectedCategory)) {
          return false;
        }
        if (priceRange === "under100" && s.price >= 100000) return false;
        if (priceRange === "100to200" && (s.price < 100000 || s.price > 200000)) return false;
        if (priceRange === "over200" && s.price <= 200000) return false;
        return true;
      });

  const grouped = categories
    .map((category) => {
      const inCategory = filteredServices.filter((s) => s.category_id === category.id);
      return {
        category,
        services: inCategory,
      };
    })
    .filter((g) => g.services.length > 0);

  const [openCats, setOpenCats] = useState<Record<number, boolean>>({});

  return (
    <div className="vf-subpage-root vf-subpage-services">
      <Atelier3DScene variant="services" />

      <div className="vf-subpage-content">
        {/* Editorial 3D Hero */}
        <section className="vf-subpage-hero">
          <div className="vf-subpage-container">
            <div className="vf-subpage-hero-inner">
              <div className="vf-3d-eyebrow">{t("DANH MỤC DỊCH VỤ", "SERVICE MENU")}</div>
              <h1 className="vf-3d-headline">
                {t("Đường Fade Sắc Nét", "Sharp Fades")}
                <br />
                <em>{t("Chuẩn Phong Thái", "With Signature Style")}</em>
              </h1>
              <p className="vf-3d-lead">
                {t("Dịch vụ cắt tóc chuyên nghiệp với nhiều kiểu tóc cổ điển & hiện đại. Đội ngũ Master Barber tư vấn dáng đầu tỉ mỉ cùng dụng cụ và sản phẩm chính hãng.", "Professional haircut services with a wide range of classic & modern styles. Our Master Barbers carefully assess your head shape and use only authentic tools and products.")}
              </p>
              <div className="vf-3d-actions">
                <a
                  href="/booking"
                  onClick={handleBookingClick}
                  className="vf-3d-primary-btn"
                >
                  <span>{t("Đặt lịch ngay", "Book Now")}</span>
                  <i className="ti-arrow-right" />
                </a>
                <Link to="/ai-stylist" className="vf-3d-ghost-link">
                  <span>{t("Thử AI chọn kiểu tóc", "Try AI Hairstyle Match")}</span>
                  <i className="ti-arrow-top-right" />
                </Link>
              </div>
              <div className="vf-subpage-hero-meta">
                <div className="vf-subpage-hero-chip">
                  <strong>{services.length || "20+"}</strong> {t("Liệu trình chuẩn salon", "Salon-standard treatments")}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Nội dung danh mục dịch vụ trên nền 3D */}
        <div className="vf-subpage-body">
          <div className="vf-subpage-container">
            {isLoading ? (
              <div className="vf-glass-panel" style={{ padding: "56px 24px", textAlign: "center" }}>
                <div className="vf-section-kicker">{t("DỊCH VỤ", "SERVICES")}</div>
                <h2 className="vf-section-heading">{t("Đang tải danh sách dịch vụ...", "Loading services...")}</h2>
                <p className="vf-section-desc">{t("Vui lòng chờ trong giây lát.", "Please wait a moment.")}</p>
              </div>
            ) : isError ? (
              <div className="vf-glass-panel" style={{ padding: "40px 28px", textAlign: "center" }}>
                <strong style={{ color: "#fca5a5", fontSize: "17px" }}>
                  {t("Không thể tải danh sách dịch vụ.", "Unable to load the service list.")}
                </strong>
                <p className="vf-section-desc" style={{ marginTop: "8px" }}>
                  {(error as Error)?.message ?? t("Đã có lỗi xảy ra. Vui lòng thử lại sau.", "Something went wrong. Please try again later.")}
                </p>
              </div>
            ) : services.length === 0 ? (
              <div className="vf-glass-panel" style={{ padding: "56px 28px", textAlign: "center" }}>
                <div className="vf-section-kicker">{t("DỊCH VỤ", "SERVICES")}</div>
                <h2 className="vf-section-heading">{t("Hiện chưa có dịch vụ nào", "No services available yet")}</h2>
                <p className="vf-section-desc" style={{ marginBottom: "24px" }}>
                  {t("Chúng tôi đang cập nhật thêm dịch vụ. Bạn có thể quay lại sau hoặc liên hệ trực tiếp để được tư vấn.", "We are adding more services. Please check back later or contact us directly for advice.")}
                </p>
                <Link to="/contact" className="vf-3d-primary-btn">
                  <span>{t("Liên hệ ngay", "Contact Us Now")}</span>
                  <i className="ti-arrow-right" />
                </Link>
              </div>
            ) : (
              <>
                {/* Bộ lọc & Tìm kiếm thông minh Meilisearch trong khung kính obsidian */}
                <div
                  className="vf-glass-panel vf-subpage-interactive"
                  style={{ padding: "28px 30px", marginBottom: "34px", position: "relative", zIndex: 20 }}
                >
                  <div className="mb-3 position-relative">
                    <input
                      type="text"
                      className="vf-glass-input"
                      value={searchKeyword}
                      onChange={(e) => setSearchKeyword(e.target.value)}
                      placeholder={t("Tìm dịch vụ...", "Search services...")}
                    />
                    {searchKeyword && (
                      <button
                        type="button"
                        onClick={() => {
                          setSearchKeyword("");
                          setDebouncedKeyword("");
                        }}
                        aria-label={t("Xóa từ khóa", "Clear keyword")}
                        style={{
                          position: "absolute",
                          right: "14px",
                          top: "50%",
                          transform: "translateY(-50%)",
                          background: "transparent",
                          border: "none",
                          fontSize: "20px",
                          color: "#dfc08f",
                          cursor: "pointer",
                        }}
                      >
                        ×
                      </button>
                    )}
                  </div>

                  {isSearching && searchResult?.meta && (
                    <div
                      className="mb-3 d-flex align-items-center gap-2 flex-wrap"
                      style={{ fontSize: "13px", color: "rgba(255,255,255,0.74)" }}
                    >
                      <span>
                        {t("Tìm thấy", "Found")} <strong style={{ color: "#dfc08f" }}>{searchResult.meta.total}</strong>{" "}
                        {t("dịch vụ phù hợp với từ khóa", searchResult.meta.total === 1 ? "service matching the keyword" : "services matching the keyword")}{" "}
                        <strong style={{ color: "#ffffff" }}>&quot;{searchResult.meta.query}&quot;</strong>
                      </span>
                    </div>
                  )}

                  <div className="d-flex gap-3 flex-column flex-md-row">
                    {/* Lọc theo danh mục */}
                    <div style={{ flex: 1, position: "relative" }}>
                      <div className="ss-cat-block" style={{ marginBottom: 0, overflow: "visible" }}>
                        <button
                          type="button"
                          className="ss-cat-toggle"
                          style={{ height: "52px", padding: "0 18px" }}
                          onClick={() => {
                            setIsCategoryOpen(!isCategoryOpen);
                            setIsPriceOpen(false);
                          }}
                          onBlur={() => setTimeout(() => setIsCategoryOpen(false), 200)}
                        >
                          <span className="ss-cat-toggle-left">
                            <span
                              style={{
                                fontSize: "14.5px",
                                fontWeight: 600,
                                color: "#ffffff",
                                fontFamily: '"Be Vietnam Pro", sans-serif',
                              }}
                            >
                              {selectedCategory
                                ? categories.find((c) => c.id.toString() === selectedCategory)?.name
                                : t("Tất cả danh mục", "All categories")}
                            </span>
                          </span>
                          <span className={`ss-cat-arrow${isCategoryOpen ? " is-open" : ""}`} aria-hidden>
                            ▼
                          </span>
                        </button>
                      </div>
                      {isCategoryOpen && (
                        <div className="vf-glass-dropdown">
                          <div
                            className={`vf-glass-dropdown-item${!selectedCategory ? " is-active" : ""}`}
                            onClick={() => {
                              setSelectedCategory("");
                              setIsCategoryOpen(false);
                              setOpenCats({});
                            }}
                          >
                            {t("Tất cả danh mục", "All categories")}
                          </div>
                          {categories.map((c) => (
                            <div
                              key={c.id}
                              className={`vf-glass-dropdown-item${selectedCategory === c.id.toString() ? " is-active" : ""}`}
                              onClick={() => {
                                setSelectedCategory(c.id.toString());
                                setIsCategoryOpen(false);
                                setOpenCats((prev) => ({ ...prev, [c.id]: true }));
                              }}
                            >
                              {c.name}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Lọc theo khoảng giá */}
                    <div style={{ flex: 1, position: "relative" }}>
                      <div className="ss-cat-block" style={{ marginBottom: 0, overflow: "visible" }}>
                        <button
                          type="button"
                          className="ss-cat-toggle"
                          style={{ height: "52px", padding: "0 18px" }}
                          onClick={() => {
                            setIsPriceOpen(!isPriceOpen);
                            setIsCategoryOpen(false);
                          }}
                          onBlur={() => setTimeout(() => setIsPriceOpen(false), 200)}
                        >
                          <span className="ss-cat-toggle-left">
                            <span
                              style={{
                                fontSize: "14.5px",
                                fontWeight: 600,
                                color: "#ffffff",
                                fontFamily: '"Be Vietnam Pro", sans-serif',
                              }}
                            >
                              {priceRange === "under100"
                                ? t("Dưới 100.000đ", "Under 100.000đ")
                                : priceRange === "100to200"
                                  ? t("100.000đ - 200.000đ", "100.000đ - 200.000đ")
                                  : priceRange === "over200"
                                    ? t("Trên 200.000đ", "Over 200.000đ")
                                    : t("Tất cả mức giá", "All prices")}
                            </span>
                          </span>
                          <span className={`ss-cat-arrow${isPriceOpen ? " is-open" : ""}`} aria-hidden>
                            ▼
                          </span>
                        </button>
                      </div>
                      {isPriceOpen && (
                        <div className="vf-glass-dropdown">
                          {[
                            { val: "", label: t("Tất cả mức giá", "All prices") },
                            { val: "under100", label: t("Dưới 100.000đ", "Under 100.000đ") },
                            { val: "100to200", label: t("100.000đ - 200.000đ", "100.000đ - 200.000đ") },
                            { val: "over200", label: t("Trên 200.000đ", "Over 200.000đ") },
                          ].map((opt) => (
                            <div
                              key={opt.val}
                              className={`vf-glass-dropdown-item${priceRange === opt.val ? " is-active" : ""}`}
                              onClick={() => {
                                setPriceRange(opt.val);
                                setIsPriceOpen(false);
                              }}
                            >
                              {opt.label}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Danh sách nhóm dịch vụ */}
                <div className="services-categories" style={{ width: "100%", margin: "0 auto" }}>
                  {grouped.length === 0 ? (
                    <div className="vf-glass-panel" style={{ padding: "48px 24px", textAlign: "center" }}>
                      <h5 style={{ color: "rgba(255,255,255,0.78)", marginBottom: "20px" }}>
                        {t("Không tìm thấy dịch vụ nào phù hợp với bộ lọc của bạn.", "No services match your filters.")}
                      </h5>
                      <button
                        type="button"
                        className="vf-3d-primary-btn"
                        onClick={() => {
                          setSelectedCategory("");
                          setPriceRange("");
                          setSearchKeyword("");
                          setDebouncedKeyword("");
                        }}
                      >
                        <span>{t("Xóa bộ lọc", "Clear Filters")}</span>
                      </button>
                    </div>
                  ) : (
                    grouped.map((group, groupIdx) => {
                      const category = group.category;
                      const catServices = group.services;
                      const isOpen = isSearching
                        ? true
                        : openCats[category.id] === undefined
                          ? groupIdx === 0
                          : openCats[category.id];
                      return (
                        <div key={category.id} className="ss-cat-block">
                          <button
                            type="button"
                            className="ss-cat-toggle"
                            aria-expanded={isOpen}
                            onClick={() =>
                              setOpenCats((prev) => ({ ...prev, [category.id]: !isOpen }))
                            }
                          >
                            <span className="ss-cat-toggle-left">
                              <span className="ss-cat-bullet" aria-hidden />
                              <h3 className="ss-cat-name">{category.name}</h3>
                              <span className="ss-cat-meta">({catServices.length} {t("dịch vụ", catServices.length === 1 ? "service" : "services")})</span>
                            </span>
                            <span className={`ss-cat-arrow${isOpen ? " is-open" : ""}`} aria-hidden>
                              ▼
                            </span>
                          </button>
                          {isOpen && (
                            <div className="ss-cat-body">
                              <div className="services-grid row m-0">
                                {catServices.map((s) => {
                                  const serviceReviewsList =
                                    reviewsData?.filter((r: any) =>
                                      r.serviceReviews?.some(
                                        (sr: any) => sr.bookingService?.service?.id === s.id
                                      )
                                    ) || [];
                                  const ratingSum = serviceReviewsList.reduce(
                                    (acc: number, r: any) =>
                                      acc +
                                      (r.serviceReviews?.find(
                                        (sr: any) => sr.bookingService?.service?.id === s.id
                                      )?.rating || 5),
                                    0
                                  );
                                  const avgRating =
                                    serviceReviewsList.length > 0
                                      ? ratingSum / serviceReviewsList.length
                                      : undefined;

                                  return (
                                    <div className="col-lg-6 col-md-6 mb-4 px-2" key={s.id}>
                                      <ServiceCard
                                        id={s.id}
                                        title={s.name}
                                        price={formatVND(s.price)}
                                        duration={t(`${s.duration_minutes} phút`, `${s.duration_minutes} min`)}
                                        description={s.description ?? ""}
                                        category={category.name}
                                        status={s.status}
                                        imageUrl={s.image_url}
                                        averageRating={avgRating}
                                        reviewCount={serviceReviewsList.length}
                                      />
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Khối kêu gọi tư vấn cuối trang */}
                <div
                  className="vf-glass-panel"
                  style={{ padding: "36px 28px", textAlign: "center", marginTop: "42px" }}
                >
                  <h3
                    style={{
                      fontFamily: '"Playfair Display", Georgia, serif',
                      fontSize: "26px",
                      color: "#ffffff",
                      margin: "0 0 10px",
                    }}
                  >
                    {t("Cần tư vấn liệu trình phù hợp dáng mặt?", "Need advice on the right treatment for your face shape?")}
                  </h3>
                  <p className="vf-section-desc" style={{ marginBottom: "22px" }}>
                    {t("Liên hệ đội ngũ Master Barber hoặc thử phân tích kiểu tóc bằng AI hoàn toàn miễn phí.", "Contact our Master Barbers or try our AI hairstyle analysis, completely free.")}
                  </p>
                  <div className="vf-fp-center-actions" style={{ marginTop: 0 }}>
                    <Link to="/contact" className="vf-3d-primary-btn">
                      <span>{t("Liên hệ tư vấn", "Contact for Advice")}</span>
                      <i className="ti-arrow-right" />
                    </Link>
                    <Link to="/ai-stylist" className="vf-3d-ghost-link">
                      <span>{t("Phân tích kiểu tóc AI", "AI Hairstyle Analysis")}</span>
                      <i className="ti-arrow-top-right" />
                    </Link>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
