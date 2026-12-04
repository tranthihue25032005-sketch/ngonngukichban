import React, { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  FiCamera,
  FiUpload,
  FiCheck,
  FiX,
  FiRefreshCw,
  FiStar,
  FiMaximize2,
  FiThumbsUp,
  FiSmile,
} from "react-icons/fi";
import { aiService } from "../../services/ai.service";
import { useServices } from "../../hooks/useService";
import Atelier3DScene from "../../components/customer/Atelier3DScene";
import { useLanguage, tl } from "../../contexts/LanguageContext";

const FACE_SHAPE_INFO: Record<string, { vi: string; en: string }> = {
  OVAL: { vi: "MẶT TRÁI XOAN", en: "OVAL" },
  SQUARE: { vi: "MẶT VUÔNG", en: "SQUARE" },
  ROUND: { vi: "MẶT TRÒN", en: "ROUND" },
  HEART: { vi: "MẶT TRÁI TIM", en: "HEART" },
  OBLONG: { vi: "MẶT DÀI", en: "OBLONG" },
  LONG: { vi: "MẶT DÀI", en: "LONG" },
  DIAMOND: { vi: "MẶT KIM CƯƠNG", en: "DIAMOND" },
  TRIANGLE: { vi: "MẶT TAM GIÁC", en: "TRIANGLE" },
};

// Sơ đồ phác họa hình học & đường nét dáng khuôn mặt (đồng bộ phong cách ảnh Lookbook chuẩn)
function FaceShapeDiagram({ shape }: { shape: string }) {
  const key = (shape || "OVAL").toUpperCase();

  // Hình học tham chiếu bên trái (nét đứt vàng đồng)
  const renderGuideShape = () => {
    if (key === "SQUARE") {
      return (
        <rect
          x="10"
          y="24"
          width="32"
          height="50"
          rx="3"
          stroke="#dfc08f"
          strokeWidth="1.5"
          strokeDasharray="3.5 2.5"
          fill="none"
        />
      );
    }
    if (key === "ROUND") {
      return (
        <circle
          cx="26"
          cy="50"
          r="21"
          stroke="#dfc08f"
          strokeWidth="1.5"
          strokeDasharray="3.5 2.5"
          fill="none"
        />
      );
    }
    if (key === "DIAMOND") {
      return (
        <polygon
          points="26,18 44,50 26,82 8,50"
          stroke="#dfc08f"
          strokeWidth="1.5"
          strokeDasharray="3.5 2.5"
          fill="none"
        />
      );
    }
    if (key === "HEART") {
      return (
        <path
          d="M26 78 L9 44 C7 31 17 22 26 31 C35 22 45 31 43 44 Z"
          stroke="#dfc08f"
          strokeWidth="1.5"
          strokeDasharray="3.5 2.5"
          fill="none"
        />
      );
    }
    if (key === "LONG" || key === "OBLONG") {
      return (
        <rect
          x="13"
          y="16"
          width="26"
          height="68"
          rx="13"
          stroke="#dfc08f"
          strokeWidth="1.5"
          strokeDasharray="3.5 2.5"
          fill="none"
        />
      );
    }
    if (key === "TRIANGLE") {
      return (
        <polygon
          points="26,20 44,78 8,78"
          stroke="#dfc08f"
          strokeWidth="1.5"
          strokeDasharray="3.5 2.5"
          fill="none"
        />
      );
    }
    // OVAL mặc định
    return (
      <ellipse
        cx="26"
        cy="50"
        rx="17"
        ry="30"
        stroke="#dfc08f"
        strokeWidth="1.5"
        strokeDasharray="3.5 2.5"
        fill="none"
      />
    );
  };

  // Đường viền khuôn mặt tương ứng bên phải
  const facePathMap: Record<string, string> = {
    SQUARE:
      "M74 34 C74 18 86 14 100 14 C114 14 126 18 126 34 L126 62 C126 74 118 82 100 84 C82 82 74 74 74 62 Z",
    ROUND:
      "M72 48 C72 24 84 16 100 16 C116 16 128 24 128 48 C128 70 116 83 100 83 C84 83 72 70 72 48 Z",
    DIAMOND:
      "M100 14 C112 14 122 26 127 48 C124 66 112 80 100 86 C88 80 76 66 73 48 C78 26 88 14 100 14 Z",
    HEART:
      "M72 36 C72 19 84 14 100 14 C116 14 128 19 128 36 C128 56 114 76 100 86 C86 76 72 56 72 36 Z",
    LONG:
      "M77 32 C77 16 87 12 100 12 C113 12 123 16 123 32 L123 64 C123 79 113 88 100 88 C87 88 77 79 77 64 Z",
    OBLONG:
      "M77 32 C77 16 87 12 100 12 C113 12 123 16 123 32 L123 64 C123 79 113 88 100 88 C87 88 77 79 77 64 Z",
    TRIANGLE:
      "M80 34 C80 20 88 15 100 15 C112 15 120 20 120 34 L127 66 C127 78 115 84 100 84 C85 84 73 78 73 66 Z",
    OVAL:
      "M75 44 C75 22 86 14 100 14 C114 14 125 22 125 44 C125 68 114 85 100 85 C86 85 75 68 75 44 Z",
  };

  const facePath = facePathMap[key] || facePathMap.OVAL;

  return (
    <svg width="144" height="100" viewBox="0 0 144 100" fill="none" aria-hidden="true">
      {renderGuideShape()}
      {/* Tai trái & phải */}
      <path d="M74 44 C69 44 68 55 74 58" stroke="#f3e2c3" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M126 44 C131 44 132 55 126 58" stroke="#f3e2c3" strokeWidth="1.6" strokeLinecap="round" />
      {/* Đường viền khuôn mặt */}
      <path d={facePath} stroke="#f3e2c3" strokeWidth="1.8" fill="rgba(223,192,143,0.06)" />
      {/* Cổ */}
      <path d="M90 83 L88 94 M110 83 L112 94" stroke="rgba(243,226,195,0.65)" strokeWidth="1.5" strokeLinecap="round" />
      {/* Trục đo tỷ lệ dọc & ngang mảnh */}
      <line x1="100" y1="20" x2="100" y2="79" stroke="rgba(223,192,143,0.28)" strokeWidth="1" strokeDasharray="2 3" />
      <line x1="80" y1="48" x2="120" y2="48" stroke="rgba(223,192,143,0.28)" strokeWidth="1" strokeDasharray="2 3" />
    </svg>
  );
}

