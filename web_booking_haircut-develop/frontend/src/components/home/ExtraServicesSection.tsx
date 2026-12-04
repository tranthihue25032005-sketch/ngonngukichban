import { useBookingNavigation } from "../../hooks/useBookingNavigation";
import { tl, useLanguage } from "../../contexts/LanguageContext";

const getExtraServices = () => [
  {
    image: "/customer/img/barber.jpg",
    title: tl("Combo Quý Ông", "Gentleman's Combo"),
    description:
      tl("Combo quý ông bao gồm: Tư vấn kiểu tóc hợp khuôn mặt + Cắt tạo kiểu + Gội massage + Vuốt sáp định hình cao cấp. Đem lại diện mạo hoàn hảo nhất cho bạn.", "The Gentleman's Combo includes: face-shape hairstyle consultation + styled cut + massage wash + premium pomade styling. The perfect look, delivered."),
    link: "/booking",
  },
  {
    image: "/customer/img/kids.jpg",
    title: tl("Tạo Kiểu Xu Hướng", "Trend Styling"),
    description:
      tl("Cập nhật liên tục các kiểu tóc hot trend nhất như Side Part, Undercut, Mullet... mang đến diện mạo phá cách, trẻ trung và dẫn đầu xu hướng.", "We keep up with the hottest trending cuts like Side Part, Undercut and Mullet... for a bold, youthful, trend-setting look."),
    link: "/booking",
  },
  {
    image: "/customer/img/team/b3.jpg",
    title: tl("Phá Cách Thời Thượng", "Bold & Fashion-Forward"),
    description:
      tl("Dịch vụ nâng cấp chuyên về uốn định hình hoặc nhuộm màu thời trang, giúp bạn thay đổi diện mạo một cách ngoạn mục và khẳng định cá tính.", "Premium upgrades specializing in shaping perms and fashion coloring, so you can transform your look dramatically and express your personality."),
    link: "/booking",
  },
];

export default function ExtraServicesSection() {
  const { t } = useLanguage();
  const extraServices = getExtraServices();
  const goBooking = useBookingNavigation();
  return (
    <div className="first-class-services section-padding">
      <div className="container">
        <div className="row">
          <div className="col-md-12">
            <div className="section-head text-center">
              <div className="section-subtitle">{t("Hạng nhất", "First Class")}</div>
              <div className="section-title white">{t("Điểm nổi bật", "Highlights")}</div>
            </div>
          </div>
        </div>
        <div className="row">
          {extraServices.map((service, index) => (
            <div className="col-md-4" key={index}>
              <div className="square-flip">
                <div
                  className="square bg-img"
                  style={{ backgroundImage: `url('${service.image}')` }}
                >
                  <div className="square-container d-flex align-items-end justify-content-end">
                    <div className="box-title">
                      <h4>{service.title}</h4>
                    </div>
                  </div>
                  <div className="flip-overlay"></div>
                </div>
                <div className="square2">
                  <div className="square-container2">
                    <h4>{service.title}</h4>
                    <p>
                      <i>{service.description}</i>
                    </p>
                    <button
                      type="button"
                      onClick={goBooking}
                      className="button-2 mt-15"
                    >
                      {service.title === tl("Thợ cắt tóc sáng tạo", "Creative Barbers")
                        ? t("Đội ngũ của chúng tôi", "Our Team")
                        : t("Đặt lịch", "Book Now")}
                      <span></span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
