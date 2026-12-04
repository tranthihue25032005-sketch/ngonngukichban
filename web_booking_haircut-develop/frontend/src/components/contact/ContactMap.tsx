import { useLanguage } from "../../contexts/LanguageContext";

export default function ContactMap() {
  const { t } = useLanguage();

  return (
    <section className="section-padding pb-0 pt-0 bg-darkbrown">
      <div className="full-width">
        <div className="no-spacing map">
          <iframe
            src="https://www.google.com/maps?q=125+Cầu+Giấy,+Hà+Nội,+Việt+Nam&output=embed"
            frameBorder="0"
            className="google-maps"
            allowFullScreen={false}
            aria-hidden="false"
            tabIndex={0}
            title={t("Bản đồ", "Map")}
          ></iframe>
        </div>
      </div>
    </section>
  );
}