const AIHairstylePage = () => {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [hairstyles, setHairstyles] = useState<any[]>([]);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const { data: services = [] } = useServices();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Chỉ ghép trực tiếp 1 kiểu phù hợp nhất lên khuôn mặt khách hàng
  const [tryOnImages, setTryOnImages] = useState<Record<number, string>>({});
  const [tryOnLoading, setTryOnLoading] = useState<Record<number, boolean>>({});
  const [tryOnQuotaNotice, setTryOnQuotaNotice] = useState<string | null>(null);
  const [previewStyle, setPreviewStyle] = useState<any | null>(null);
  // Bảng 8 ô: quét xong mới hiện ảnh dần từng ô
  const [isScanningBoard, setIsScanningBoard] = useState(false);
  const [revealedIds, setRevealedIds] = useState<Record<number, boolean>>({});
  const tryOnRunIdRef = useRef(0);

  useEffect(() => {
    window.scrollTo(0, 0);
    return () => {
      tryOnRunIdRef.current += 1;
      const stream = videoRef.current?.srcObject as MediaStream | null;
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  const startCamera = async () => {
    setIsCameraOpen(true);
    setImageSrc(null);
    setResult(null);
    setErrorMsg(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch {
      alert(tl("Không thể mở camera. Vui lòng kiểm tra quyền truy cập.", "Unable to open the camera. Please check your access permissions."));
      setIsCameraOpen(false);
    }
  };

  const capturePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      if (videoRef.current.videoWidth === 0 || videoRef.current.videoHeight === 0) {
        alert(tl("Camera chưa sẵn sàng, vui lòng thử lại sau vài giây.", "The camera isn't ready yet. Please try again in a few seconds."));
        return;
      }

      const context = canvasRef.current.getContext("2d");
      if (context) {
        const MAX_WIDTH = 800;
        let width = videoRef.current.videoWidth;
        let height = videoRef.current.videoHeight;

        if (width > MAX_WIDTH) {
          height = Math.floor(height * (MAX_WIDTH / width));
          width = MAX_WIDTH;
        }

        canvasRef.current.width = width;
        canvasRef.current.height = height;
        context.drawImage(videoRef.current, 0, 0, width, height);

        const dataUrl = canvasRef.current.toDataURL("image/jpeg", 0.82);
        setImageSrc(dataUrl);

        const stream = videoRef.current.srcObject as MediaStream;
        stream?.getTracks().forEach((track) => track.stop());
        setIsCameraOpen(false);
        setErrorMsg(null);
      }
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const rawDataUrl = reader.result as string;
        const img = new Image();
        img.onload = () => {
          const MAX_DIM = 768;
          let width = img.width;
          let height = img.height;
          if (width > MAX_DIM || height > MAX_DIM) {
            if (width >= height) {
              height = Math.round(height * (MAX_DIM / width));
              width = MAX_DIM;
            } else {
              width = Math.round(width * (MAX_DIM / height));
              height = MAX_DIM;
            }
          }
          const offscreen = document.createElement("canvas");
          offscreen.width = width;
          offscreen.height = height;
          const ctx = offscreen.getContext("2d");
          if (ctx) {
            ctx.drawImage(img, 0, 0, width, height);
            setImageSrc(offscreen.toDataURL("image/jpeg", 0.82));
          } else {
            setImageSrc(rawDataUrl);
          }
          setResult(null);
          setIsCameraOpen(false);
          setErrorMsg(null);
        };
        img.onerror = () => {
          setImageSrc(rawDataUrl);
          setResult(null);
          setIsCameraOpen(false);
          setErrorMsg(null);
        };
        img.src = rawDataUrl;
      };
      reader.readAsDataURL(file);
    }
  };

  // Chỉ ghép DUY NHẤT 1 kiểu phù hợp nhất lên gương mặt khách (tiết kiệm GPU miễn phí), 7 kiểu còn lại giữ ảnh gợi ý mẫu
  const runTryOnBatch = async (
    portraitDataUrl: string,
    stylesList: any[],
    detectedShape: string
  ) => {
    const runId = ++tryOnRunIdRef.current;
    const targets = [...stylesList]
      .sort((a, b) => (b.suitabilityScore || 0) - (a.suitabilityScore || 0))
      .slice(0, 1);
    if (targets.length === 0) return;

    setTryOnImages({});
    setTryOnQuotaNotice(null);

    let quotaStopped = false;

    for (const style of targets) {
      if (tryOnRunIdRef.current !== runId || quotaStopped) break;

      setTryOnLoading({ [style.id]: true });
      try {
        const res = await aiService.tryOnHairstyle({
          imageUrl: portraitDataUrl,
          styleName: style.name,
          styleDesc: style.description || "",
          faceShape: detectedShape,
        });
        if (tryOnRunIdRef.current !== runId) return;

        if (res?.data?.generatedImage) {
          setTryOnImages((prev) => ({ ...prev, [style.id]: res.data.generatedImage! }));
        } else if (res?.data?.quotaRequired) {
          quotaStopped = true;
          setTryOnQuotaNotice(
            res.data.message ||
              tl("Hệ thống đang bận, tạm thời hiển thị ảnh gợi ý mẫu cho các kiểu tóc phù hợp.", "We're a little busy right now, so we're temporarily showing sample photos for the matching hairstyles.")
          );
        }
      } catch {
        // Giữ ảnh mẫu dự phòng mượt mà
      } finally {
        if (tryOnRunIdRef.current === runId) {
          setTryOnLoading({});
        }
      }
    }

    if (tryOnRunIdRef.current === runId) {
      setTryOnLoading({});
    }
  };

  const retrySingleTryOn = async (style: any) => {
    if (!imageSrc || !result) return;
    setTryOnLoading((prev) => ({ ...prev, [style.id]: true }));
    setTryOnQuotaNotice(null);
    try {
      const res = await aiService.tryOnHairstyle({
        imageUrl: imageSrc,
        styleName: style.name,
        styleDesc: style.description || "",
        faceShape: result.faceShape || "",
      });
      if (res?.data?.generatedImage) {
        setTryOnImages((prev) => ({ ...prev, [style.id]: res.data.generatedImage! }));
      } else if (res?.data?.quotaRequired) {
        setTryOnQuotaNotice(res.data.message || tl("Hệ thống đang bận, bạn thử lại sau ít phút nhé.", "We're a little busy right now. Please try again in a few minutes."));
      }
    } finally {
      setTryOnLoading((prev) => ({ ...prev, [style.id]: false }));
    }
  };

  // Quét cả 8 ô (chưa hiện ảnh) -> quét xong mới hiện ảnh dần từng ô theo thứ tự PHÙ HỢP NHẤT -> KHÁ PHÙ HỢP -> KHÔNG PHÙ HỢP
  const startScanAndReveal = async (
    portraitDataUrl: string,
    list: any[],
    detectedShape: string
  ) => {
    setRevealedIds({});
    setIsScanningBoard(true);

    // runTryOnBatch tăng runId ngay lập tức (đồng bộ) trước lần await đầu tiên
    const tryOnPromise = runTryOnBatch(portraitDataUrl, list, detectedShape);
    const runId = tryOnRunIdRef.current;

    const minScan = new Promise<void>((resolve) => setTimeout(resolve, 3200));
    const maxScan = new Promise<void>((resolve) => setTimeout(resolve, 32000));
    await Promise.all([minScan, Promise.race([tryOnPromise, maxScan])]);
    if (tryOnRunIdRef.current !== runId) return;

    setIsScanningBoard(false);

    const groups = getLookbookGroups(list);
    const order = [...groups.mostSuitable, ...groups.quiteSuitable, ...groups.notSuitable].map(
      (s: any) => s.id
    );
    for (const id of order) {
      if (tryOnRunIdRef.current !== runId) return;
      setRevealedIds((prev) => ({ ...prev, [id]: true }));
      await new Promise<void>((resolve) => setTimeout(resolve, 380));
    }
  };

  const analyzeFace = async () => {
    if (!imageSrc) return;
    setIsAnalyzing(true);
    setErrorMsg(null);
    try {
      const res = await aiService.analyzeFace(imageSrc);
      const list = res.data.hairstyles || [];
      setResult(res.data);
      setHairstyles(list);
      // Ngay sau khi có kết quả phân tích -> quét 8 ô, xong mới hiện ảnh dần (kèm ghép 1 kiểu hợp nhất lên mặt)
      startScanAndReveal(imageSrc, list, res.data.faceShape || "");
    } catch (err: any) {
      console.error(err);
      setErrorMsg(
        `${err.response?.data?.message || err.response?.data?.error || err.message || JSON.stringify(err)}`
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  const resetAnalysis = () => {
    tryOnRunIdRef.current += 1;
    setImageSrc(null);
    setResult(null);
    setHairstyles([]);
    setTryOnImages({});
    setTryOnLoading({});
    setTryOnQuotaNotice(null);
    setIsScanningBoard(false);
    setRevealedIds({});
    setPreviewStyle(null);
    setErrorMsg(null);
    setIsCameraOpen(false);
  };

  // Chia chính xác 3 nhóm 3 + 3 + 2 giống bảng Lookbook mẫu
  const getLookbookGroups = (list: any[] = hairstyles) => {
    const sorted = [...list].sort(
      (a, b) => (b.suitabilityScore || 0) - (a.suitabilityScore || 0)
    );
    const most = sorted.filter((h) => h.suitabilityScore >= 90);
    const quite = sorted.filter((h) => h.suitabilityScore >= 70 && h.suitabilityScore < 90);
    const low = sorted.filter((h) => h.suitabilityScore < 70);

    // Đảm bảo bố cục luôn đủ cân đối 3 - 3 - 2 ngay cả khi AI chấm lệch nhẹ
    if (most.length >= 3 && quite.length >= 2 && low.length >= 1) {
      return {
        mostSuitable: most.slice(0, 3),
        quiteSuitable: quite.slice(0, 3),
        notSuitable: low.slice(0, 2),
      };
    }
    return {
      mostSuitable: sorted.slice(0, 3),
      quiteSuitable: sorted.slice(3, 6),
      notSuitable: sorted.slice(6, 8),
    };
  };

  const handleBookHairstyle = (styleName: string) => {
    const targetService = services.find((s: any) => s.name === "Cắt tóc nam");
    const serviceId = targetService ? targetService.id : 24;
    navigate(
      `/booking?serviceId=${serviceId}&note=${encodeURIComponent(`Cắt kiểu ${styleName}`)}`
    );
  };

  const shapeMeta =
    FACE_SHAPE_INFO[(result?.faceShape || "").toUpperCase()] || {
      vi: result?.faceShape || "TRÁI XOAN",
      en: (result?.faceShape || "OVAL").toUpperCase(),
    };

  const activeLoadingCount = Object.values(tryOnLoading).filter(Boolean).length;
  const generatedCount = Object.keys(tryOnImages).length;

  const renderLookbookCard = (
    style: any,
    variant: "best" | "good" | "low"
  ) => {
    const aiPortrait = tryOnImages[style.id];
    const isGenerating = Boolean(tryOnLoading[style.id]);
    const isRevealed = Boolean(revealedIds[style.id]);
    const fallbackPhoto =
      style.images?.[0]?.imageUrl ||
      "https://placehold.co/400x500/111111/c8a97e?text=Hairstyle";

    // Chưa quét xong / chưa tới lượt hiện: chỉ hiển thị khung quét, TUYỆT ĐỐI chưa lộ ảnh
    if (!isRevealed) {
      return (
        <div key={style.id} className={`vf-lb-card is-${variant} is-scanning`}>
          <div className="vf-lb-card-media vf-lb-scan-media">
            <div className="vf-ai-scan-laser" />
            <span className="vf-lb-gen-pill">{t("Đang tìm kiểu tóc phù hợp...", "Finding your matching hairstyles...")}</span>
          </div>
          <div className={`vf-lb-card-label is-${variant}`}>
            <span className="vf-lb-style-name vf-lb-skeleton">&nbsp;</span>
          </div>
          <div className="vf-lb-card-actions">
            <div className="vf-lb-book-skeleton" />
          </div>
        </div>
      );
    }

    return (
      <div
        key={style.id}
        className={`vf-lb-card is-${variant} is-revealed`}
        onClick={() => setPreviewStyle(style)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            setPreviewStyle(style);
          }
        }}
      >
        <div className="vf-lb-card-media">
          <img
            src={aiPortrait || fallbackPhoto}
            onError={(e) => {
              e.currentTarget.src = fallbackPhoto;
              e.currentTarget.onerror = null;
            }}
            alt={style.name}
            className={`vf-lb-card-img${variant === "low" && !aiPortrait ? " is-muted" : ""}`}
          />

          {/* Lớp quét AI khi đang ghép trực tiếp kiểu tóc lên mặt */}
          {isGenerating && (
            <div className="vf-lb-gen-overlay">
              <div className="vf-ai-scan-laser" />
              <span className="vf-lb-gen-pill">{t("Đang tìm kiểu tóc phù hợp...", "Finding your matching hairstyles...")}</span>
            </div>
          )}

          {/* Điểm phù hợp góc trên trái */}
          <span className={`vf-lb-score-badge is-${variant}`}>
            {style.suitabilityScore}%
          </span>

          {/* Nhãn xác nhận đã ghép trực tiếp lên mặt khách hàng */}
          {aiPortrait && (
            <span className="vf-lb-swapped-pill">{t("Thử trên mặt bạn", "Tried on your face")}</span>
          )}

          {/* Huy hiệu tròn ✓ / ✕ góc dưới phải ảnh giống ảnh mẫu */}
          <span className={`vf-lb-status-dot is-${variant}`} aria-hidden="true">
            {variant === "low" ? <FiX size={13} strokeWidth={3} /> : <FiCheck size={13} strokeWidth={3} />}
          </span>

          {/* Nút phóng to so sánh */}
          <span className="vf-lb-zoom-hint" title={t("Phóng to so sánh", "Enlarge to compare")}>
            <FiMaximize2 size={12} />
          </span>
        </div>

        {/* Thanh tên kiểu tóc đậm màu sắc theo nhóm + nút đặt lịch gọn */}
        <div className={`vf-lb-card-label is-${variant}`}>
          <span className="vf-lb-style-name">{style.name}</span>
        </div>

        <div className="vf-lb-card-actions">
          <button
            type="button"
            className="vf-lb-book-btn"
            onClick={(e) => {
              e.stopPropagation();
              handleBookHairstyle(style.name);
            }}
          >
            {t("Đặt lịch kiểu này", "Book this style")}
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="vf-subpage-root vf-subpage-ai">
      <Atelier3DScene variant="ai" isBusy={isAnalyzing || isScanningBoard || activeLoadingCount > 0} />

      <div className="vf-subpage-content">
        {/* Editorial 3D Hero */}
        <section className="vf-subpage-hero">
          <div className="vf-subpage-container">
            <div className="vf-subpage-hero-inner">
              <div className="vf-3d-eyebrow">{t("CÔNG NGHỆ GEMINI AI STYLIST 3D", "GEMINI AI 3D STYLIST TECHNOLOGY")}</div>
              <h1 className="vf-3d-headline">
                {t("Phân Tích Khuôn Mặt", "Face Shape Analysis")}
                <br />
                <em>{t("Gợi Ý Kiểu Tóc Chuẩn", "Your Perfect Hairstyle Match")}</em>
              </h1>
              <p className="vf-3d-lead">
                {t("Chụp ảnh trực tiếp hoặc tải ảnh chân dung lên — AI phân tích dáng khuôn mặt, lập bảng 8 kiểu tóc theo 3 mức độ phù hợp và thử kiểu hợp nhất lên gương mặt bạn.", "Snap a photo or upload a portrait — our AI analyzes your face shape, builds a lookbook of 8 hairstyles ranked in 3 levels of suitability, and tries the best match right on your face.")}
              </p>
              <div className="vf-3d-stat-strip" style={{ marginBottom: 0 }}>
                <div className="vf-3d-stat-item">
                  <strong>07</strong>
                  <span>{t("Dáng khuôn mặt", "Face shapes")}</span>
                </div>
                <span className="vf-3d-stat-sep" />
                <div className="vf-3d-stat-item">
                  <strong>08</strong>
                  <span>{t("Kiểu tóc đề xuất", "Recommended styles")}</span>
                </div>
                <span className="vf-3d-stat-sep" />
                <div className="vf-3d-stat-item">
                  <strong>Top 1</strong>
                  <span>{t("Thử trên mặt bạn", "Try it on your face")}</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Không gian tương tác AI kính khói trên nền Buồng Quét 3D */}
        <div className="vf-subpage-body">
          <div className="vf-subpage-container">
            <div
              className="vf-glass-panel vf-ai-workspace vf-subpage-interactive"
              style={{ padding: "32px 28px", minHeight: "460px" }}
            >
              {!result && !isAnalyzing && (
                <div className="d-flex flex-column align-items-center">
                  {!imageSrc && !isCameraOpen ? (
                    <>
                      <div style={{ textAlign: "center", marginBottom: "32px" }}>
                        <div className="vf-section-kicker" style={{ justifyContent: "center" }}>
                          {t("BƯỚC 01 · CHỌN ẢNH KHUÔN MẶT", "STEP 01 · CHOOSE YOUR PHOTO")}
                        </div>
                        <h2 className="vf-section-heading" style={{ fontSize: "30px" }}>
                          {t("Bắt Đầu ", "Start ")}<em>{t("Quét & Gợi Ý Kiểu Tóc", "Your Face Scan & Style Match")}</em>
                        </h2>
                        <p className="vf-section-desc">
                          {t("Ảnh chụp thẳng mặt, đủ ánh sáng sẽ giúp AI nhận diện cấu trúc xương hàm và gợi ý kiểu tóc sát thực tế nhất.", "A well-lit, front-facing photo helps our AI read your jawline and facial structure for the most realistic hairstyle suggestions.")}
                        </p>
                      </div>

                      <div className="vf-ai-choice-grid w-100">
                        <div
                          onClick={(e) => {
                            e.preventDefault();
                            startCamera();
                          }}
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              startCamera();
                            }
                          }}
                          className="vf-ai-choice-card"
                        >
                          <div className="vf-ai-choice-orb">
                            <FiCamera size={40} />
                          </div>
                          <h3>{t("Mở Camera", "Open Camera")}</h3>
                          <p>{t("Chụp ảnh khuôn mặt trực tiếp để AI phân tích ngay lập tức", "Take a live photo of your face for instant AI analysis")}</p>
                        </div>

                        <label className="vf-ai-choice-card" style={{ margin: 0 }}>
                          <div className="vf-ai-choice-orb">
                            <FiUpload size={40} />
                          </div>
                          <h3>{t("Tải Ảnh Lên", "Upload Photo")}</h3>
                          <p>{t("Chọn một bức ảnh chân dung rõ mặt từ thư viện thiết bị của bạn", "Choose a clear portrait photo from your device's gallery")}</p>
                          <input
                            type="file"
                            accept="image/*"
                            style={{ display: "none" }}
                            onChange={handleFileUpload}
                          />
                        </label>
                      </div>
                    </>
                  ) : (
                    <div className="d-flex flex-column align-items-center w-100">
                      <div
                        style={{
                          position: "relative",
                          width: "100%",
                          maxWidth: "430px",
                          aspectRatio: "3/4",
                          background: "#0d0906",
                          borderRadius: "8px",
                          overflow: "hidden",
                          border: "2px solid rgba(223, 192, 143, 0.55)",
                          marginBottom: "28px",
                          boxShadow: "0 24px 54px rgba(0, 0, 0, 0.65)",
                        }}
                      >
                        {isCameraOpen ? (
                          <>
                            <video
                              ref={videoRef}
                              autoPlay
                              playsInline
                              style={{
                                position: "absolute",
                                top: 0,
                                left: 0,
                                width: "100%",
                                height: "100%",
                                objectFit: "cover",
                              }}
                            />
                            <div
                              style={{
                                position: "absolute",
                                inset: 0,
                                pointerEvents: "none",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                              }}
                            >
                              <div
                                style={{
                                  width: "240px",
                                  height: "330px",
                                  border: "2px dashed rgba(223, 192, 143, 0.88)",
                                  borderRadius: "150px",
                                  boxShadow: "0 0 0 9999px rgba(10, 7, 5, 0.62)",
                                }}
                              />
                              <div
                                style={{
                                  position: "absolute",
                                  bottom: "24px",
                                  color: "#dfc08f",
                                  fontWeight: 700,
                                  fontSize: "12.5px",
                                  letterSpacing: "1.6px",
                                  textShadow: "0 2px 6px rgba(0,0,0,0.9)",
                                }}
                              >
                                {t("VUI LÒNG ĐƯA KHUÔN MẶT VÀO KHUNG", "PLEASE FIT YOUR FACE INSIDE THE FRAME")}
                              </div>
                            </div>
                          </>
                        ) : (
                          <img
                            src={imageSrc as string}
                            alt={t("Ảnh khuôn mặt xem trước", "Face photo preview")}
                            style={{ width: "100%", height: "100%", objectFit: "cover" }}
                          />
                        )}
                        <canvas ref={canvasRef} style={{ display: "none" }} />
                      </div>

                      <div
                        className="d-flex justify-content-center gap-3 w-100 flex-wrap"
                        style={{ maxWidth: "460px" }}
                      >
                        {isCameraOpen ? (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                setIsCameraOpen(false);
                                const stream = videoRef.current?.srcObject as MediaStream;
                                stream?.getTracks().forEach((track) => track.stop());
                              }}
                              style={{
                                flex: 1,
                                height: "52px",
                                background: "rgba(255,255,255,0.06)",
                                color: "#ffffff",
                                border: "1px solid rgba(223, 192, 143, 0.36)",
                                borderRadius: "4px",
                                fontWeight: 700,
                                fontSize: "13px",
                                letterSpacing: "1.4px",
                                textTransform: "uppercase",
                                cursor: "pointer",
                              }}
                            >
                              {t("Hủy Bỏ", "Cancel")}
                            </button>
                            <button
                              type="button"
                              onClick={capturePhoto}
                              className="vf-3d-primary-btn"
                              style={{ flex: 2, height: "52px" }}
                            >
                              <FiCamera size={18} />
                              <span>{t("CHỤP NGAY", "CAPTURE NOW")}</span>
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                setImageSrc(null);
                                setErrorMsg(null);
                              }}
                              style={{
                                flex: 1,
                                height: "52px",
                                background: "rgba(255,255,255,0.06)",
                                color: "#ffffff",
                                border: "1px solid rgba(223, 192, 143, 0.36)",
                                borderRadius: "4px",
                                fontWeight: 700,
                                fontSize: "13px",
                                letterSpacing: "1.4px",
                                textTransform: "uppercase",
                                cursor: "pointer",
                              }}
                            >
                              {t("Chọn Lại", "Choose Again")}
                            </button>
                            <button
                              type="button"
                              onClick={analyzeFace}
                              className="vf-3d-primary-btn"
                              style={{ flex: 2, height: "52px", fontSize: "14px" }}
                            >
                              <span>{t("PHÂN TÍCH NGAY", "ANALYZE NOW")}</span>
                              <i className="ti-arrow-right" />
                            </button>
                          </>
                        )}
                      </div>

                      {errorMsg && (
                        <div
                          className="w-100 mt-4 p-3 text-center"
                          style={{
                            maxWidth: "480px",
                            background: "rgba(239, 68, 68, 0.14)",
                            border: "1px solid rgba(248, 113, 113, 0.45)",
                            borderRadius: "6px",
                            color: "#fecaca",
                            fontSize: "14px",
                            fontWeight: 500,
                            lineHeight: 1.55,
                          }}
                        >
                          {errorMsg}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Trạng thái đang quét AI */}
              {isAnalyzing && (
                <div
                  className="d-flex flex-column align-items-center"
                  style={{ padding: "48px 0" }}
                >
                  <div
                    style={{
                      position: "relative",
                      width: "260px",
                      height: "330px",
                      borderRadius: "8px",
                      overflow: "hidden",
                      border: "2px solid #dfc08f",
                      boxShadow: "0 0 42px rgba(223, 192, 143, 0.35)",
                      marginBottom: "32px",
                    }}
                  >
                    <img
                      src={imageSrc as string}
                      alt={t("Đang phân tích khuôn mặt", "Analyzing your face")}
                      style={{ width: "100%", height: "100%", objectFit: "cover" }}
                    />
                    <div
                      style={{
                        position: "absolute",
                        inset: 0,
                        background: "rgba(223, 192, 143, 0.12)",
                      }}
                    />
                    <div className="vf-ai-scan-laser" />
                  </div>
                  <div
                    style={{
                      fontFamily: '"Playfair Display", Georgia, serif',
                      fontSize: "26px",
                      color: "#ffffff",
                      marginBottom: "8px",
                    }}
                  >
                    {t("Đang phân tích dáng khuôn mặt...", "Analyzing your face shape...")}
                  </div>
                  <p style={{ color: "#dfc08f", fontSize: "14px", margin: 0 }}>
                    {t("AI đang đo ngũ quan và lập bảng gợi ý kiểu tóc chuẩn tỷ lệ dành riêng cho bạn", "Our AI is measuring your features and building a lookbook of well-proportioned hairstyles made just for you")}
                  </p>
                </div>
              )}

              {/* KẾT QUẢ BẢNG LOOKBOOK CHUẨN ẢNH MẪU (Cột trái: Ảnh gốc + Sơ đồ dáng mặt | Phải: 3 Best + 3 Good + 2 Less Ideal) */}
              {result && !isAnalyzing && (() => {
                const { mostSuitable, quiteSuitable, notSuitable } = getLookbookGroups();

                return (
                  <div className="vf-lb-wrapper animate-[fadeIn_0.5s_ease-out]">
                    {/* Thanh trạng thái tìm kiểu tóc phù hợp phía trên bảng Lookbook */}
                    <div className="vf-lb-topbar">
                      <div className="vf-lb-topbar-status">
                        {isScanningBoard || activeLoadingCount > 0 ? (
                          <span className="vf-lb-status-chip is-busy">
                            {t("Đang tìm kiểu tóc phù hợp...", "Finding your matching hairstyles...")}
                          </span>
                        ) : generatedCount > 0 ? (
                          <span className="vf-lb-status-chip is-done">
                            {t("Kiểu tóc phù hợp nhất đã được thử trên gương mặt bạn · Bấm vào ảnh để so sánh", "Your best-matching style has been tried on your face · Tap a photo to compare")}
                          </span>
                        ) : tryOnQuotaNotice ? (
                          <span className="vf-lb-status-chip is-info">
                            {tryOnQuotaNotice}
                          </span>
                        ) : null}
                      </div>

                      <div className="vf-lb-topbar-btns">
                        {imageSrc && hairstyles.length > 0 && activeLoadingCount === 0 && !isScanningBoard && (
                          <button
                            type="button"
                            className="vf-pricing-mini-btn"
                            style={{ marginTop: 0 }}
                            onClick={() =>
                              startScanAndReveal(imageSrc, hairstyles, result.faceShape || "")
                            }
                          >
                            <FiRefreshCw size={12} />
                            <span>{t("Tìm lại kiểu phù hợp", "Find matches again")}</span>
                          </button>
                        )}
                        <button
                          type="button"
                          className="vf-pricing-mini-btn"
                          style={{ marginTop: 0 }}
                          onClick={resetAnalysis}
                        >
                          <FiCamera size={12} />
                          <span>{t("Chọn ảnh khác", "Choose another photo")}</span>
                        </button>
                      </div>
                    </div>

                    {/* Bố cục Lookbook 2 cột chính xác giống ảnh tham khảo */}
                    <div className="vf-lb-board">
                      {/* CỘT TRÁI: Ảnh hiện tại + Sơ đồ Dáng Khuôn Mặt */}
                      <aside className="vf-lb-left">
                        <div className="vf-lb-current-card">
                          <div className="vf-lb-current-head">{t("ẢNH HIỆN TẠI CỦA BẠN", "YOUR CURRENT PHOTO")}</div>
                          <div className="vf-lb-current-media">
                            <img src={imageSrc as string} alt={t("Ảnh hiện tại của bạn", "Your current photo")} />
                          </div>
                        </div>

                        <div className="vf-lb-shape-card">
                          <div className="vf-lb-shape-kicker">{t("DÁNG KHUÔN MẶT", "FACE SHAPE")}</div>
                          <div className="vf-lb-shape-diagram">
                            <FaceShapeDiagram shape={result.faceShape} />
                          </div>
                          <div className="vf-lb-shape-title">{t(shapeMeta.vi, shapeMeta.en + " FACE")}</div>
                          <div className="vf-lb-shape-sub">
                            {t(shapeMeta.en + " · Độ chính xác", "Accuracy")}{" "}
                            <strong>{Math.round((result.confidenceScore || 0.95) * 100)}%</strong>
                          </div>

                          <ul className="vf-lb-char-list">
                            {result.characteristics && result.characteristics.length > 0 ? (
                              result.characteristics.map((c: string, idx: number) => (
                                <li key={idx}>{c}</li>
                              ))
                            ) : (
                              <>
                                <li>{t("Tỷ lệ ngũ quan cân đối, nam tính", "Balanced, masculine facial proportions")}</li>
                                <li>{t("Phù hợp đa dạng kiểu fade & layer", "Suits a wide range of fade & layered styles")}</li>
                              </>
                            )}
                          </ul>
                        </div>
                      </aside>

                      {/* CỘT PHẢI: Hàng trên 3 kiểu PHÙ HỢP NHẤT | Hàng dưới chia 2 khối KHÁ PHÙ HỢP (3) & KHÔNG PHÙ HỢP (2) */}
                      <div className="vf-lb-right">
                        {/* Khối trên: PHÙ HỢP NHẤT (3 ảnh) */}
                        <div className="vf-lb-band is-best">
                          <div className="vf-lb-band-head is-best">
                            <FiThumbsUp size={15} />
                            <span>{t("PHÙ HỢP NHẤT · BEST MATCHES", "BEST MATCHES")}</span>
                          </div>
                          <div className="vf-lb-grid-3">
                            {mostSuitable.map((st) => renderLookbookCard(st, "best"))}
                          </div>
                        </div>

                        {/* Hàng dưới chia tỷ lệ 3 : 2 giống hệt ảnh mẫu */}
                        <div className="vf-lb-bottom-split">
                          {/* Khối dưới trái: KHÁ PHÙ HỢP (3 ảnh) */}
                          <div className="vf-lb-band is-good">
                            <div className="vf-lb-band-head is-good">
                              <FiSmile size={15} />
                              <span>{t("KHÁ PHÙ HỢP · GOOD ALTERNATIVES", "GOOD ALTERNATIVES")}</span>
                            </div>
                            <div className="vf-lb-grid-3 is-compact">
                              {quiteSuitable.map((st) => renderLookbookCard(st, "good"))}
                            </div>
                          </div>

                          {/* Khối dưới phải: KHÔNG PHÙ HỢP (2 ảnh) */}
                          <div className="vf-lb-band is-low">
                            <div className="vf-lb-band-head is-low">
                              <FiX size={16} />
                              <span>{t("KHÔNG PHÙ HỢP · LESS IDEAL", "LESS IDEAL")}</span>
                            </div>
                            <div className="vf-lb-grid-2 is-compact">
                              {notSuitable.map((st) => renderLookbookCard(st, "low"))}
                            </div>
                          </div>
                        </div>

                        {/* Hộp tư vấn dịch vụ salon cá nhân hóa gọn phía dưới */}
                        <div className="vf-lb-advice-box">
                          <div className="vf-lb-advice-title">
                            <FiStar size={15} />
                            <span>{t("GỢI Ý DỊCH VỤ CÁ NHÂN HÓA TẠI VINTAGE FADE", "PERSONALIZED SERVICE RECOMMENDATION AT VINTAGE FADE")}</span>
                          </div>
                          <p>
                            {result.personalizedSuggestion ||
                              t(
                                `Với dáng ${shapeMeta.vi}, AI đề xuất bạn chọn Cắt tóc nam kết hợp tạo phồng tự nhiên ở phần đỉnh và Fade gọn hai bên để tôn lên đường nét gương mặt.`,
                                `For your ${shapeMeta.en.toLowerCase()} face shape, our AI recommends a men's haircut with natural volume on top and a clean fade on the sides to accentuate your facial features.`
                              )}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>
        </div>
      </div>

      {/* Modal phóng to so sánh Ảnh gốc vs Kiểu tóc đã ghép AI */}
      {previewStyle && (
        <div
          className="vf-lb-modal-backdrop"
          onClick={() => setPreviewStyle(null)}
          role="dialog"
          aria-modal="true"
        >
          <div className="vf-lb-modal" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="vf-lb-modal-close"
              onClick={() => setPreviewStyle(null)}
              aria-label={t("Đóng", "Close")}
            >
              <FiX size={18} />
            </button>

            <div className="vf-lb-modal-head">
              <h3>{previewStyle.name}</h3>
              <span>{t("Độ phù hợp", "Match score")}: {previewStyle.suitabilityScore}%</span>
            </div>

            <div className="vf-lb-modal-compare">
              <div className="vf-lb-modal-col">
                <div className="vf-lb-modal-cap">{t("Ảnh hiện tại", "Current photo")}</div>
                <img src={imageSrc as string} alt={t("Ảnh hiện tại", "Current photo")} />
              </div>
              <div className="vf-lb-modal-col">
                <div className="vf-lb-modal-cap">
                  {tryOnImages[previewStyle.id] ? t("Kiểu tóc trên gương mặt bạn", "Hairstyle on your face") : t("Kiểu tóc gợi ý", "Suggested hairstyle")}
                </div>
                <img
                  src={
                    tryOnImages[previewStyle.id] ||
                    previewStyle.images?.[0]?.imageUrl ||
                    "https://placehold.co/400x500/111111/c8a97e?text=Hairstyle"
                  }
                  alt={previewStyle.name}
                />
              </div>
            </div>

            {previewStyle.description && (
              <p className="vf-lb-modal-desc">{previewStyle.description}</p>
            )}

            <div className="vf-lb-modal-actions">
              <button
                type="button"
                className="vf-pricing-mini-btn"
                style={{ marginTop: 0, height: "44px", padding: "0 18px" }}
                onClick={() => retrySingleTryOn(previewStyle)}
                disabled={Boolean(tryOnLoading[previewStyle.id])}
              >
                <FiRefreshCw size={14} />
                <span>
                  {tryOnLoading[previewStyle.id] ? t("Đang tìm kiểu tóc phù hợp...", "Finding your matching hairstyles...") : t("Thử kiểu này trên mặt bạn", "Try this style on your face")}
                </span>
              </button>
              <button
                type="button"
                className="vf-3d-primary-btn"
                style={{ height: "44px", padding: "0 24px" }}
                onClick={() => handleBookHairstyle(previewStyle.name)}
              >
                <span>{t("Đặt lịch kiểu này ngay", "Book this style now")}</span>
                <i className="ti-arrow-right" />
              </button>
            </div>
          </div>
        </div>
      )}

      <style>{`
        .vf-ai-scan-laser {
          position: absolute;
          left: 0;
          right: 0;
          height: 3px;
          background: #f5d393;
          box-shadow: 0 0 18px #dfc08f, 0 0 32px rgba(255, 198, 92, 0.85);
          animation: vfAiScan 2s ease-in-out infinite;
        }
        @keyframes vfAiScan {
          0%, 100% { top: 4%; }
          50% { top: 94%; }
        }
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
};

export default AIHairstylePage;
