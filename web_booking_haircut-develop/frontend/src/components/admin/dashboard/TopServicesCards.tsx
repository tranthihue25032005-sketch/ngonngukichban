import { useQuery } from "@tanstack/react-query";
import axiosClient from "../../../api/axiosClient";
import type { IService } from "../../../types/service";
import { formatVND } from "../../../lib/helper";
import { useLanguage } from "../../../contexts/LanguageContext";



const PRODUCT_IMAGES = [
  "https://images.unsplash.com/photo-1599351431202-1e0f0137899a?w=600&q=80&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1521590832167-7bcbfaa6381f?w=600&q=80&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1503951914875-452162b0f3f1?w=600&q=80&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1622286342621-4bd786c2447c?w=600&q=80&auto=format&fit=crop",
];

export default function TopServicesCards() {
  const { t } = useLanguage();
  const { data: services = [], isLoading } = useQuery({
    queryKey: ["services"],
    queryFn: async () => {
      const res = await axiosClient.get<IService[]>("/services");
      return res.data;
    },
  });

  if (isLoading) {
    return (
      <div className="d-flex justify-content-center my-5">
        <div className="spinner-border text-primary" role="status" />
      </div>
    );
  }

  return (
    <div className="row">
      {services.slice(0, 4).map((s, idx) => (
        <div key={s.id} className="col-sm-6 col-lg-3">
          <div className="card overflow-hidden">
            <div
              className="position-relative"
              style={{ aspectRatio: "16/10", overflow: "hidden" }}
            >
              <img
                src={PRODUCT_IMAGES[idx % PRODUCT_IMAGES.length]}
                alt={s.name}
                className="card-img-top w-100 h-100"
                style={{ objectFit: "cover" }}
              />
            </div>
            <div className="card-body p-3">
              <div className="d-flex align-items-center justify-content-between">
                <h6 className="fw-semibold fs-4 mb-0">{s.name}</h6>
                <span className="badge bg-primary-subtle text-primary fs-2">
                  {s.duration_minutes} {t("phút", "min")}
                </span>
              </div>
              <p className="text-muted fs-2 mb-2 mt-1 text-truncate" title={s.description}>
                {s.description}
              </p>
              <div className="d-flex align-items-center justify-content-between">
                <span
                  className="fw-bold text-primary"
                  style={{
                    fontSize: "1.25rem",
                    fontFamily:
                      "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
                    fontVariantNumeric: "tabular-nums",
                    letterSpacing: "-0.01em",
                  }}
                >
                  {formatVND(s.price)}
                </span>
                <a className="text-decoration-none fs-2 fw-semibold" href="#">
                  {t("Chi tiết", "Details")} <i className="ti ti-arrow-right"></i>
                </a>
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
