import { Link } from "react-router-dom";
import { tl, useLanguage } from "../../contexts/LanguageContext";

const getServices = () => [
  {
    icon: "icon-icon-1-9",
    title: tl("Gội đầu thư giãn", "Relaxing Hair Wash"),
    description: tl("Làm sạch tóc và da đầu kết hợp massage nhẹ nhàng, mang đến cảm giác thư giãn.", "Deep-cleansing for hair and scalp with a gentle massage for pure relaxation."),
  },
  {
    icon: "icon-icon-1-2",
    title: tl("Tạo kiểu tóc", "Hair Styling"),
    description: tl("Sấy và tạo kiểu với các sản phẩm chuyên dụng, giúp mái tóc luôn gọn gàng và giữ nếp.", "Blow-dry and styling with professional products to keep your hair neat and in shape."),
  },
  {
    icon: "icon-icon-1-6",
    title: tl("Uốn tóc nam", "Men's Perm"),
    description: tl("Uốn tóc theo nhiều phong cách hiện đại như Hàn Quốc, Layer hoặc Undercut.", "Perms in a variety of modern styles such as Korean, Layered or Undercut."),
  },
  {
    icon: "icon-icon-1-3",
    title: tl("Nhuộm tóc thời trang", "Fashion Hair Coloring"),
    description: tl("Cập nhật những màu tóc xu hướng với sản phẩm nhuộm chất lượng cao.", "Stay on trend with the latest hair colors, using high-quality dyes."),
  },
  {
    icon: "icon-icon-1-1",
    title: tl("Duỗi tóc nam", "Men's Hair Straightening"),
    description: tl("Giúp mái tóc thẳng tự nhiên, mềm mượt và dễ tạo kiểu mỗi ngày.", "Naturally straight, silky-smooth hair that is easy to style every day."),
  },
  {
    icon: "icon-icon-1-8",
    title: tl("Chăm sóc tóc chuyên sâu", "Intensive Hair Care"),
    description: tl("Phục hồi tóc hư tổn, bổ sung dưỡng chất giúp tóc chắc khỏe và bóng mượt.", "Repairs damaged hair and replenishes nutrients for strong, glossy locks."),
  },
];

export default function MoreServicesSection() {
  const { t } = useLanguage();
  const services = getServices();
  return (
    <section className="services-1 section-padding">
      <div className="container">
        <div className="row">
          <div className="col-md-12">
            <div className="section-head text-center">
              <div className="section-subtitle">{t("Dịch vụ của chúng tôi", "Our Services")}</div>
              <div className="section-title">{t("Chúng tôi còn cung cấp", "What Else We Offer")}</div>
            </div>
          </div>
        </div>
        <div className="row">
          {services.map((service, index) => (
            <div className="col-md-4" key={index}>
              <div className="item">
                <Link to="/services">
                  <span className={`icon ${service.icon}`}></span>
                  <h5>{service.title}</h5>
                  <p>{service.description}</p>
                  <div className="shape">
                    <span className={`icon ${service.icon}`}></span>
                  </div>
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
