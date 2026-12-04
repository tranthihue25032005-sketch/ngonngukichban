import { useState, useEffect } from "react";
import { useBooking } from "../../../contexts/useBooking";
import { useServices } from "../../../hooks/useService";
import { useServiceCategories } from "../../../hooks/useServiceCategory";
import {
  MAX_TOTAL_SERVICES,
  effectiveMaxForService,
  mutexStatusForService,
} from "../../../lib/serviceLimits";
import ServiceCard from "./ServiceCard";
import { useLanguage } from "../../../contexts/LanguageContext";

interface ServiceSelectorProps {
  title?: string;
}

// Danh sách dịch vụ được nhóm theo danh mục (category)
export default function ServiceSelector({
  title: titleProp,
}: ServiceSelectorProps) {
  const { t } = useLanguage();
  const title = titleProp ?? t("Chọn dịch vụ", "Choose services");
  const { data: services = [], isLoading } = useServices({ status: "ACTIVE" });
  const { data: categories = [] } = useServiceCategories({ status: "ACTIVE" });
  const { selectedServiceIds, toggleService, setServicesIds } = useBooking();

  const [selectedCategories, setSelectedCategories] = useState<number[]>([]);
  const [selectedPriceRanges, setSelectedPriceRanges] = useState<string[]>([]);
  const [isCategoryOpen, setIsCategoryOpen] = useState(false);
  const [isPriceOpen, setIsPriceOpen] = useState(false);

  const isMaxed = selectedServiceIds.length >= MAX_TOTAL_SERVICES;

  const filteredServices = services.filter((s) => {
    if (selectedCategories.length > 0 && !selectedCategories.includes(s.category_id)) {
      return false;
    }
    if (selectedPriceRanges.length > 0) {
      const matchPrice = selectedPriceRanges.some((range) => {
        if (range === "under100" && s.price < 100000) return true;
        if (range === "100to200" && s.price >= 100000 && s.price <= 200000) return true;
        if (range === "over200" && s.price > 200000) return true;
        return false;
      });
      if (!matchPrice) return false;
    }
    return true;
  });

  const toggleCategory = (id: number) => {
    setSelectedCategories((prev) =>
      prev.includes(id) ? prev.filter((catId) => catId !== id) : [...prev, id]
    );
  };

  const togglePriceRange = (range: string) => {
    setSelectedPriceRanges((prev) =>
      prev.includes(range) ? prev.filter((r) => r !== range) : [...prev, range]
    );
  };

  // Gom services theo category, bỏ qua service không có category hợp lệ.
  const grouped = categories
    .map((category) => {
      const inCategory = filteredServices.filter((s) => s.category_id === category.id);
      const selectedCount = inCategory.filter((s) =>
        selectedServiceIds.includes(s.id),
      ).length;
      // Enrich từng service với categoryName để helper effectiveMaxForService xài.
      const enriched = inCategory.map((s) => ({
        id: s.id,
        name: s.name,
        category_id: s.category_id,
        categoryName: category.name,
        status: s.status,
        service: s,
      }));
      return {
        category,
        services: enriched,
        selectedCount,
      };
    })
    .filter((g) => g.services.length > 0);

  // Phiên bản phẳng cho helper effectiveMaxForService (cần categoryName).
  const flatForCap = grouped.flatMap((g) =>
    g.services.map((s) => ({
      id: s.id,
      name: s.name,
      categoryName: s.categoryName,
    })),
  );

  return (
    <>

      <div className="ss-card">
        <div className="ss-header">
          <div className="ss-header-left">
            <span className="ss-bar" />
            <h2 className="ss-title">{title}</h2>
          </div>
          <span className="ss-count">
            {t("Đã chọn ", "Selected ")}<strong>{selectedServiceIds.length}</strong> / {MAX_TOTAL_SERVICES}
          </span>
        </div>

        <div className="d-flex gap-3 flex-column flex-md-row" style={{ padding: "16px 0", borderBottom: "1px solid #eaeaea" }}>
          {/* Category Dropdown */}
          <div style={{ flex: 1, position: "relative" }}>
            <button
              type="button"
              style={{ 
                height: "44px", 
                backgroundColor: "#fff", 
                border: "1px solid #d9d9d9", 
                borderRadius: "8px", 
                padding: "0 16px",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                cursor: "pointer",
                width: "100%",
                color: "#333",
                fontSize: "14px",
                fontWeight: "500",
                boxShadow: "0 2px 4px rgba(0,0,0,0.02)",
                transition: "all 0.2s"
              }}
              onClick={() => { setIsCategoryOpen(!isCategoryOpen); setIsPriceOpen(false); }}
              onMouseOver={(e) => e.currentTarget.style.borderColor = "#C8A97E"}
              onMouseOut={(e) => e.currentTarget.style.borderColor = "#d9d9d9"}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ color: "#C8A97E" }}>
                  <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"></polygon>
                </svg>
                <span>
                  {selectedCategories.length > 0
                    ? t(`Đã chọn ${selectedCategories.length} danh mục`, `${selectedCategories.length} ${selectedCategories.length === 1 ? "category" : "categories"} selected`)
                    : t("Lọc theo danh mục", "Filter by category")}
                </span>
              </div>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#999" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ transform: isCategoryOpen ? "rotate(180deg)" : "rotate(0)", transition: "transform 0.2s" }}>
                <polyline points="6 9 12 15 18 9"></polyline>
              </svg>
            </button>
            {isCategoryOpen && (
              <>
                <div 
                  style={{ position: "fixed", inset: 0, zIndex: 9 }} 
                  onClick={() => setIsCategoryOpen(false)} 
                />
                <div style={{ position: "absolute", top: "100%", left: 0, right: 0, zIndex: 10, background: "#fafafa", border: "1px solid #eaeaea", borderRadius: "8px", marginTop: "4px", padding: "8px 0", boxShadow: "0 4px 12px rgba(0,0,0,0.1)", maxHeight: "300px", overflowY: "auto" }}>
                  <label 
                    style={{ display: "flex", alignItems: "center", gap: "8px", padding: "8px 16px", cursor: "pointer", transition: "background 0.2s", fontWeight: "600", fontSize: "14px", margin: 0 }}
                    onMouseOver={(e) => (e.currentTarget.style.background = "rgba(200, 169, 126, 0.1)")}
                    onMouseOut={(e) => (e.currentTarget.style.background = "transparent")}
                  >
                    <input 
                      type="checkbox" 
                      checked={selectedCategories.length === 0}
                      onChange={() => setSelectedCategories([])}
                      style={{ cursor: "pointer", width: "16px", height: "16px", accentColor: "#C8A97E" }}
                    />
                    {t("Tất cả danh mục", "All categories")}
                  </label>
                  {categories.map((c) => (
                    <label
                      key={c.id} 
                      className="custom-dropdown-item"
                      style={{ display: "flex", alignItems: "center", gap: "8px", padding: "8px 16px", cursor: "pointer", transition: "background 0.2s", fontWeight: "600", fontSize: "14px", margin: 0 }}
                      onMouseOver={(e) => (e.currentTarget.style.background = "rgba(200, 169, 126, 0.1)")}
                      onMouseOut={(e) => (e.currentTarget.style.background = "transparent")}
                    >
                      <input 
                        type="checkbox" 
                        checked={selectedCategories.includes(c.id)}
                        onChange={() => toggleCategory(c.id)}
                        style={{ cursor: "pointer", width: "16px", height: "16px", accentColor: "#C8A97E" }}
                      />
                      {c.name}
                    </label>
                  ))}
                </div>
              </>
            )}
          </div>

          {/* Price Dropdown */}
          <div style={{ flex: 1, position: "relative" }}>
            <button
              type="button"
              style={{ 
                height: "44px", 
                backgroundColor: "#fff", 
                border: "1px solid #d9d9d9", 
                borderRadius: "8px", 
                padding: "0 16px",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                cursor: "pointer",
                width: "100%",
                color: "#333",
                fontSize: "14px",
                fontWeight: "500",
                boxShadow: "0 2px 4px rgba(0,0,0,0.02)",
                transition: "all 0.2s"
              }}
              onClick={() => { setIsPriceOpen(!isPriceOpen); setIsCategoryOpen(false); }}
              onMouseOver={(e) => e.currentTarget.style.borderColor = "#C8A97E"}
              onMouseOut={(e) => e.currentTarget.style.borderColor = "#d9d9d9"}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ color: "#C8A97E" }}>
                  <line x1="12" y1="1" x2="12" y2="23"></line><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path>
                </svg>
                <span>
                  {selectedPriceRanges.length > 0
                    ? t(`Đã chọn ${selectedPriceRanges.length} mức giá`, `${selectedPriceRanges.length} price ${selectedPriceRanges.length === 1 ? "range" : "ranges"} selected`)
                    : t("Lọc theo mức giá", "Filter by price")}
                </span>
              </div>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#999" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ transform: isPriceOpen ? "rotate(180deg)" : "rotate(0)", transition: "transform 0.2s" }}>
                <polyline points="6 9 12 15 18 9"></polyline>
              </svg>
            </button>
            {isPriceOpen && (
              <>
                <div 
                  style={{ position: "fixed", inset: 0, zIndex: 9 }} 
                  onClick={() => setIsPriceOpen(false)} 
                />
                <div style={{ position: "absolute", top: "100%", left: 0, right: 0, zIndex: 10, background: "#fafafa", border: "1px solid #eaeaea", borderRadius: "8px", marginTop: "4px", padding: "8px 0", boxShadow: "0 4px 12px rgba(0,0,0,0.1)" }}>
                  <label 
                    style={{ display: "flex", alignItems: "center", gap: "8px", padding: "8px 16px", cursor: "pointer", transition: "background 0.2s", fontWeight: "600", fontSize: "14px", margin: 0 }}
                    onMouseOver={(e) => (e.currentTarget.style.background = "rgba(200, 169, 126, 0.1)")}
                    onMouseOut={(e) => (e.currentTarget.style.background = "transparent")}
                  >
                    <input 
                      type="checkbox" 
                      checked={selectedPriceRanges.length === 0}
                      onChange={() => setSelectedPriceRanges([])}
                      style={{ cursor: "pointer", width: "16px", height: "16px", accentColor: "#C8A97E" }}
                    />
                    {t("Tất cả mức giá", "All price ranges")}
                  </label>
                  {[
                    { value: "under100", label: t("Dưới 100.000đ", "Under 100.000đ") },
                    { value: "100to200", label: t("100.000đ - 200.000đ", "100.000đ - 200.000đ") },
                    { value: "over200", label: t("Trên 200.000đ", "Over 200.000đ") },
                  ].map((option) => (
                    <label 
                      key={option.value}
                      style={{ display: "flex", alignItems: "center", gap: "8px", padding: "8px 16px", cursor: "pointer", transition: "background 0.2s", fontWeight: "600", fontSize: "14px", margin: 0 }}
                      onMouseOver={(e) => (e.currentTarget.style.background = "rgba(200, 169, 126, 0.1)")}
                      onMouseOut={(e) => (e.currentTarget.style.background = "transparent")}
                    >
                      <input 
                        type="checkbox" 
                        checked={selectedPriceRanges.includes(option.value)}
                        onChange={() => togglePriceRange(option.value)}
                        style={{ cursor: "pointer", width: "16px", height: "16px", accentColor: "#C8A97E" }}
                      />
                      {option.label}
                    </label>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>

        {isLoading ? (
          <div className="ss-empty">{t("Đang tải danh sách dịch vụ...", "Loading services...")}</div>
        ) : grouped.length === 0 ? (
          <div className="ss-empty">
            <p>{t("Không tìm thấy dịch vụ nào phù hợp với bộ lọc.", "No services match your filters.")}</p>
            <button 
              className="button-4 mt-2" 
              onClick={() => { setSelectedCategories([]); setSelectedPriceRanges([]); }}
              style={{ padding: "8px 16px" }}
            >
              <span>{t("Xóa bộ lọc", "Clear filters")}</span>
            </button>
          </div>
        ) : (
          grouped.map((group) => (
            <CategoryBlock
              key={group.category.id}
              name={group.category.name}
              totalCount={group.services.length}
              selectedCount={group.selectedCount}
              isMaxed={isMaxed}
              services={group.services}
              selectedServiceIds={selectedServiceIds}
              allServicesForCap={flatForCap}
              onToggle={toggleService}
              onSetServices={setServicesIds}
              isForcedOpen={selectedCategories.includes(group.category.id)}
              isForcedClosed={selectedCategories.length === 0}
            />
          ))
        )}
      </div>
    </>
  );
}

interface EnrichedService {
  id: number;
  name: string;
  category_id: number;
  categoryName: string;
  status: string;
  service: import("../../../types/service").IService;
}

interface CategoryBlockProps {
  name: string;
  totalCount: number;
  selectedCount: number;
  isMaxed: boolean;
  services: EnrichedService[];
  selectedServiceIds: number[];
  allServicesForCap: { id: number; name: string; categoryName: string }[];
  onToggle: (id: number) => void;
  onSetServices: (ids: number[]) => void;
  isForcedOpen?: boolean;
  isForcedClosed?: boolean;
}

function CategoryBlock({
  name,
  totalCount,
  selectedCount,
  isMaxed,
  services,
  selectedServiceIds,
  allServicesForCap,
  onToggle,
  onSetServices,
  isForcedOpen,
  isForcedClosed,
}: CategoryBlockProps) {
  const { t } = useLanguage();
  // Dịch lý do disable từ serviceLimits (tiếng Việt giữ nguyên nếu không có bản dịch)
  const reasonEn: Record<string, string> = {
    "Bạn đã chọn Combo (bao gồm cắt) nên không thể chọn cắt lẻ.": "You have selected a Combo that includes a haircut, so you can't select a standalone haircut.",
    "Bạn đã chọn Combo (bao gồm gội) nên không thể chọn gội lẻ.": "You have selected a Combo that includes a shampoo, so you can't select a standalone shampoo.",
    "Bạn đã chọn Combo (bao gồm ráy tai) nên không thể chọn lẻ.": "You have selected a Combo that includes ear cleaning, so you can't select it separately.",
    "Bạn đã chọn Combo (bao gồm chăm sóc da) nên không thể chọn lẻ.": "You have selected a Combo that includes skin care, so you can't select it separately.",
    "Bạn đã chọn dịch vụ lẻ (Cắt/Gội) có trong Combo này. Vui lòng bỏ chọn dịch vụ lẻ trước.": "You have selected standalone services (Haircut/Shampoo) included in this Combo. Please deselect them first.",
    "Cắt": "Haircut",
    "Uốn": "Perm",
    "Nhuộm": "Hair coloring",
    "Thư giãn và chăm sóc da": "Relaxation & skin care",
    "Chỉ được chọn 1 dịch vụ gội": "You can only select 1 shampoo service",
    "Dưỡng tóc": "Hair treatment",
    "Combo": "Combo",
  };
  // Mở mặc định nếu category có DV đang được chọn — UX rule.
  const [open, setOpen] = useState(selectedCount > 0);
  const hasSelection = selectedCount > 0;

  useEffect(() => {
    if (isForcedOpen) {
      setOpen(true);
    }
  }, [isForcedOpen]);

  useEffect(() => {
    if (isForcedClosed) {
      setOpen(false);
    }
  }, [isForcedClosed]);

  return (
    <div className="ss-cat-block">
      <button
        type="button"
        className="ss-cat-toggle"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <span className="ss-cat-toggle-left">
          <span className="ss-cat-bullet" aria-hidden />
          <h3 className="ss-cat-name">{name}</h3>
          <span
            className={`ss-cat-meta${hasSelection ? " has-selection" : ""}`}
          >
            ({selectedCount}/{totalCount})
          </span>
        </span>
        <span className={`ss-cat-arrow${open ? " is-open" : ""}`} aria-hidden>
          ▼
        </span>
      </button>
      {open && (
        <div className="ss-cat-body-grid">
          {services.map((entry) => {
            const service = entry.service;
            const isSelected = selectedServiceIds.includes(entry.id);
            // Lấy giới hạn tối đa (cap) dựa trên rules cấu hình và các dịch vụ đã chọn
            const cap = effectiveMaxForService(
              {
                id: entry.id,
                categoryName: entry.categoryName,
                name: entry.name,
              },
              selectedServiceIds,
              allServicesForCap,
            );
            const categoryAtCap = selectedCount >= cap;
            const mutex = mutexStatusForService(
              {
                id: entry.id,
                categoryName: entry.categoryName,
                name: entry.name,
              },
              selectedServiceIds,
              allServicesForCap,
            );
            const isRadioMode = cap === 1;
            const disabled =
              !isSelected &&
              (service.status !== "ACTIVE" ||
                (isRadioMode ? (isMaxed && !categoryAtCap) : (isMaxed || categoryAtCap)) ||
                mutex.disabled);
            const disabledReason =
              service.status !== "ACTIVE"
                ? t("Dịch vụ đang tạm dừng", "This service is temporarily unavailable")
                : (isMaxed && (!isRadioMode || !categoryAtCap))
                  ? t(`Đã đạt tối đa ${MAX_TOTAL_SERVICES} dịch vụ trong 1 booking`, `You can book up to ${MAX_TOTAL_SERVICES} services per booking`)
                  : mutex.disabled && mutex.reason
                    ? t(mutex.reason, reasonEn[mutex.reason] ?? mutex.reason)
                    : (categoryAtCap && !isRadioMode)
                      ? t(`Danh mục "${name}" chỉ được chọn tối đa ${cap}`, `You can select at most ${cap} from the "${name}" category`)
                      : undefined;
            return (
              <ServiceCard
                key={entry.id}
                service={service}
                isSelected={isSelected}
                disabled={disabled}
                disabledReason={disabledReason}
                onToggle={() => {
                  if (isSelected) {
                    onToggle(entry.id);
                  } else {
                    if (isRadioMode && categoryAtCap) {
                      // Thay vì disable, tự động bỏ chọn dịch vụ cũ trong cùng danh mục
                      const otherInCat = services.find(s => selectedServiceIds.includes(s.id));
                      if (otherInCat) {
                        const newIds = selectedServiceIds.filter(id => id !== otherInCat.id);
                        newIds.push(entry.id);
                        onSetServices(newIds);
                      } else {
                        onToggle(entry.id);
                      }
                    } else {
                      onToggle(entry.id);
                    }
                  }
                }}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}