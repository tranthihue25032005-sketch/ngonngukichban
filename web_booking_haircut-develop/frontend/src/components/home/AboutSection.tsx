import { Link } from "react-router-dom";
import { tl, useLanguage } from "../../contexts/LanguageContext";

const aboutServices = () => [
  {
    icon: "icon-icon-1-6",
    title: tl("Cắt tóc", "Haircut"),
    description:
      tl("Dịch vụ cắt tóc đa dạng, từ cổ điển đến hiện đại, phù hợp mọi phong cách và khuôn mặt.", "A wide range of haircuts, from classic to modern, to suit every style and face shape."),
  },
  {
    icon: "icon-icon-1-2",
    title: tl("Uốn Tóc", "Perm"),
    description:
      tl("Uốn tóc chuyên nghiệp, tạo kiểu theo phong cách hiện đại, giữ nếp bền đẹp và tự nhiên.", "Professional perms with modern styling for long-lasting, natural-looking curls."),
  },
  {
    icon: "icon-icon-1-8",
    title: tl("Nhuộm Tóc", "Hair Coloring"),
    description:
      tl("Nhuộm tóc chuyên nghiệp, tạo kiểu theo phong cách hiện đại, giữ nếp bền đẹp và tự nhiên.", "Professional hair coloring with modern styling for rich, long-lasting, natural-looking results."),
  },
];

export default function AboutSection() {
  const { t } = useLanguage();
  return (
    <>
      {/* About - Main Section */}
      <section className="about section-padding" data-scroll-index="1">
        <div className="container">
          <div style={{ display: 'grid', gridTemplateColumns: '1fr auto auto', gap: '30px', alignItems: 'end' }}>
            <div className="mb-30">
              <div className="section-head mb-20">
                <div className="section-subtitle">{t("Vì sao nên chọn", "Why Choose")}</div>
                <div className="section-title">Vintage Fade Barber</div>
              </div>
              <p>
                {t("Vintage Fade Barber là địa chỉ cắt tóc nam uy tín, mang đến những kiểu tóc hiện đại, phù hợp với xu hướng và phong cách của từng khách hàng. Chúng tôi luôn chú trọng chất lượng dịch vụ, không gian thoải mái và trải nghiệm tốt nhất trong mỗi lần ghé thăm.", "Vintage Fade Barber is a trusted men's barbershop offering modern cuts tailored to current trends and each client's personal style. We focus on quality service, a comfortable space and the best possible experience every time you visit.")}
              </p>
              <p>
                {t("Đội ngũ barber giàu kinh nghiệm luôn tư vấn kiểu tóc phù hợp với khuôn mặt, sở thích và công việc của bạn. Từ cắt tóc, tạo kiểu, uốn, nhuộm đến chăm sóc tóc, mọi dịch vụ đều được thực hiện tỉ mỉ và chuyên nghiệp.", "Our experienced barbers recommend styles that suit your face shape, taste and lifestyle. From cutting and styling to perms, coloring and hair care, every service is carried out with meticulous, professional attention.")}
              </p>
              <ul className="about-list list-unstyled mb-30">
                <li>
                  <div className="about-list-icon">
                    <span className="ti-check"></span>
                  </div>
                  <div className="about-list-text">
                    <p>{t("Đội ngũ barber tay nghề cao, giàu kinh nghiệm.", "Highly skilled, experienced barbers.")}</p>
                  </div>
                </li>
                <li>
                  <div className="about-list-icon">
                    <span className="ti-check"></span>
                  </div>
                  <div className="about-list-text">
                    <p>{t("Sử dụng sản phẩm chăm sóc tóc chính hãng, an toàn và chất lượng.", "Genuine, safe and high-quality hair care products.")}</p>
                  </div>
                </li>
                <li>
                  <div className="about-list-icon">
                    <span className="ti-check"></span>
                  </div>
                  <div className="about-list-text">
                    <p>{t("Không gian hiện đại, sạch sẽ cùng phong cách phục vụ tận tâm.", "A modern, spotless space with attentive, dedicated service.")}</p>
                  </div>
                </li>
              </ul>
            </div>
            <div style={{ marginTop: '120px', marginRight: '15px' }}>
              <img src="/customer/img/about2.jpg" alt="" style={{ height: '350px', width: 'auto' }} />
            </div>
            <div style={{ alignSelf: 'flex-start' }}>
              <img src="/customer/img/about.jpg" alt="" style={{ height: '350px', width: 'auto' }} />
            </div>
          </div>
        </div>
      </section>

      {/* About - History Section (Dark) */}
      <section className="about section-padding bg-darkbrown">
        <div className="container">
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.4fr', gap: '50px', alignItems: 'center' }}>
            <div className="mb-30">
              <img src="/customer/img/about3.jpg" alt="" style={{ width: '100%' }} />
            </div>
            <div className="mb-30">
              <div className="section-head mb-20">
                <div className="section-subtitle">{t("Phong cách hiện đại", "Modern Style")}</div>
                <div className="section-title white">
                {t("Khơi dậy phong cách quý ông đích thực", "Awaken the True Gentleman Within")}
                </div>
              </div>
              <p>
              {t("Hãy đến và trải nghiệm không gian cắt tóc độc đáo, đáp ứng mọi nhu cầu về tạo kiểu thời thượng. Chúng tôi tự hào mang đến cho bạn một không gian thư giãn trọn vẹn cùng những kiểu tóc hoàn hảo nhất.", "Come and experience a one-of-a-kind barbershop that meets every need for stylish, on-trend grooming. We take pride in offering a fully relaxing space and the most flawless haircuts.")}
              </p>
              <div className="about-bottom">
                <img
                  src="/customer/img/signature.svg"
                  alt=""
                  className="image about-signature"
                />
                <div className="about-name-wrapper">
                  <div className="about-rol">{t("Nhà sáng lập · Master Barber", "Founder · Master Barber")}</div>
                  <div className="about-name">Trần Xuân Dũng</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
