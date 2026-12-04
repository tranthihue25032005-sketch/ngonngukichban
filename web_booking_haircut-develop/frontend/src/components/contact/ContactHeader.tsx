import { useLanguage } from "../../contexts/LanguageContext";

export default function ContactHeader() {
  const { t } = useLanguage();

  return (
    <div
      className="banner-header valign bg-img bg-fixed"
      data-overlay-dark="4"
      style={{ backgroundImage: "url('/customer/img/slider/3.jpg')" }}
    >
      <div className="container">
        <div className="row">
          <div className="col-md-12 text-center caption mt-60">
            <h5>{t("Liên hệ với chúng tôi", "Contact us")}</h5>
            <h1>{t("Liên hệ", "Contact")}</h1>
          </div>
        </div>
      </div>
    </div>
  );
}
