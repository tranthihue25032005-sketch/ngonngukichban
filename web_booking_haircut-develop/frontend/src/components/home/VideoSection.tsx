import { useLanguage } from "../../contexts/LanguageContext";

export default function VideoSection() {
  const { t } = useLanguage();
  return (
    <section
      className="section-padding video-wrapper video bg-img bg-fixed"
      data-overlay-dark="5"
      style={{
        backgroundImage: 'url("/customer/img/slider/5.jpg")',
        backgroundSize: "cover",
        backgroundPosition: "center",
      }}
    >
      <div className="container" style={{ position: "relative", zIndex: 2 }}>
        <div className="row justify-content-center">
          <div className="col-md-7">
            <div className="section-head text-center">
              <div className="section-subtitle" style={{ color: "#e2c598" }}>
                Vintage Fade Cinema
              </div>
              <div className="section-title white">
                {t("Xem video giới thiệu không gian tiệm cắt tóc", "Watch a video tour of our barbershop")}
              </div>
            </div>
          </div>
        </div>
        <div className="row">
          <div className="col-md-12 text-center">
            <a className="vid" href="https://youtu.be/e2x0UXVU2yg" target="_blank" rel="noreferrer">
              <div className="vid-butn">
                <span className="icon">
                  <i className="ti-control-play"></i>
                </span>
              </div>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
