import { useLanguage } from "../../contexts/LanguageContext";

export default function ContactInfo() {
  const { t } = useLanguage();

  return (
    <section className="info-box section-padding">
      <div className="container">
        <div className="row justify-content-center">
          <div className="col-md-8 text-center">
            <div className="section-head mb-30">
              <div className="section-subtitle">{t("Thông tin liên hệ", "Contact information")}</div>
              <div className="section-title mb-20">{t("Liên hệ với chúng tôi", "Contact us")}</div>
              <p>
                {t(
                  "Hãy liên hệ với chúng tôi để đặt lịch hoặc tư vấn dịch vụ. Đội ngũ luôn sẵn sàng hỗ trợ bạn.",
                  "Contact us to book an appointment or get service advice. Our team is always ready to assist you."
                )}
              </p>
            </div>
            
            <div className="row mt-5">
              <div className="col-md-4">
                <div className="item mb-4">
                  {" "}
                  <span className="icon ti-location-pin"></span>
                  <div className="cont mt-3">
                    <h5>{t("Địa chỉ", "Address")}</h5>
                    <p>{t("125 Cầu Giấy, Hà Nội, Việt Nam", "125 Cau Giay, Hanoi, Vietnam")}</p>
                  </div>
                </div>
              </div>
              
              <div className="col-md-4">
                <div className="item mb-4">
                  {" "}
                  <span className="icon ti-mobile"></span>
                  <div className="cont mt-3">
                    <h5>{t("Điện thoại", "Phone")}</h5>
                    <p>
                      <a href="tel:0989123999">0989 123 999</a>
                    </p>
                  </div>
                </div>
              </div>
              
              <div className="col-md-4">
                <div className="item mb-4">
                  {" "}
                  <span className="icon ti-email"></span>
                  <div className="cont mt-3">
                    <h5>Email</h5>
                    <p>info@vintagefade.com</p>
                  </div>
                </div>
              </div>
            </div>
            
          </div>
        </div>
      </div>
    </section>
  );
}
