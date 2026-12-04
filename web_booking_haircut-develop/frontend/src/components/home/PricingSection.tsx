import { tl, useLanguage } from "../../contexts/LanguageContext";

const getPricingLeft = () => [
  {
    title: tl("Cắt Master", "Master Cut"),
    price: "200.000đ",
    description: tl("Cắt tóc chuyên sâu với thợ Master, tạo hình tỉ mỉ (60 phút).", "In-depth haircut by a Master barber with meticulous shaping (60 min)."),
  },
  {
    title: tl("Cắt Senior", "Senior Cut"),
    price: "120.000đ",
    description: tl("Cắt tóc chuyên nghiệp, sắc nét từng chi tiết (45 phút).", "Professional haircut, sharp in every detail (45 min)."),
  },
  {
    title: tl("Nhuộm tiêu chuẩn", "Standard Coloring"),
    price: "299.000đ",
    description: tl("Nhuộm màu cơ bản, bền đẹp, thời gian 90 phút.", "Classic hair color, long-lasting and vibrant (90 min)."),
  },
  {
    title: tl("Nhuộm thời trang", "Fashion Coloring"),
    price: "499.000đ",
    description: tl("Nhuộm màu xu hướng nổi bật, cực chất (120 phút).", "Standout trend colors with serious style (120 min)."),
  },
];

const getPricingRight = () => [
  {
    title: tl("Uốn tiêu chuẩn", "Standard Perm"),
    price: "349.000đ",
    description: tl("Uốn nếp Hàn Quốc tự nhiên, dễ tạo kiểu (90 phút).", "Natural Korean-style perm that is easy to style (90 min)."),
  },
  {
    title: tl("Uốn cao cấp", "Premium Perm"),
    price: "499.000đ",
    description: tl("Sử dụng thuốc uốn cao cấp, không gây hư tổn (120 phút).", "Premium perming solution that is gentle on your hair (120 min)."),
  },
  {
    title: tl("Gội thư giãn cổ vai gáy", "Relaxing Wash with Neck & Shoulder Massage"),
    price: "99.000đ",
    description: tl("Massage thư giãn, giảm căng thẳng hiệu quả (45 phút).", "Relaxing massage that effectively relieves stress (45 min)."),
  },
  {
    title: tl("Combo Cắt + Gội dưỡng sinh", "Cut + Wellness Wash Combo"),
    price: "129.000đ",
    description: tl("Gói chăm sóc toàn diện cơ bản được yêu thích (75 phút).", "Our popular essential all-round care package (75 min)."),
  },
];

export default function PricingSection() {
  const { t } = useLanguage();
  const pricingLeft = getPricingLeft();
  const pricingRight = getPricingRight();
  return (
    <section className="barber-pricing section-padding position-re">
      <div className="container">
        <div className="row">
          <div className="col-md-12">
            <div className="section-head text-center">
              <div className="section-subtitle">{t("Bảng giá dịch vụ", "Price List")}</div>
              <div className="section-title">{t("Giá dịch vụ cắt tóc", "Haircut Service Prices")}</div>
            </div>
          </div>
        </div>
        <div className="row">
          <div className="col-md-6">
            {pricingLeft.map((item, index) => (
              <div className="menu-list mb-30" key={index}>
                <div className="item">
                  <div className="flex">
                    <div className="title">{item.title}</div>
                    <div className="dots"></div>
                    <div className="price">{item.price}</div>
                  </div>
                  <p>
                    <i>{item.description}</i>
                  </p>
                </div>
              </div>
            ))}
          </div>
          <div className="col-md-6">
            {pricingRight.map((item, index) => (
              <div className="menu-list mb-30" key={index}>
                <div className="item">
                  <div className="flex">
                    <div className="title">{item.title}</div>
                    <div className="dots"></div>
                    <div className="price">{item.price}</div>
                  </div>
                  <p>
                    <i>{item.description}</i>
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
