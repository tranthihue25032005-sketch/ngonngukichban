import { Link, useNavigate } from "react-router-dom";
import { FiCamera } from "react-icons/fi";
import { useAuth } from "../../contexts/AuthContext";
import { message } from "antd";
import { useLanguage } from "../../contexts/LanguageContext";

export default function AIBannerSection() {
  const { t } = useLanguage();
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const handleStartExperience = (e: React.MouseEvent) => {
    if (!isAuthenticated) {
      e.preventDefault();
      message.warning({
        content: t("Vui lòng đăng nhập để sử dụng phòng thử tóc ảo AI", "Please log in to use the AI virtual hair try-on"),
        style: { marginTop: '10vh' }
      });
      navigate("/login");
    }
  };

  return (
    <section className="about section-padding" style={{ backgroundColor: "#eaeaea", position: "relative", overflow: "hidden" }}>
      {/* Background Decor */}
      <div className="bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-[#dbdbdb] via-transparent to-transparent opacity-40 absolute inset-0"></div>

      <div className="container-fluid px-md-5 relative z-10" style={{ maxWidth: "1500px" }}>
        <div className="row align-items-center">

          {/* Text Content */}
          <div className="col-lg-6 col-md-12 mb-5 mb-lg-0 pr-lg-5">
            <div className="section-head mb-20">
              <div className="section-subtitle" style={{ display: "inline-block", background: "#f8f3eb", padding: "8px 25px", borderRadius: "30px", marginBottom: "15px", fontSize: "16px", fontWeight: "700", letterSpacing: "1px", animation: "blink 1.5s infinite" }}>
                <span className="ti-shine" style={{ color: "#c8a97e", marginRight: "8px", fontSize: "18px" }}></span> {t("Công nghệ AI thông minh", "Smart AI Technology")}
              </div>
              <div className="section-title">
                {t("Gợi Ý ", "Personalized ")}<span style={{ color: "#c8a97e" }}>{t("Kiểu Tóc", "Hairstyle")}</span> <br /> {t("Cá Nhân Hóa", "Recommendations")}
              </div>
            </div>

            <p style={{ fontSize: "16px", lineHeight: "1.8", color: "#666", marginBottom: "30px" }}>
              {t("Trải nghiệm phòng thử tóc ảo ngay tại nhà. Chỉ với vài thao tác cơ bản, hệ thống Trí tuệ Nhân tạo sẽ giúp bạn tìm ra kiểu tóc hoàn hảo nhất cho khuôn mặt của mình, mang đến diện mạo mới mẻ và đầy tự tin.", "Try our virtual hair studio from the comfort of home. With just a few simple steps, our Artificial Intelligence finds the perfect hairstyle for your face shape, giving you a fresh, confident new look.")}
            </p>

            <ul className="about-list list-unstyled mb-40">
              <li style={{ marginBottom: "15px", display: "flex", alignItems: "center", gap: "15px" }}>
                <div style={{ width: "40px", height: "40px", borderRadius: "50%", background: "#fff", border: "1px solid rgba(200,169,126,0.3)", display: "flex", alignItems: "center", justifyContent: "center", color: "#c8a97e", fontWeight: "bold" }}>
                  1
                </div>
                <div className="about-list-text" style={{ fontSize: "16px", fontWeight: "500", color: "#333" }}>
                  {t("Tải ảnh lên hoặc chụp trực tiếp khuôn mặt", "Upload a photo or take a live shot of your face")}
                </div>
              </li>
              <li style={{ marginBottom: "15px", display: "flex", alignItems: "center", gap: "15px" }}>
                <div style={{ width: "40px", height: "40px", borderRadius: "50%", background: "#fff", border: "1px solid rgba(200,169,126,0.3)", display: "flex", alignItems: "center", justifyContent: "center", color: "#c8a97e", fontWeight: "bold" }}>
                  2
                </div>
                <div className="about-list-text" style={{ fontSize: "16px", fontWeight: "500", color: "#333" }}>
                  {t("AI tự động quét và phân tích tỷ lệ vàng", "AI automatically scans and analyzes your golden ratio")}
                </div>
              </li>
              <li style={{ display: "flex", alignItems: "center", gap: "15px" }}>
                <div style={{ width: "40px", height: "40px", borderRadius: "50%", background: "#fff", border: "1px solid rgba(200,169,126,0.3)", display: "flex", alignItems: "center", justifyContent: "center", color: "#c8a97e", fontWeight: "bold" }}>
                  3
                </div>
                <div className="about-list-text" style={{ fontSize: "16px", fontWeight: "500", color: "#333" }}>
                  {t("Khám phá & ghép thử hàng chục kiểu tóc thực tế ảo", "Explore and try on dozens of hairstyles in virtual reality")}
                </div>
              </li>
            </ul>

            <Link
              to="/ai-stylist"
              onClick={handleStartExperience}
              className="hero-booking-btn"
              style={{ display: "inline-flex", alignItems: "center", textDecoration: "none", padding: "12px 30px", background: "#c8a97e", color: "#fff", borderRadius: "5px", fontWeight: "600", transition: "all 0.3s" }}
            >
              <FiCamera size={20} style={{ marginRight: "10px" }} />
              <span>{t("Bắt Đầu Trải Nghiệm", "Start the Experience")}</span>
            </Link>
          </div>

          {/* Image Showcase */}
          <div className="col-lg-6 col-md-12 text-center text-lg-right relative" style={{ position: "relative", minHeight: "500px", display: "flex", alignItems: "center", justifyContent: "center" }}>

            {/* Ảnh chìm 1 (Top Left) */}
            <div style={{
              position: "absolute",
              top: "10%",
              left: "10%",
              width: "200px",
              height: "280px",
              borderRadius: "20px",
              backgroundColor: "#ccc",
              backgroundImage: "url('/customer/img/slider/bg1.jpg')",
              backgroundSize: "cover",
              backgroundPosition: "center",
              opacity: 0.5,
              transform: "rotate(-10deg)",
              boxShadow: "0 20px 40px rgba(0,0,0,0.15)",
              zIndex: 0
            }}></div>

            {/* Ảnh chìm 2 (Bottom Right) */}
            <div style={{
              position: "absolute",
              bottom: "5%",
              right: "5%",
              width: "220px",
              height: "300px",
              borderRadius: "20px",
              backgroundColor: "#ccc",
              backgroundImage: "url('/customer/img/slider/bg2.jpg')",
              backgroundSize: "cover",
              backgroundPosition: "center",
              opacity: 0.6,
              transform: "rotate(15deg)",
              boxShadow: "0 20px 40px rgba(0,0,0,0.15)",
              zIndex: 0
            }}></div>

            {/* Khung quét chính */}
            <div
              style={{
                position: "relative",
                display: "inline-block",
                width: "320px",
                height: "450px",
                background: "#1a1a1a",
                borderRadius: "30px",
                border: "6px solid #fff",
                boxShadow: "0 30px 60px rgba(0,0,0,0.2)",
                overflow: "hidden",
                transform: "rotate(2deg)",
                zIndex: 10
              }}
            >
              <img src="/customer/img/slider/bg3.png" alt="AI Scanner" style={{ width: "100%", height: "100%", objectFit: "cover", opacity: 0.9 }} />

              {/* Scan Line Effect */}
              <div
                className="ai-scan-line"
                style={{
                  position: "absolute",
                  left: 0,
                  right: 0,
                  height: "2px",
                  background: "#c8a97e",
                  boxShadow: "0 0 15px 2px #c8a97e"
                }}
              ></div>

              <div style={{ position: "absolute", bottom: "30px", left: "0", right: "0", textAlign: "center" }}>
                <div style={{ width: "40px", height: "40px", borderTop: "3px solid #c8a97e", borderRight: "3px solid transparent", borderRadius: "50%", margin: "0 auto 10px", animation: "spin 1s linear infinite" }}></div>
                <p style={{ color: "#c8a97e", fontWeight: "bold", fontSize: "12px", textTransform: "uppercase", letterSpacing: "2px" }}>{t("Đang phân tích...", "Analyzing...")}</p>
              </div>
            </div>

            {/* Accuracy Badge */}
            <div style={{ position: "absolute", bottom: "20px", left: "10%", background: "#fff", padding: "15px 20px", borderRadius: "10px", boxShadow: "0 10px 30px rgba(0,0,0,0.1)", display: "flex", alignItems: "center", gap: "10px", animation: "bounce 2s infinite", zIndex: 20 }}>
              <span className="ti-target" style={{ fontSize: "30px", color: "#28a745" }}></span>
              <div style={{ textAlign: "left" }}>
                <div style={{ fontSize: "11px", fontWeight: "bold", color: "#999", textTransform: "uppercase" }}>{t("Độ chính xác", "Accuracy")}</div>
                <div style={{ fontSize: "20px", fontWeight: "bold", color: "#222" }}>98%</div>
              </div>
            </div>
          </div>

        </div>
      </div>

      <style>{`
        .ai-scan-line {
          animation: scan 3s ease-in-out infinite;
        }
        @keyframes scan {
          0%, 100% { top: 5%; opacity: 0; }
          10%, 90% { opacity: 1; }
          50% { top: 95%; }
        }
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
        @keyframes bounce {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-10px); }
        }
        @keyframes blink {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.4; }
        }
      `}</style>
    </section>
  );
}
