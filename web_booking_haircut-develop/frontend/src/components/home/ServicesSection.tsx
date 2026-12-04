import { tl, useLanguage } from "../../contexts/LanguageContext";

const getServices = () => [
  {
    image: "/customer/img/services/2.jpg",
    title: tl("Cắt tóc", "Haircut"),
    description: tl("Cắt tóc theo yêu cầu, tư vấn kiểu phù hợp khuôn mặt và phong cách cá nhân.", "Custom haircuts with expert advice on styles that suit your face shape and personal taste."),
    price: "150.000đ",
    icon: "icon-icon-1-6",
  },
  {
    image: "/customer/img/services/1.jpg",
    title: tl("Uốn Tóc", "Perm"),
    description: tl("Uốn tóc chuyên nghiệp, tạo kiểu theo phong cách hiện đại, giữ nếp bền đẹp và tự nhiên.", "Professional perms with modern styling for long-lasting, natural-looking curls."),
    price: "100.000đ",
    icon: "icon-icon-1-2",
  },
  {
    image: "/customer/img/services/3.jpg",
    title: tl("Nhuộm Tóc", "Hair Coloring"),
    description: tl("Nhuộm tóc chuyên nghiệp, tạo kiểu theo phong cách hiện đại, giữ nếp bền đẹp và tự nhiên.", "Professional hair coloring with modern styling for rich, long-lasting, natural-looking results."),
    price: "80.000đ",
    icon: "icon-icon-1-8",
  },
];

export default function ServicesSection() {
  const { t } = useLanguage();
  const services = getServices();
  return (
    <section className="barber-services section-padding">
      <div className="container">
        <div className="row">
          <div className="col-md-12">
            <div className="section-head text-center">
              <div className="section-subtitle">{t("Những gì chúng tôi cung cấp", "What We Offer")}</div>
              <div className="section-title">{t("Dịch vụ cắt tóc", "Haircut Services")}</div>
            </div>
          </div>
        </div>
        <div className="row">
          {services.map((service, index) => (
            <div key={index} className="col-md-4">
              <div className="item">
                <div className="position-re o-hidden">
                  <img src={service.image} alt="" />
                </div>
                <div className="con">
                  <div className={`icon ${service.icon}`}></div>
                  <h5>{service.title}</h5>
                  <div className="line"></div>
                  <div className="row">
                    <div className="col-md-12 text-center">
                      <div className="permalink">{service.description}</div>
                      <h6>{service.price}</h6>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
