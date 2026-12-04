import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import * as THREE from "three";
import { useBookingNavigation } from "../../hooks/useBookingNavigation";
import { useLanguage } from "../../contexts/LanguageContext";
import { useQuery } from "@tanstack/react-query";
import { reviewService } from "../../services/review.service";
import { maskName } from "../customer/ReviewsShowcase";

const CORE_SERVICES = [
  {
    num: "01",
    title: "Cắt Tóc Chuẩn Form",
    price: "Từ 120.000đ",
    duration: "45 – 60 phút",
    desc: "Tư vấn dáng đầu, đường Fade sắc nét kết hợp gội xả thư giãn & tạo kiểu sáp cao cấp.",
  },
  {
    num: "02",
    title: "Uốn Tạo Kiểu Xu Hướng",
    price: "Từ 349.000đ",
    duration: "90 phút",
    desc: "Uốn Layer, Con Sâu, Side Part Hàn Quốc bằng thuốc chính hãng giữ nếp tự nhiên bền đẹp.",
  },
  {
    num: "03",
    title: "Nhuộm & Dưỡng Sinh",
    price: "Từ 299.000đ",
    duration: "90 – 120 phút",
    desc: "Nhuộm màu thời trang tôn da kết hợp phục hồi chuyên sâu & massage cổ vai gáy.",
  },
];

const PRICING_LEFT = [
  { title: "Cắt Master", price: "200.000đ", desc: "Cắt chuyên sâu cùng Master Barber (60 phút)" },
  { title: "Cắt Senior", price: "120.000đ", desc: "Cắt tạo form sắc nét từng chi tiết (45 phút)" },
  { title: "Nhuộm tiêu chuẩn", price: "299.000đ", desc: "Màu cơ bản bền đẹp, ít hư tổn (90 phút)" },
  { title: "Nhuộm thời trang", price: "499.000đ", desc: "Bảng màu xu hướng cá tính (120 phút)" },
];

const PRICING_RIGHT = [
  { title: "Uốn tiêu chuẩn", price: "349.000đ", desc: "Uốn nếp Hàn Quốc tự nhiên, dễ chăm (90 phút)" },
  { title: "Uốn cao cấp", price: "499.000đ", desc: "Thuốc uốn cao cấp bảo vệ cấu trúc tóc (120 phút)" },
  { title: "Gội dưỡng sinh cổ vai gáy", price: "99.000đ", desc: "Thư giãn sâu, giảm căng thẳng (45 phút)" },
  { title: "Combo Cắt + Gội dưỡng sinh", price: "129.000đ", desc: "Gói chăm sóc toàn diện được yêu thích (75 phút)" },
];

const MASTER_BARBERS = [
  { name: "Alex Tuấn", role: "Senior Barber", rating: "4.8", avatar: "/img/hairstyles/3.jpg" },
  { name: "Kevin Phong", role: "Senior Barber", rating: "4.7", avatar: "/img/hairstyles/5.jpg" },
  { name: "Tony Vũ", role: "Senior Barber", rating: "4.8", avatar: "/img/hairstyles/2.jpg" },
  { name: "Hoàng Fade", role: "Master Barber", rating: "4.9", avatar: "/img/hairstyles/1.jpg" },
];

const TESTIMONIALS = [
  {
    name: "Minh Quân Trần",
    role: "Khách hàng thân thiết",
    avatar: "/customer/img/team/1.jpg",
    quote:
      "Thợ cắt cực kỳ tỉ mỉ, tư vấn đúng dáng mặt. Không gian ấm cúng sang trọng, mỗi lần cắt xong đều ưng ý tuyệt đối.",
  },
  {
    name: "Công Nguyễn",
    role: "Khách hàng doanh nhân",
    avatar: "/customer/img/team/2.jpg",
    quote:
      "Đặt lịch online chọn đúng thợ quen không phải chờ đợi. Đường fade sắc gọn, gội dưỡng sinh cực kỳ thư giãn.",
  },
  {
    name: "Hoàng Nam Lê",
    role: "Khách hàng trải nghiệm AI Stylist",
    avatar: "/customer/img/team/3.jpg",
    quote:
      "Thử tính năng AI phân tích khuôn mặt xong đặt cắt luôn kiểu gợi ý — ra ngoài ai cũng khen hợp và gọn gàng hơn hẳn.",
  },
];

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

// Ánh sáng studio nội thất tiệm Barber ấm áp (PBR reflection cho đồng, da bò, kính, thép Nhật)
function createStudioEnvTexture(renderer: THREE.WebGLRenderer): THREE.Texture {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x1b120b);

  const panelGeo = new THREE.PlaneGeometry(8, 8);
  const panels: Array<{
    color: number;
    pos: [number, number, number];
    rot: [number, number, number];
    scale: [number, number, number];
  }> = [
    { color: 0xffe4b8, pos: [0, 7, 2], rot: [Math.PI / 2, 0, 0], scale: [2.2, 1.4, 1] },
    { color: 0xf0be78, pos: [8, 2.5, 3], rot: [0, -Math.PI / 2, 0], scale: [1.6, 1.8, 1] },
    { color: 0xb67e43, pos: [-8, 1.5, 2], rot: [0, Math.PI / 2, 0], scale: [1.6, 1.6, 1] },
    { color: 0x7c5a38, pos: [0, 2, -8], rot: [0, 0, 0], scale: [2.4, 1.4, 1] },
    { color: 0x3f2918, pos: [0, -6, 0], rot: [-Math.PI / 2, 0, 0], scale: [2.4, 2.4, 1] },
  ];

  const mats: THREE.Material[] = [];
  for (const p of panels) {
    const mat = new THREE.MeshBasicMaterial({ color: p.color, side: THREE.DoubleSide });
    mats.push(mat);
    const mesh = new THREE.Mesh(panelGeo, mat);
    mesh.position.set(...p.pos);
    mesh.rotation.set(...p.rot);
    mesh.scale.set(...p.scale);
    envScene.add(mesh);
  }

  const rt = pmrem.fromScene(envScene, 0.04);
  panelGeo.dispose();
  mats.forEach((m) => m.dispose());
  pmrem.dispose();
  return rt.texture;
}

// Sàn caro đá cẩm thạch đen & đồng vintage đặc trưng tiệm Barber châu Âu
function createBarberFloorTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;

  const tile = 256;
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 2; col++) {
      const isWarm = (row + col) % 2 === 0;
      ctx.fillStyle = isWarm ? "#2a1e15" : "#17110c";
      ctx.fillRect(col * tile, row * tile, tile, tile);

      // Vân đá cẩm thạch nhẹ tinh tế
      ctx.strokeStyle = isWarm
        ? "rgba(218, 184, 130, 0.09)"
        : "rgba(255, 240, 215, 0.05)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(col * tile + 20, row * tile + 40);
      ctx.bezierCurveTo(
        col * tile + 110,
        row * tile + 120,
        col * tile + 170,
        row * tile + 140,
        col * tile + 240,
        row * tile + 225
      );
      ctx.stroke();

      // Đường ron đồng mảnh giữa các viên gạch
      ctx.strokeStyle = "rgba(186, 145, 92, 0.22)";
      ctx.lineWidth = 3;
      ctx.strokeRect(col * tile + 1.5, row * tile + 1.5, tile - 3, tile - 3);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(9, 7);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// Vách gỗ óc chó lam dọc (fluted walnut wood) đặc trưng nội thất Barber cao cấp
function createWalnutWallTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#1c130c";
  ctx.fillRect(0, 0, 512, 512);

  const slatCount = 16;
  const slatW = 512 / slatCount;
  for (let i = 0; i < slatCount; i++) {
    const x = i * slatW;
    const grad = ctx.createLinearGradient(x, 0, x + slatW, 0);
    grad.addColorStop(0, "#120b07");
    grad.addColorStop(0.18, "#342216");
    grad.addColorStop(0.55, "#422b1c");
    grad.addColorStop(0.86, "#26180f");
    grad.addColorStop(1, "#0f0905");
    ctx.fillStyle = grad;
    ctx.fillRect(x, 0, slatW, 512);
  }

  // Nẹp ngang đồng mảnh giữa tường
  ctx.fillStyle = "rgba(210, 172, 114, 0.22)";
  ctx.fillRect(0, 345, 512, 6);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// Texture sọc xoắn Luxury Vintage Barber Pole
function createBarberPoleTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#efe3cf";
  ctx.fillRect(0, 0, 512, 512);

  const stripes: Array<{ offset: number; width: number; color: string }> = [
    { offset: 0, width: 112, color: "#8c1d18" },
    { offset: 112, width: 14, color: "#d8b475" },
    { offset: 126, width: 116, color: "#f3eadb" },
    { offset: 242, width: 14, color: "#d8b475" },
    { offset: 256, width: 112, color: "#151210" },
    { offset: 368, width: 14, color: "#d8b475" },
    { offset: 382, width: 116, color: "#f3eadb" },
    { offset: 498, width: 14, color: "#d8b475" },
  ];

  for (let rep = -2; rep <= 3; rep++) {
    const base = rep * 512;
    for (const s of stripes) {
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.moveTo(base + s.offset, 0);
      ctx.lineTo(base + s.offset + s.width, 0);
      ctx.lineTo(base + s.offset + s.width + 512, 512);
      ctx.lineTo(base + s.offset + 512, 512);
      ctx.closePath();
      ctx.fill();
    }
  }

  const sheen = ctx.createLinearGradient(0, 0, 512, 0);
  sheen.addColorStop(0, "rgba(0,0,0,0.14)");
  sheen.addColorStop(0.5, "rgba(255,255,255,0.08)");
  sheen.addColorStop(1, "rgba(0,0,0,0.14)");
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, 512, 512);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 2.6);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// Giao diện nền khung chụp ảnh AI Face-Scan 3D (để trống trung tâm cho khách hàng 3D nhảy vào quét mặt)
function createSmartMirrorTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 760;
  const ctx = canvas.getContext("2d")!;

  const bgGrad = ctx.createLinearGradient(0, 0, 0, 760);
  bgGrad.addColorStop(0, "#1c140d");
  bgGrad.addColorStop(0.5, "#120d09");
  bgGrad.addColorStop(1, "#0b0806");
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, 512, 760);

  // Lưới đo quang học mảnh phía sau khách hàng 3D
  ctx.strokeStyle = "rgba(223, 192, 143, 0.14)";
  ctx.lineWidth = 1.5;
  for (let x = 64; x < 512; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 96);
    ctx.lineTo(x, 600);
    ctx.stroke();
  }
  for (let y = 128; y < 600; y += 64) {
    ctx.beginPath();
    ctx.moveTo(36, y);
    ctx.lineTo(476, y);
    ctx.stroke();
  }

  // 4 góc lấy nét camera vàng đồng [ ]
  ctx.strokeStyle = "#f2d29a";
  ctx.lineWidth = 4;
  const corner = 38;
  const drawBracket = (x: number, y: number, dx: number, dy: number) => {
    ctx.beginPath();
    ctx.moveTo(x, y + dy * corner);
    ctx.lineTo(x, y);
    ctx.lineTo(x + dx * corner, y);
    ctx.stroke();
  };
  drawBracket(54, 120, 1, 1);
  drawBracket(458, 120, -1, 1);
  drawBracket(54, 540, 1, -1);
  drawBracket(458, 540, -1, -1);

  // Thanh HUD trên khung AI
  ctx.fillStyle = "rgba(18, 12, 8, 0.84)";
  ctx.fillRect(36, 36, 440, 44);
  ctx.strokeStyle = "rgba(223, 192, 143, 0.55)";
  ctx.lineWidth = 2;
  ctx.strokeRect(36, 36, 440, 44);
  ctx.fillStyle = "#f2d29a";
  ctx.font = "600 17px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("VINTAGE FADE · AI FACE SCANNER", 256, 64);

  // Thanh kết quả phân tích dưới khung
  ctx.fillStyle = "rgba(16, 11, 7, 0.9)";
  ctx.fillRect(36, 594, 440, 128);
  ctx.strokeStyle = "rgba(223, 192, 143, 0.52)";
  ctx.strokeRect(36, 594, 440, 128);

  ctx.textAlign = "left";
  ctx.fillStyle = "#dfc08f";
  ctx.font = "600 15px system-ui, -apple-system, sans-serif";
  ctx.fillText("DÁNG MẶT: TRÁI XOAN · ĐỘ KHỚP 96%", 56, 632);

  ctx.fillStyle = "#ffffff";
  ctx.font = "700 26px Georgia, serif";
  ctx.fillText("Side Part 7/3 · Low Taper Fade", 56, 672);

  ctx.fillStyle = "rgba(255,255,255,0.68)";
  ctx.font = "400 15px system-ui, -apple-system, sans-serif";
  ctx.fillText("Đang quét 3D & đề xuất 9 kiểu tóc chuẩn tỷ lệ", 56, 704);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// Nhãn nắp hộp sáp vuốt tóc Vintage Fade Pomade 3D
function createPomadeLidTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;

  const grad = ctx.createRadialGradient(256, 256, 20, 256, 256, 256);
  grad.addColorStop(0, "#2b1f15");
  grad.addColorStop(0.75, "#19110b");
  grad.addColorStop(1, "#0f0a06");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  ctx.strokeStyle = "#dfc08f";
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(256, 256, 224, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = "rgba(223, 192, 143, 0.45)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(256, 256, 204, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = "#dfc08f";
  ctx.textAlign = "center";
  ctx.font = "600 22px system-ui, sans-serif";
  ctx.fillText("EST. 2020 · HANOI", 256, 178);

  ctx.fillStyle = "#ffffff";
  ctx.font = "700 46px Georgia, serif";
  ctx.fillText("VINTAGE", 256, 246);
  ctx.fillStyle = "#dfc08f";
  ctx.font = "italic 600 42px Georgia, serif";
  ctx.fillText("Fade Pomade", 256, 300);

  ctx.fillStyle = "rgba(255,255,255,0.7)";
  ctx.font = "600 18px system-ui, sans-serif";
  ctx.fillText("MATTE CLAY · STRONG HOLD", 256, 354);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createBarberCardTexture(barber: {
  name: string;
  role: string;
  rating: string;
  avatar: string;
}): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 680;
  const ctx = canvas.getContext("2d")!;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;

  const drawFrame = (img?: HTMLImageElement) => {
    ctx.fillStyle = "#16110d";
    ctx.fillRect(0, 0, 512, 680);

    if (img) {
      const imgRatio = img.width / img.height;
      const boxRatio = 512 / 680;
      let sx = 0;
      let sy = 0;
      let sw = img.width;
      let sh = img.height;
      if (imgRatio > boxRatio) {
        sw = img.height * boxRatio;
        sx = (img.width - sw) * 0.5;
      } else {
        sh = img.width / boxRatio;
        sy = (img.height - sh) * 0.18;
      }
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, 512, 680);
    }

    const grad = ctx.createLinearGradient(0, 320, 0, 680);
    grad.addColorStop(0, "rgba(12, 9, 7, 0)");
    grad.addColorStop(0.58, "rgba(12, 9, 7, 0.72)");
    grad.addColorStop(1, "rgba(10, 7, 5, 0.96)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 320, 512, 360);

    ctx.strokeStyle = "rgba(226, 197, 152, 0.72)";
    ctx.lineWidth = 4;
    ctx.strokeRect(14, 14, 484, 652);

    ctx.fillStyle = "rgba(16, 12, 9, 0.78)";
    ctx.beginPath();
    ctx.roundRect(354, 30, 124, 44, 22);
    ctx.fill();
    ctx.strokeStyle = "rgba(226, 197, 152, 0.62)";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = "#f4cb80";
    ctx.font = "bold 22px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(`★ ${barber.rating}`, 416, 59);

    ctx.textAlign = "left";
    ctx.fillStyle = "#e6cba2";
    ctx.font = "600 18px system-ui, -apple-system, sans-serif";
    ctx.fillText(barber.role.toUpperCase(), 34, 578);

    ctx.fillStyle = "#ffffff";
    ctx.font = "700 40px Georgia, serif";
    ctx.fillText(barber.name, 34, 628);

    tex.needsUpdate = true;
  };

  drawFrame();
  const img = new Image();
  img.crossOrigin = "anonymous";
  img.onload = () => drawFrame(img);
  img.src = barber.avatar;

  return tex;
}

// Hào quang ánh sáng vàng ấm nở quanh bóng đèn Edison khi bật sáng
function createBulbGlowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d")!;
  const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 64);
  grad.addColorStop(0, "rgba(255, 245, 214, 1)");
  grad.addColorStop(0.28, "rgba(255, 205, 118, 0.72)");
  grad.addColorStop(0.62, "rgba(232, 162, 68, 0.24)");
  grad.addColorStop(1, "rgba(232, 162, 68, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Mặt kính gương Salon hắt sáng viền LED vàng & vệt phản chiếu ấm khi bật đèn
function createLitMirrorGlassTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 384;
  const ctx = canvas.getContext("2d")!;

  const grad = ctx.createLinearGradient(0, 0, 256, 384);
  grad.addColorStop(0, "#4e3924");
  grad.addColorStop(0.45, "#2b1f14");
  grad.addColorStop(1, "#3d2c1b");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 384);

  // Vệt phản chiếu ánh sáng chéo trên mặt gương kính
  ctx.fillStyle = "rgba(255, 232, 188, 0.26)";
  ctx.beginPath();
  ctx.moveTo(28, 0);
  ctx.lineTo(104, 0);
  ctx.lineTo(0, 175);
  ctx.lineTo(0, 102);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "rgba(255, 224, 170, 0.14)";
  ctx.beginPath();
  ctx.moveTo(154, 0);
  ctx.lineTo(205, 0);
  ctx.lineTo(0, 320);
  ctx.lineTo(0, 265);
  ctx.closePath();
  ctx.fill();

  // Viền sáng gương trang điểm LED âm bên trong mép gương
  ctx.strokeStyle = "rgba(255, 228, 172, 0.9)";
  ctx.lineWidth = 10;
  ctx.strokeRect(12, 12, 232, 360);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export default function Barber3DShowcase() {
  const handleBookingClick = useBookingNavigation();
  const pageRef = useRef<HTMLDivElement>(null);
  const canvasHostRef = useRef<HTMLDivElement>(null);
  const sectionRefs = useRef<(HTMLElement | null)[]>([]);
  const serviceCardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const pricingBoardRef = useRef<HTMLDivElement>(null);
  const pricingColRefs = useRef<(HTMLDivElement | null)[]>([]);
  const reviewCardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const closingCtaRef = useRef<HTMLDivElement>(null);
  const [webglFallback, setWebglFallback] = useState(false);

  // Chuyển động chiều sâu 3D cho từng khối nội dung khi cuộn tới
  useEffect(() => {
    const root = pageRef.current;
    if (!root) return;
    const targets = root.querySelectorAll<HTMLElement>(".vf-fp-anim");
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-inview");
          }
        });
      },
      { threshold: 0.14, rootMargin: "0px 0px -40px 0px" }
    );
    targets.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  // Engine WebGL 3D không gian phòng Barber Atelier thực thụ (0 hiệu ứng vũ trụ)
  useEffect(() => {
    const hostEl = canvasHostRef.current;
    const pageEl = pageRef.current;
    if (!hostEl || !pageEl) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: false,
        powerPreference: "high-performance",
      });
    } catch {
      setWebglFallback(true);
      return;
    }

    const width = window.innerWidth;
    const height = window.innerHeight;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    hostEl.innerHTML = "";
    hostEl.appendChild(renderer.domElement);

    const disposables: Array<{ dispose: () => void }> = [];
    const trackDisp = <T extends { dispose: () => void }>(item: T): T => {
      disposables.push(item);
      return item;
    };

    // Không gian nâu espresso ấm của tiệm Barber cổ điển (thay vì đen vũ trụ)
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x160f09);
    scene.fog = new THREE.FogExp2(0x160f09, 0.052);

    const envTexture = trackDisp(createStudioEnvTexture(renderer));
    scene.environment = envTexture;

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 65);
    camera.position.set(0, 0.18, 7.0);

    // Ánh sáng nội thất tiệm Barber ấm áp (sẽ bừng sáng khi kéo dây đèn Edison)
    const ambientLight = new THREE.AmbientLight(0xffe7c7, 0.56);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0xffe2b3, 2.35);
    keyLight.position.set(4.5, 6.5, 6.5);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xe09f54, 1.75);
    rimLight.position.set(-5.5, 3.5, -3.5);
    scene.add(rimLight);

    const warmFill = new THREE.PointLight(0xffbe73, 4.4, 22, 1.35);
    warmFill.position.set(2.4, 2.2, 3.4);
    scene.add(warmFill);

    const mirrorGlowLight = new THREE.PointLight(0xffcf82, 1.8, 22, 1.35);
    mirrorGlowLight.position.set(0, 1.35, -3.2);
    scene.add(mirrorGlowLight);

    const pendantRoomLight = new THREE.PointLight(0xffc36d, 1.4, 24, 1.3);
    pendantRoomLight.position.set(0, 2.4, -1.6);
    scene.add(pendantRoomLight);

    // Vật liệu PBR chủ đạo đặc trưng nội thất tiệm Barber
    const brassMat = trackDisp(
      new THREE.MeshStandardMaterial({
        color: 0xdab479,
        metalness: 0.9,
        roughness: 0.2,
        envMapIntensity: 1.4,
      })
    );
    const darkBrassMat = trackDisp(
      new THREE.MeshStandardMaterial({
        color: 0x765432,
        metalness: 0.86,
        roughness: 0.3,
        envMapIntensity: 1.15,
      })
    );
    const chromeSteelMat = trackDisp(
      new THREE.MeshStandardMaterial({
        color: 0xf0f4f8,
        metalness: 0.96,
        roughness: 0.1,
        envMapIntensity: 1.8,
      })
    );
    const cognacLeatherMat = trackDisp(
      new THREE.MeshStandardMaterial({
        color: 0x6b2f19,
        metalness: 0.08,
        roughness: 0.42,
        envMapIntensity: 0.9,
      })
    );
    const darkWalnutMat = trackDisp(
      new THREE.MeshStandardMaterial({
        color: 0x2f1c11,
        metalness: 0.12,
        roughness: 0.48,
      })
    );
    const darkMarbleMat = trackDisp(
      new THREE.MeshStandardMaterial({
        color: 0x1e1611,
        metalness: 0.24,
        roughness: 0.18,
        envMapIntensity: 1.15,
      })
    );
    const edisonBulbMat = trackDisp(
      new THREE.MeshStandardMaterial({
        color: 0xffe4ad,
        emissive: 0xffb85c,
        emissiveIntensity: 2.2,
        roughness: 0.15,
      })
    );
    const warmLedMat = trackDisp(
      new THREE.MeshStandardMaterial({
        color: 0xffe3ab,
        emissive: 0xe6b462,
        emissiveIntensity: 1.5,
        roughness: 0.2,
      })
    );

    // =========================================================================
    // KIẾN TRÚC PHÒNG BARBERSHOP ATELIER 3D (NỀN THẬT — KHÔNG CÒN NỀN VŨ TRỤ)
    // =========================================================================
    const roomGroup = new THREE.Group();
    scene.add(roomGroup);

    // Sàn gạch caro đá cẩm thạch đen & đồng
    const floorTex = trackDisp(createBarberFloorTexture());
    const floorGeo = trackDisp(new THREE.PlaneGeometry(34, 24));
    const floorMat = trackDisp(
      new THREE.MeshStandardMaterial({
        map: floorTex,
        metalness: 0.26,
        roughness: 0.24,
        envMapIntensity: 1.1,
      })
    );
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.set(0, -2.42, -1.5);
    roomGroup.add(floorMesh);

    // Tường vách lam gỗ óc chó phía sau
    const wallTex = trackDisp(createWalnutWallTexture());
    const wallGeo = trackDisp(new THREE.PlaneGeometry(34, 14));
    const wallMat = trackDisp(
      new THREE.MeshStandardMaterial({
        map: wallTex,
        metalness: 0.1,
        roughness: 0.56,
      })
    );
    const backWall = new THREE.Mesh(wallGeo, wallMat);
    backWall.position.set(0, 2.2, -5.8);
    roomGroup.add(backWall);

    // Chân tường gỗ & nẹp đồng chạy ngang phòng
    const baseboardGeo = trackDisp(new THREE.BoxGeometry(34, 0.35, 0.18));
    const baseboard = new THREE.Mesh(baseboardGeo, darkWalnutMat);
    baseboard.position.set(0, -2.24, -5.7);
    roomGroup.add(baseboard);

    const trimLineGeo = trackDisp(new THREE.BoxGeometry(34, 0.045, 0.22));
    const trimLine = new THREE.Mesh(trimLineGeo, brassMat);
    trimLine.position.set(0, -2.06, -5.68);
    roomGroup.add(trimLine);

    // 3 Gương vòm Salon hắt sáng LED vàng (sáng rực đồng bộ khi kéo dây bóng đèn Edison)
    const mirrorBackGeo = trackDisp(new THREE.BoxGeometry(2.15, 3.35, 0.08));
    const mirrorGlassGeo = trackDisp(new THREE.PlaneGeometry(1.94, 3.12));
    const litMirrorTex = trackDisp(createLitMirrorGlassTexture());
    const mirrorLedMat = trackDisp(
      new THREE.MeshStandardMaterial({
        color: 0xffe8ba,
        emissive: 0xffc668,
        emissiveIntensity: 0.35,
        roughness: 0.2,
      })
    );
    const mirrorGlassMat = trackDisp(
      new THREE.MeshStandardMaterial({
        color: 0x2a1f16,
        map: litMirrorTex,
        emissive: 0xffcb78,
        emissiveMap: litMirrorTex,
        emissiveIntensity: 0.08,
        metalness: 0.82,
        roughness: 0.12,
        envMapIntensity: 1.5,
      })
    );
    const archTrimGeo = trackDisp(new THREE.TorusGeometry(1.02, 0.045, 12, 36, Math.PI));
    const archLedGeo = trackDisp(new THREE.TorusGeometry(0.96, 0.02, 10, 36, Math.PI));
    const shelfGeo = trackDisp(new THREE.BoxGeometry(2.35, 0.1, 0.52));

    [-4.8, 0, 4.8].forEach((mx) => {
      const alcove = new THREE.Group();
      alcove.position.set(mx, 0.35, -5.68);

      // Viền LED hắt sáng quanh khung gương
      const glowFrame = new THREE.Mesh(mirrorBackGeo, mirrorLedMat);
      glowFrame.scale.set(1.06, 1.04, 0.5);
      glowFrame.position.z = -0.025;
      alcove.add(glowFrame);

      const frame = new THREE.Mesh(mirrorBackGeo, brassMat);
      alcove.add(frame);

      const glass = new THREE.Mesh(mirrorGlassGeo, mirrorGlassMat);
      glass.position.z = 0.045;
      alcove.add(glass);

      const arch = new THREE.Mesh(archTrimGeo, brassMat);
      arch.position.set(0, 1.64, 0.03);
      alcove.add(arch);

      const archLed = new THREE.Mesh(archLedGeo, mirrorLedMat);
      archLed.position.set(0, 1.64, 0.048);
      alcove.add(archLed);

      // Kệ gỗ óc chó đặt dưới gương Barber
      const shelf = new THREE.Mesh(shelfGeo, darkWalnutMat);
      shelf.position.set(0, -1.85, 0.28);
      alcove.add(shelf);

      roomGroup.add(alcove);
    });

    // Dàn 4 bóng đèn thả trần Edison dây dài + dây kéo công tắc đồng tương tác bật sáng toàn tiệm
    const pendantBulbMat = trackDisp(
      new THREE.MeshStandardMaterial({
        color: 0xffe4ad,
        emissive: 0xffb854,
        emissiveIntensity: 0.5,
        roughness: 0.14,
      })
    );
    const bulbGlowTex = trackDisp(createBulbGlowTexture());
    const cordGeo = trackDisp(new THREE.CylinderGeometry(0.014, 0.014, 3.8, 8));
    const socketGeo = trackDisp(new THREE.CylinderGeometry(0.065, 0.08, 0.16, 16));
    const shadeGeo = trackDisp(new THREE.ConeGeometry(0.28, 0.24, 24, 1, true));
    const bulbGeo = trackDisp(new THREE.SphereGeometry(0.11, 18, 18));
    const pullChainGeo = trackDisp(new THREE.CylinderGeometry(0.008, 0.008, 0.85, 8));
    const pullBeadGeo = trackDisp(new THREE.SphereGeometry(0.016, 8, 8));
    const pullKnobGeo = trackDisp(new THREE.CapsuleGeometry(0.042, 0.06, 8, 12));
    const pullHitGeo = trackDisp(new THREE.CylinderGeometry(0.36, 0.36, 2.0, 10));
    const pullHitMat = trackDisp(
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
    );

    const lampPullGroups: THREE.Group[] = [];
    const bulbHaloSprites: THREE.Sprite[] = [];
    const pullHitTargets: THREE.Object3D[] = [];

    [
      { x: -4.4, y: 2.15, z: -2.25 },
      { x: -1.5, y: 1.92, z: -2.15 },
      { x: 1.5, y: 1.92, z: -2.15 },
      { x: 4.4, y: 2.15, z: -2.25 },
    ].forEach((lp, idx) => {
      const lamp = new THREE.Group();
      lamp.position.set(lp.x, lp.y, lp.z);

      // Dây thả trần dài nối lên trần
      const cord = new THREE.Mesh(cordGeo, darkBrassMat);
      cord.position.y = 2.0;
      lamp.add(cord);

      const socket = new THREE.Mesh(socketGeo, brassMat);
      socket.position.y = 0.16;
      lamp.add(socket);

      const shade = new THREE.Mesh(shadeGeo, darkBrassMat);
      shade.position.y = 0.03;
      lamp.add(shade);

      const bulb = new THREE.Mesh(bulbGeo, pendantBulbMat);
      bulb.scale.set(0.92, 1.24, 0.92);
      bulb.position.y = -0.13;
      lamp.add(bulb);

      // Hào quang ánh sáng vàng nở rộ quanh bóng khi bật đèn
      const haloMat = trackDisp(
        new THREE.SpriteMaterial({
          map: bulbGlowTex,
          color: 0xffcf7a,
          transparent: true,
          opacity: 0.14,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      const halo = new THREE.Sprite(haloMat);
      halo.position.y = -0.14;
      halo.scale.setScalar(0.75);
      lamp.add(halo);
      bulbHaloSprites.push(halo);

      // Dây kéo công tắc bằng hạt đồng + tay nắm giọt nước rủ dài xuống để kéo bật đèn
      const pullGroup = new THREE.Group();
      pullGroup.position.set(0.14, -0.04, 0.04);

      const chain = new THREE.Mesh(pullChainGeo, brassMat);
      chain.position.y = -0.44;
      pullGroup.add(chain);

      for (let b = 1; b <= 6; b++) {
        const bead = new THREE.Mesh(pullBeadGeo, brassMat);
        bead.position.y = -b * 0.125;
        pullGroup.add(bead);
      }

      const knob = new THREE.Mesh(pullKnobGeo, brassMat);
      knob.position.y = -0.9;
      pullGroup.add(knob);

      const knobGlow = new THREE.Mesh(
        trackDisp(new THREE.SphereGeometry(0.022, 10, 10)),
        pendantBulbMat
      );
      knobGlow.position.y = -0.96;
      pullGroup.add(knobGlow);

      lamp.add(pullGroup);
      lampPullGroups.push(pullGroup);

      // Vùng bắt chuột rộng vô hình để kéo/bấm dây đèn cực nhạy
      const hitMesh = new THREE.Mesh(pullHitGeo, pullHitMat);
      hitMesh.position.set(0.08, -0.55, 0);
      hitMesh.userData.lampIndex = idx;
      lamp.add(hitMesh);
      pullHitTargets.push(hitMesh);

      roomGroup.add(lamp);
    });

    // =========================================================================
    // HÀM DỰNG DỤNG CỤ BARBER 3D CHUYÊN NGHIỆP (KÉO, LƯỢC, DAO CẠO, SÁP, CHỔI)
    // =========================================================================
    const createBladeGeometry = (mirrorY: boolean) => {
      const sign = mirrorY ? -1 : 1;
      const shape = new THREE.Shape();
      shape.moveTo(-0.08, 0.015 * sign);
      shape.lineTo(1.18, 0.0);
      shape.quadraticCurveTo(0.58, -0.145 * sign, -0.08, -0.118 * sign);
      shape.closePath();
      const geo = new THREE.ExtrudeGeometry(shape, {
        depth: 0.022,
        bevelEnabled: true,
        bevelThickness: 0.008,
        bevelSize: 0.008,
        bevelSegments: 2,
      });
      geo.translate(0, 0, -0.011);
      return trackDisp(geo);
    };

    const lowerBladeGeo = createBladeGeometry(false);
    const upperBladeGeo = createBladeGeometry(true);

    const createShankGeometry = (dirY: number) => {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.04, 0, 0),
        new THREE.Vector3(-0.34, 0.12 * dirY, 0),
        new THREE.Vector3(-0.66, 0.2 * dirY, 0),
      ]);
      return trackDisp(new THREE.TubeGeometry(curve, 16, 0.036, 10, false));
    };

    const upperShankGeo = createShankGeometry(1);
    const lowerShankGeo = createShankGeometry(-1);
    const fingerRingGeo = trackDisp(new THREE.TorusGeometry(0.185, 0.038, 14, 32));
    const pinkyTangCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.98, 0.28, 0),
      new THREE.Vector3(-1.14, 0.37, 0),
      new THREE.Vector3(-1.26, 0.32, 0),
    ]);
    const pinkyTangGeo = trackDisp(new THREE.TubeGeometry(pinkyTangCurve, 12, 0.022, 8, false));
    const pivotScrewGeo = trackDisp(new THREE.CylinderGeometry(0.068, 0.068, 0.085, 20));
    const pivotGemGeo = trackDisp(new THREE.SphereGeometry(0.036, 14, 14));

    const buildBarberScissors = (scale: number) => {
      const root = new THREE.Group();
      root.scale.setScalar(scale);

      const halfA = new THREE.Group();
      const bladeA = new THREE.Mesh(lowerBladeGeo, chromeSteelMat);
      bladeA.position.z = 0.014;
      halfA.add(bladeA);

      const shankA = new THREE.Mesh(upperShankGeo, brassMat);
      shankA.position.z = 0.014;
      halfA.add(shankA);

      const ringA = new THREE.Mesh(fingerRingGeo, brassMat);
      ringA.position.set(-0.84, 0.24, 0.014);
      ringA.scale.set(1.12, 0.92, 1);
      halfA.add(ringA);

      const tangA = new THREE.Mesh(pinkyTangGeo, brassMat);
      tangA.position.z = 0.014;
      halfA.add(tangA);

      const halfB = new THREE.Group();
      const bladeB = new THREE.Mesh(upperBladeGeo, chromeSteelMat);
      bladeB.position.z = -0.014;
      halfB.add(bladeB);

      const shankB = new THREE.Mesh(lowerShankGeo, brassMat);
      shankB.position.z = -0.014;
      halfB.add(shankB);

      const ringB = new THREE.Mesh(fingerRingGeo, brassMat);
      ringB.position.set(-0.84, -0.24, -0.014);
      ringB.scale.set(1.12, 0.92, 1);
      halfB.add(ringB);

      const screw = new THREE.Mesh(pivotScrewGeo, brassMat);
      screw.rotation.x = Math.PI / 2;
      root.add(screw);

      const gem = new THREE.Mesh(pivotGemGeo, warmLedMat);
      gem.position.z = 0.044;
      root.add(gem);

      root.add(halfA, halfB);
      return { root, halfA, halfB };
    };

    // Lược Barber cổ điển bằng đồng phay xước
    const combSpineGeo = trackDisp(new THREE.BoxGeometry(1.42, 0.11, 0.036));
    const combToothGeo = trackDisp(new THREE.BoxGeometry(0.022, 0.26, 0.024));
    const buildBarberComb = (scale: number) => {
      const comb = new THREE.Group();
      comb.scale.setScalar(scale);
      const spine = new THREE.Mesh(combSpineGeo, brassMat);
      spine.position.y = 0.13;
      comb.add(spine);
      for (let i = 0; i < 18; i++) {
        const tooth = new THREE.Mesh(combToothGeo, brassMat);
        tooth.position.set(-0.64 + i * 0.075, -0.03, 0);
        comb.add(tooth);
      }
      return comb;
    };

    const stageRig = new THREE.Group();
    scene.add(stageRig);

    // =========================================================================
    // 1) HERO & FINALE: TRỤ BARBER POLE ĐẾ ĐÁ + 2 KÉO CẮT & LƯỢC BAY XUNG QUANH
    // =========================================================================
    const poleGroup = new THREE.Group();
    stageRig.add(poleGroup);

    const poleTexture = trackDisp(createBarberPoleTexture());
    const innerPoleGeo = trackDisp(new THREE.CylinderGeometry(0.45, 0.45, 2.52, 48, 1, true));
    const innerPoleMat = trackDisp(
      new THREE.MeshStandardMaterial({
        map: poleTexture,
        metalness: 0.12,
        roughness: 0.22,
        envMapIntensity: 0.95,
      })
    );
    const innerPoleMesh = new THREE.Mesh(innerPoleGeo, innerPoleMat);
    poleGroup.add(innerPoleMesh);

    const glassGeo = trackDisp(new THREE.CylinderGeometry(0.56, 0.56, 2.56, 48, 1, true));
    const glassMat = trackDisp(
      new THREE.MeshPhysicalMaterial({
        color: 0xfff4e4,
        metalness: 0.05,
        roughness: 0.06,
        transparent: true,
        opacity: 0.24,
        clearcoat: 1.0,
        clearcoatRoughness: 0.05,
        reflectivity: 1.0,
        depthWrite: false,
      })
    );
    poleGroup.add(new THREE.Mesh(glassGeo, glassMat));

    const capProfile = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.65, 0.0),
      new THREE.Vector2(0.67, 0.08),
      new THREE.Vector2(0.58, 0.15),
      new THREE.Vector2(0.62, 0.21),
      new THREE.Vector2(0.46, 0.32),
      new THREE.Vector2(0.3, 0.45),
      new THREE.Vector2(0.14, 0.52),
      new THREE.Vector2(0.0, 0.56),
    ];
    const capGeo = trackDisp(new THREE.LatheGeometry(capProfile, 40));

    const topCap = new THREE.Mesh(capGeo, brassMat);
    topCap.position.y = 1.26;
    poleGroup.add(topCap);

    const bottomCap = new THREE.Mesh(capGeo, brassMat);
    bottomCap.rotation.x = Math.PI;
    bottomCap.position.y = -1.26;
    poleGroup.add(bottomCap);

    const crownGeo = trackDisp(new THREE.SphereGeometry(0.22, 32, 24));
    const crownMesh = new THREE.Mesh(crownGeo, edisonBulbMat);
    crownMesh.position.y = 1.94;
    poleGroup.add(crownMesh);

    // Chân bệ đá cẩm thạch & đồng đỡ trụ Barber Pole
    const pedestalGeo = trackDisp(new THREE.CylinderGeometry(0.76, 0.92, 0.28, 36));
    const pedestal = new THREE.Mesh(pedestalGeo, darkMarbleMat);
    pedestal.position.y = -1.92;
    poleGroup.add(pedestal);

    const pedestalRimGeo = trackDisp(new THREE.TorusGeometry(0.82, 0.026, 14, 48));
    const pedestalRim = new THREE.Mesh(pedestalRimGeo, brassMat);
    pedestalRim.rotation.x = Math.PI / 2;
    pedestalRim.position.y = -1.8;
    poleGroup.add(pedestalRim);

    const collarGeo = trackDisp(new THREE.TorusGeometry(0.57, 0.025, 14, 48));
    const topCollar = new THREE.Mesh(collarGeo, warmLedMat);
    topCollar.rotation.x = Math.PI / 2;
    topCollar.position.y = 1.26;
    poleGroup.add(topCollar);

    const botCollar = new THREE.Mesh(collarGeo, warmLedMat);
    botCollar.rotation.x = Math.PI / 2;
    botCollar.position.y = -1.26;
    poleGroup.add(botCollar);

    // 2 trục bay vô hình (không vẽ vòng tròn vũ trụ dày cộm) cho 2 cây kéo & 1 chiếc lược bay lướt quanh trụ
    const orbitArc1 = new THREE.Group();
    orbitArc1.rotation.set(0.32, 0.18, 0.24);
    poleGroup.add(orbitArc1);

    // Chỉ giữ 1 sợi chỉ ánh kim cực mảnh gợi chuyển động cắt
    const cutTrailGeo = trackDisp(new THREE.TorusGeometry(1.56, 0.007, 8, 96));
    const cutTrailMat = trackDisp(
      new THREE.MeshBasicMaterial({ color: 0xdab479, transparent: true, opacity: 0.32 })
    );
    orbitArc1.add(new THREE.Mesh(cutTrailGeo, cutTrailMat));

    const heroScissors1 = buildBarberScissors(0.8);
    heroScissors1.root.position.set(1.56, 0, 0);
    heroScissors1.root.rotation.set(0.26, 0.45, Math.PI / 2);
    orbitArc1.add(heroScissors1.root);

    // Lược Barber bay đối diện với cây kéo #1 tạo cặp đôi kéo – lược đặc trưng
    const orbitComb = buildBarberComb(0.62);
    orbitComb.position.set(-1.56, 0, 0);
    orbitComb.rotation.set(0.25, -0.4, -Math.PI / 2);
    orbitArc1.add(orbitComb);

    const orbitArc2 = new THREE.Group();
    orbitArc2.rotation.set(-0.34, -0.3, -0.22);
    poleGroup.add(orbitArc2);

    const heroScissors2 = buildBarberScissors(0.68);
    heroScissors2.root.position.set(-1.82, 0, 0);
    heroScissors2.root.rotation.set(-0.22, -0.42, Math.PI / 2);
    orbitArc2.add(heroScissors2.root);

    // =========================================================================
    // 2) SECTION CÂU CHUYỆN THƯƠNG HIỆU: GHẾ BARBER DA BÒ & ĐỒNG THỦY LỰC 3D
    // =========================================================================
    const chairGroup = new THREE.Group();
    stageRig.add(chairGroup);

    // Đế tròn thủy lực mạ chrome + viền đồng
    const chairBaseGeo = trackDisp(new THREE.CylinderGeometry(0.92, 1.04, 0.14, 40));
    const chairBase = new THREE.Mesh(chairBaseGeo, chromeSteelMat);
    chairBase.position.y = -1.68;
    chairGroup.add(chairBase);

    const chairBaseTrim = new THREE.Mesh(
      trackDisp(new THREE.TorusGeometry(0.98, 0.03, 12, 48)),
      brassMat
    );
    chairBaseTrim.rotation.x = Math.PI / 2;
    chairBaseTrim.position.y = -1.61;
    chairGroup.add(chairBaseTrim);

    // Trụ bơm thủy lực + bàn đạp nâng hạ
    const hydraulicCol = new THREE.Mesh(
      trackDisp(new THREE.CylinderGeometry(0.17, 0.22, 0.92, 24)),
      chromeSteelMat
    );
    hydraulicCol.position.y = -1.18;
    chairGroup.add(hydraulicCol);

    const pumpBar = new THREE.Mesh(
      trackDisp(new THREE.CylinderGeometry(0.03, 0.03, 0.82, 12)),
      brassMat
    );
    pumpBar.rotation.z = Math.PI / 2;
    pumpBar.position.set(0.45, -1.42, -0.35);
    chairGroup.add(pumpBar);

    // Đệm ghế ngồi bọc da bò cognac dày êm + khung đồng bo quanh
    const seatFrame = new THREE.Mesh(
      trackDisp(new THREE.BoxGeometry(1.38, 0.14, 1.24)),
      brassMat
    );
    seatFrame.position.set(0, -0.68, 0.05);
    chairGroup.add(seatFrame);

    const seatCushion = new THREE.Mesh(
      trackDisp(new THREE.BoxGeometry(1.3, 0.28, 1.18)),
      cognacLeatherMat
    );
    seatCushion.position.set(0, -0.5, 0.05);
    chairGroup.add(seatCushion);

    // Tựa lưng ngả góc chuẩn công thái học + các múi da ngang vintage
    const backrestGroup = new THREE.Group();
    backrestGroup.position.set(0, 0.28, -0.56);
    backrestGroup.rotation.x = -0.22;
    chairGroup.add(backrestGroup);

    const backShell = new THREE.Mesh(
      trackDisp(new THREE.BoxGeometry(1.32, 1.38, 0.14)),
      brassMat
    );
    backShell.position.z = -0.08;
    backrestGroup.add(backShell);

    const backPad = new THREE.Mesh(
      trackDisp(new THREE.BoxGeometry(1.22, 1.28, 0.22)),
      cognacLeatherMat
    );
    backrestGroup.add(backPad);

    // 4 múi đệm da ngang tạo độ khối chân thực
    const bolsterGeo = trackDisp(new THREE.CylinderGeometry(0.095, 0.095, 1.16, 16));
    [-0.4, -0.14, 0.12, 0.38].forEach((by) => {
      const bolster = new THREE.Mesh(bolsterGeo, cognacLeatherMat);
      bolster.rotation.z = Math.PI / 2;
      bolster.position.set(0, by, 0.09);
      backrestGroup.add(bolster);
    });

    // Tựa đầu điều chỉnh gắn trên 2 thanh chrome
    const headRodGeo = trackDisp(new THREE.CylinderGeometry(0.028, 0.028, 0.42, 12));
    [-0.22, 0.22].forEach((rx) => {
      const rod = new THREE.Mesh(headRodGeo, chromeSteelMat);
      rod.position.set(rx, 0.82, 0);
      backrestGroup.add(rod);
    });

    const headrest = new THREE.Mesh(
      trackDisp(new THREE.CapsuleGeometry(0.17, 0.42, 12, 20)),
      cognacLeatherMat
    );
    headrest.rotation.z = Math.PI / 2;
    headrest.position.set(0, 1.06, 0.03);
    backrestGroup.add(headrest);

    // 2 tay vịn khung đồng + ốp đệm da
    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.64, 0.54),
      new THREE.Vector3(0, -0.02, 0.56),
      new THREE.Vector3(0, 0.02, -0.48),
    ]);
    const armFrameGeo = trackDisp(new THREE.TubeGeometry(armCurve, 20, 0.042, 10, false));
    const armPadGeo = trackDisp(new THREE.BoxGeometry(0.15, 0.09, 0.92));

    [-0.72, 0.72].forEach((ax) => {
      const armFrame = new THREE.Mesh(armFrameGeo, brassMat);
      armFrame.position.x = ax;
      chairGroup.add(armFrame);

      const armPad = new THREE.Mesh(armPadGeo, cognacLeatherMat);
      armPad.position.set(ax, 0.06, 0.04);
      chairGroup.add(armPad);
    });

    // Bệ đỡ bắp chân nghiêng thuận chiều khớp hoàn toàn với cẳng chân (không bị xuyên cắt)
    const calfPad = new THREE.Mesh(
      trackDisp(new THREE.BoxGeometry(0.96, 0.52, 0.12)),
      cognacLeatherMat
    );
    calfPad.position.set(0, -0.92, 0.6);
    calfPad.rotation.x = -0.24;
    chairGroup.add(calfPad);

    const footrestBar = new THREE.Mesh(
      trackDisp(new THREE.BoxGeometry(1.16, 0.07, 0.42)),
      chromeSteelMat
    );
    footrestBar.position.set(0, -1.26, 0.96);
    chairGroup.add(footrestBar);

    // =========================================================================
    // NHÂN VẬT QUÝ ÔNG 3D NGỒI TRÊN GHẾ BARBER CẦM GƯƠNG ĐỒNG SOI TÓC
    // =========================================================================
    const clientGroup = new THREE.Group();
    clientGroup.position.set(0, 0, 0.14);
    chairGroup.add(clientGroup);

    const skinMat = trackDisp(
      new THREE.MeshStandardMaterial({
        color: 0xe3b18e,
        roughness: 0.54,
        metalness: 0.03,
      })
    );
    const hairMat = trackDisp(
      new THREE.MeshStandardMaterial({
        color: 0x1b130d,
        roughness: 0.42,
        metalness: 0.1,
      })
    );
    const capeMat = trackDisp(
      new THREE.MeshStandardMaterial({
        color: 0x181413,
        roughness: 0.62,
        metalness: 0.08,
        side: THREE.DoubleSide,
      })
    );
    const trouserMat = trackDisp(
      new THREE.MeshStandardMaterial({
        color: 0x24201d,
        roughness: 0.78,
        metalness: 0.04,
      })
    );
    const collarWhiteMat = trackDisp(
      new THREE.MeshStandardMaterial({
        color: 0xf4eee4,
        roughness: 0.68,
        metalness: 0.02,
      })
    );
    const shoeLeatherMat = trackDisp(
      new THREE.MeshStandardMaterial({
        color: 0x2b170d,
        roughness: 0.24,
        metalness: 0.18,
      })
    );
    const eyeDarkMat = trackDisp(
      new THREE.MeshStandardMaterial({
        color: 0x120d0a,
        roughness: 0.14,
        metalness: 0.2,
      })
    );
    const smileMat = trackDisp(
      new THREE.MeshStandardMaterial({
        color: 0x8b4f39,
        roughness: 0.55,
      })
    );
    const handMirrorGlassMat = trackDisp(
      new THREE.MeshStandardMaterial({
        color: 0xf7fbff,
        metalness: 0.98,
        roughness: 0.04,
        envMapIntensity: 2.0,
      })
    );

    // Đùi, khớp gối, cẳng chân đặt gọn phía trước đệm chân & giày tây đặt trên thanh chrome
    const thighGeo = trackDisp(new THREE.CapsuleGeometry(0.108, 0.42, 8, 16));
    const kneeGeo = trackDisp(new THREE.SphereGeometry(0.105, 14, 14));
    const shinGeo = trackDisp(new THREE.CapsuleGeometry(0.086, 0.6, 8, 16));
    const shoeGeo = trackDisp(new THREE.CapsuleGeometry(0.078, 0.17, 8, 16));

    [-0.21, 0.21].forEach((lx) => {
      const thigh = new THREE.Mesh(thighGeo, trouserMat);
      thigh.rotation.x = Math.PI / 2;
      thigh.position.set(lx, -0.25, 0.24);
      clientGroup.add(thigh);

      const knee = new THREE.Mesh(kneeGeo, trouserMat);
      knee.position.set(lx, -0.27, 0.55);
      clientGroup.add(knee);

      const shin = new THREE.Mesh(shinGeo, trouserMat);
      shin.rotation.x = -0.24;
      shin.position.set(lx, -0.7, 0.67);
      clientGroup.add(shin);

      const shoe = new THREE.Mesh(shoeGeo, shoeLeatherMat);
      shoe.rotation.x = Math.PI / 2;
      shoe.position.set(lx, -1.14, 0.85);
      clientGroup.add(shoe);
    });

    // Áo choàng cắt tóc Barber bo tròn vai (xếp điểm từ DƯỚI LÊN TRÊN để pháp tuyến hướng ra ngoài, 0 xuyên lưng ghế!)
    const capeProfile = [
      new THREE.Vector2(0.48, -0.47),
      new THREE.Vector2(0.52, -0.44),
      new THREE.Vector2(0.49, -0.22),
      new THREE.Vector2(0.44, 0.02),
      new THREE.Vector2(0.41, 0.22),
      new THREE.Vector2(0.36, 0.33),
      new THREE.Vector2(0.24, 0.39),
      new THREE.Vector2(0.13, 0.41),
    ];
    const capeGeo = trackDisp(new THREE.LatheGeometry(capeProfile, 36));
    const capeMesh = new THREE.Mesh(capeGeo, capeMat);
    capeMesh.scale.set(1.06, 1.0, 0.86);
    capeMesh.position.set(0, 0.13, 0.02);
    capeMesh.rotation.x = -0.06;
    clientGroup.add(capeMesh);

    // Viền vàng đồng ở gấu áo choàng, khuy cài đồng & cổ áo giấy trắng chuyên nghiệp
    const capeHemTrim = new THREE.Mesh(
      trackDisp(new THREE.TorusGeometry(0.515, 0.014, 10, 36)),
      brassMat
    );
    capeHemTrim.rotation.x = Math.PI / 2 - 0.1;
    capeHemTrim.scale.set(1.06, 0.86, 1);
    capeHemTrim.position.set(0, -0.31, 0.07);
    clientGroup.add(capeHemTrim);

    const neckStrip = new THREE.Mesh(
      trackDisp(new THREE.TorusGeometry(0.155, 0.034, 12, 28)),
      collarWhiteMat
    );
    neckStrip.rotation.x = Math.PI / 2 - 0.08;
    neckStrip.position.set(0, 0.535, -0.02);
    clientGroup.add(neckStrip);

    const collarClasp = new THREE.Mesh(
      trackDisp(new THREE.SphereGeometry(0.026, 12, 12)),
      brassMat
    );
    collarClasp.position.set(0, 0.505, 0.145);
    clientGroup.add(collarClasp);

    // Đầu & kiểu tóc Vintage Fade Pompadour mượt mà (không lem trán, không u cục)
    const clientHeadPivot = new THREE.Group();
    clientHeadPivot.position.set(0, 0.55, -0.02);
    clientGroup.add(clientHeadPivot);

    const neckMesh = new THREE.Mesh(
      trackDisp(new THREE.CylinderGeometry(0.092, 0.108, 0.2, 18)),
      skinMat
    );
    neckMesh.position.y = 0.06;
    clientHeadPivot.add(neckMesh);

    const headMesh = new THREE.Mesh(
      trackDisp(new THREE.SphereGeometry(0.24, 32, 28)),
      skinMat
    );
    headMesh.scale.set(0.9, 1.06, 0.96);
    headMesh.position.set(0, 0.28, 0.02);
    clientHeadPivot.add(headMesh);

    // Tai trái/phải & sống mũi
    const earGeo = trackDisp(new THREE.SphereGeometry(0.048, 12, 12));
    [-0.21, 0.21].forEach((ex) => {
      const ear = new THREE.Mesh(earGeo, skinMat);
      ear.scale.set(0.48, 1.12, 0.78);
      ear.position.set(ex, 0.27, 0.0);
      clientHeadPivot.add(ear);
    });

    const nose = new THREE.Mesh(
      trackDisp(new THREE.CapsuleGeometry(0.021, 0.046, 6, 10)),
      skinMat
    );
    nose.position.set(0, 0.26, 0.246);
    nose.rotation.x = 0.2;
    clientHeadPivot.add(nose);

    // Mắt sáng có điểm bắt sáng, lông mày gọn & nụ cười tự tin
    const eyeGeo = trackDisp(new THREE.SphereGeometry(0.021, 12, 12));
    const glintGeo = trackDisp(new THREE.SphereGeometry(0.0065, 8, 8));
    const browGeo = trackDisp(new THREE.BoxGeometry(0.068, 0.015, 0.018));
    [-0.076, 0.076].forEach((ex) => {
      const eye = new THREE.Mesh(eyeGeo, eyeDarkMat);
      eye.position.set(ex, 0.302, 0.226);
      clientHeadPivot.add(eye);

      const glint = new THREE.Mesh(glintGeo, collarWhiteMat);
      glint.position.set(ex + 0.006, 0.309, 0.244);
      clientHeadPivot.add(glint);

      const brow = new THREE.Mesh(browGeo, hairMat);
      brow.position.set(ex, 0.348, 0.228);
      brow.rotation.z = ex < 0 ? 0.06 : -0.06;
      clientHeadPivot.add(brow);
    });

    const smileArc = new THREE.Mesh(
      trackDisp(new THREE.TorusGeometry(0.044, 0.0075, 8, 18, Math.PI * 0.78)),
      smileMat
    );
    smileArc.position.set(0, 0.214, 0.233);
    smileArc.rotation.z = Math.PI * 1.11;
    clientHeadPivot.add(smileArc);

    // Phần tóc sau & gáy ôm sát tự nhiên không hở trán
    const hairBackCap = new THREE.Mesh(
      trackDisp(new THREE.SphereGeometry(0.248, 28, 24, 0, Math.PI * 2, 0, Math.PI * 0.56)),
      hairMat
    );
    hairBackCap.scale.set(0.92, 1.04, 0.98);
    hairBackCap.position.set(0, 0.295, -0.004);
    hairBackCap.rotation.x = -0.3;
    clientHeadPivot.add(hairBackCap);

    // Mái tóc Pompadour vuốt mượt liền khối sát chân tóc (không bị hở trán)
    const pompCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.015, 0.435, 0.175),
      new THREE.Vector3(0.015, 0.515, 0.07),
      new THREE.Vector3(0.01, 0.51, -0.06),
      new THREE.Vector3(0.0, 0.45, -0.17),
    ]);
    const pompMesh = new THREE.Mesh(
      trackDisp(new THREE.TubeGeometry(pompCurve, 24, 0.088, 16, false)),
      hairMat
    );
    pompMesh.scale.set(1.38, 1.0, 1.0);
    clientHeadPivot.add(pompMesh);

    const pompFrontTip = new THREE.Mesh(
      trackDisp(new THREE.SphereGeometry(0.092, 16, 16)),
      hairMat
    );
    pompFrontTip.scale.set(1.38, 0.88, 0.92);
    pompFrontTip.position.set(-0.015, 0.435, 0.165);
    clientHeadPivot.add(pompFrontTip);

    // Khớp vai tròn nối tay mượt mà từ áo choàng
    const shoulderCapGeo = trackDisp(new THREE.SphereGeometry(0.095, 14, 14));
    const cuffGeo = trackDisp(new THREE.TorusGeometry(0.068, 0.013, 10, 20));
    const handGeo = trackDisp(new THREE.SphereGeometry(0.068, 14, 14));

    // Cánh tay phải giơ Gương Đồng Barber soi tóc thanh lịch
    const clientRightArmPivot = new THREE.Group();
    clientRightArmPivot.position.set(0.35, 0.41, 0.0);
    clientGroup.add(clientRightArmPivot);

    clientRightArmPivot.add(new THREE.Mesh(shoulderCapGeo, capeMat));

    const rightArmCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.24, -0.18, 0.2),
      new THREE.Vector3(0.08, 0.14, 0.53),
    ]);
    const rightArmMesh = new THREE.Mesh(
      trackDisp(new THREE.TubeGeometry(rightArmCurve, 22, 0.072, 12, false)),
      capeMat
    );
    clientRightArmPivot.add(rightArmMesh);

    const rightCuff = new THREE.Mesh(cuffGeo, brassMat);
    rightCuff.position.set(0.1, 0.09, 0.48);
    rightCuff.rotation.set(0.75, 0.28, 0);
    clientRightArmPivot.add(rightCuff);

    const rightHand = new THREE.Mesh(handGeo, skinMat);
    rightHand.position.set(0.08, 0.16, 0.55);
    clientRightArmPivot.add(rightHand);

    // Chiếc gương cầm tay cổ điển bằng đồng sáng bóng hướng chuẩn về gương mặt
    const handMirrorGroup = new THREE.Group();
    handMirrorGroup.position.set(0.08, 0.18, 0.56);
    handMirrorGroup.rotation.set(0.12, 0.52, -0.08);
    clientRightArmPivot.add(handMirrorGroup);

    const mirrorHandle = new THREE.Mesh(
      trackDisp(new THREE.CylinderGeometry(0.022, 0.032, 0.25, 14)),
      brassMat
    );
    mirrorHandle.position.y = -0.04;
    handMirrorGroup.add(mirrorHandle);

    const mirrorFinial = new THREE.Mesh(
      trackDisp(new THREE.SphereGeometry(0.036, 12, 12)),
      brassMat
    );
    mirrorFinial.position.y = -0.175;
    handMirrorGroup.add(mirrorFinial);

    const mirrorHead = new THREE.Group();
    mirrorHead.position.y = 0.26;
    handMirrorGroup.add(mirrorHead);

    const hmRim = new THREE.Mesh(
      trackDisp(new THREE.TorusGeometry(0.2, 0.026, 14, 36)),
      brassMat
    );
    hmRim.scale.set(0.84, 1.08, 1);
    mirrorHead.add(hmRim);

    const hmBack = new THREE.Mesh(
      trackDisp(new THREE.CylinderGeometry(0.194, 0.194, 0.022, 32)),
      brassMat
    );
    hmBack.rotation.x = Math.PI / 2;
    hmBack.scale.set(0.84, 1, 1.08);
    hmBack.position.z = 0.008;
    mirrorHead.add(hmBack);

    const hmMedallion = new THREE.Mesh(
      trackDisp(new THREE.TorusGeometry(0.115, 0.012, 10, 28)),
      darkBrassMat
    );
    hmMedallion.scale.set(0.84, 1.08, 1);
    hmMedallion.position.z = 0.021;
    mirrorHead.add(hmMedallion);

    const hmGlass = new THREE.Mesh(
      trackDisp(new THREE.CircleGeometry(0.182, 32)),
      handMirrorGlassMat
    );
    hmGlass.scale.set(0.84, 1.08, 1);
    hmGlass.rotation.y = Math.PI;
    hmGlass.position.z = -0.008;
    mirrorHead.add(hmGlass);

    // Cánh tay trái tựa thư giãn tự nhiên lên tay vịn da bên trái của ghế
    const clientLeftArmPivot = new THREE.Group();
    clientLeftArmPivot.position.set(-0.35, 0.41, 0.0);
    clientGroup.add(clientLeftArmPivot);

    clientLeftArmPivot.add(new THREE.Mesh(shoulderCapGeo, capeMat));

    const leftArmCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(-0.33, -0.22, 0.02),
      new THREE.Vector3(-0.36, -0.23, 0.44),
    ]);
    const leftArmMesh = new THREE.Mesh(
      trackDisp(new THREE.TubeGeometry(leftArmCurve, 22, 0.072, 12, false)),
      capeMat
    );
    clientLeftArmPivot.add(leftArmMesh);

    const leftCuff = new THREE.Mesh(cuffGeo, brassMat);
    leftCuff.position.set(-0.36, -0.23, 0.42);
    clientLeftArmPivot.add(leftCuff);

    const leftHand = new THREE.Mesh(handGeo, skinMat);
    leftHand.position.set(-0.36, -0.23, 0.49);
    clientLeftArmPivot.add(leftHand);

    // =========================================================================
    // HỆ THỐNG TẠO NHÂN VẬT 3D RIÊNG BIỆT CHO TỪNG KHUNG CẢNH (MỖI MỤC 1 NGƯỜI KHÁC)
    // =========================================================================
    const sharedLegGeo = trackDisp(new THREE.CapsuleGeometry(0.084, 0.66, 8, 16));
    const sharedBootGeo = trackDisp(new THREE.CapsuleGeometry(0.072, 0.16, 8, 14));
    const sharedTorsoProfile = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.22, 0.02),
      new THREE.Vector2(0.21, 0.24),
      new THREE.Vector2(0.28, 0.52),
      new THREE.Vector2(0.29, 0.63),
      new THREE.Vector2(0.16, 0.69),
      new THREE.Vector2(0.11, 0.71),
    ];
    const sharedTorsoGeo = trackDisp(new THREE.LatheGeometry(sharedTorsoProfile, 28));
    const sharedNeckGeo = trackDisp(new THREE.CylinderGeometry(0.082, 0.098, 0.16, 16));
    const sharedSkullGeo = trackDisp(new THREE.SphereGeometry(0.215, 28, 24));
    const sharedNoseGeo = trackDisp(new THREE.CapsuleGeometry(0.019, 0.04, 6, 10));
    const sharedSmileGeo = trackDisp(new THREE.TorusGeometry(0.038, 0.0065, 8, 16, Math.PI * 0.78));
    const sharedMustacheGeo = trackDisp(new THREE.CapsuleGeometry(0.014, 0.048, 6, 10));
    const sharedHairBackGeo = trackDisp(
      new THREE.SphereGeometry(0.224, 26, 22, 0, Math.PI * 2, 0, Math.PI * 0.56)
    );
    const sharedPompCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.012, 0.395, 0.155),
      new THREE.Vector3(0.015, 0.468, 0.06),
      new THREE.Vector3(0.008, 0.462, -0.055),
      new THREE.Vector3(0.0, 0.405, -0.155),
    ]);
    const sharedPompGeo = trackDisp(new THREE.TubeGeometry(sharedPompCurve, 20, 0.08, 14, false));
    const sharedPompTipGeo = trackDisp(new THREE.SphereGeometry(0.084, 14, 14));
    const sharedLayerTuftGeo = trackDisp(new THREE.CapsuleGeometry(0.068, 0.12, 8, 12));
    const sharedShoulderGeo = trackDisp(new THREE.SphereGeometry(0.082, 12, 12));
    const sharedSleeveGeo = trackDisp(new THREE.CapsuleGeometry(0.068, 0.22, 8, 14));
    const sharedForearmGeo = trackDisp(new THREE.CapsuleGeometry(0.056, 0.26, 8, 14));
    const sharedHandGeo = trackDisp(new THREE.SphereGeometry(0.062, 12, 12));

    interface PersonRig {
      root: THREE.Group;
      body: THREE.Group;
      head: THREE.Group;
      leftLeg: THREE.Group;
      rightLeg: THREE.Group;
      leftArm: THREE.Group;
      rightArm: THREE.Group;
    }

    const buildStylizedPerson = (cfg: {
      shirtColor: number;
      sleeveColor?: number;
      longSleeve?: boolean;
      pantsColor: number;
      shoeColor: number;
      hairColor: number;
      skinColor?: number;
      hairStyle: "pompadour" | "layer" | "sidepart";
      outfit: "apron" | "streetwear" | "blazer" | "vest" | "casual";
      mustache?: boolean;
    }): PersonRig => {
      const root = new THREE.Group();
      const pShirtMat = trackDisp(
        new THREE.MeshStandardMaterial({ color: cfg.shirtColor, roughness: 0.62, metalness: 0.05 })
      );
      const pSleeveMat = cfg.sleeveColor
        ? trackDisp(
            new THREE.MeshStandardMaterial({
              color: cfg.sleeveColor,
              roughness: 0.6,
              metalness: 0.05,
            })
          )
        : pShirtMat;
      const pPantsMat = trackDisp(
        new THREE.MeshStandardMaterial({ color: cfg.pantsColor, roughness: 0.76, metalness: 0.04 })
      );
      const pShoeMat = trackDisp(
        new THREE.MeshStandardMaterial({ color: cfg.shoeColor, roughness: 0.28, metalness: 0.12 })
      );
      const pHairMat = trackDisp(
        new THREE.MeshStandardMaterial({ color: cfg.hairColor, roughness: 0.42, metalness: 0.1 })
      );
      const pSkinMat = cfg.skinColor
        ? trackDisp(
            new THREE.MeshStandardMaterial({ color: cfg.skinColor, roughness: 0.54, metalness: 0.03 })
          )
        : skinMat;

      // Hai chân có khớp hông riêng để đi bộ / nhảy vòng cung
      const leftLeg = new THREE.Group();
      leftLeg.position.set(-0.135, 0.9, 0);
      const lMesh = new THREE.Mesh(sharedLegGeo, pPantsMat);
      lMesh.position.y = -0.4;
      leftLeg.add(lMesh);
      const lBoot = new THREE.Mesh(sharedBootGeo, pShoeMat);
      lBoot.rotation.x = Math.PI / 2;
      lBoot.position.set(0, -0.82, 0.05);
      leftLeg.add(lBoot);
      root.add(leftLeg);

      const rightLeg = new THREE.Group();
      rightLeg.position.set(0.135, 0.9, 0);
      const rMesh = new THREE.Mesh(sharedLegGeo, pPantsMat);
      rMesh.position.y = -0.4;
      rightLeg.add(rMesh);
      const rBoot = new THREE.Mesh(sharedBootGeo, pShoeMat);
      rBoot.rotation.x = Math.PI / 2;
      rBoot.position.set(0, -0.82, 0.05);
      rightLeg.add(rBoot);
      root.add(rightLeg);

      // Thân trên & trang phục đặc trưng riêng của từng nhân vật
      const body = new THREE.Group();
      body.position.y = 0.9;
      root.add(body);

      const torsoMesh = new THREE.Mesh(sharedTorsoGeo, pShirtMat);
      torsoMesh.scale.set(1.04, 1.0, 0.8);
      body.add(torsoMesh);

      if (cfg.outfit === "apron") {
        // Thợ Barber: tạp dề da bò nâu + dây đồng + túi dụng cụ + nơ cổ
        const apronMat = trackDisp(
          new THREE.MeshStandardMaterial({ color: 0x5c2916, roughness: 0.44, metalness: 0.12 })
        );
        const apron = new THREE.Mesh(
          trackDisp(
            new THREE.CylinderGeometry(0.24, 0.26, 0.74, 24, 1, true, -Math.PI * 0.42, Math.PI * 0.84)
          ),
          apronMat
        );
        apron.scale.set(1.08, 1.0, 0.88);
        apron.position.set(0, 0.2, 0.02);
        body.add(apron);

        const belt = new THREE.Mesh(trackDisp(new THREE.TorusGeometry(0.24, 0.018, 10, 28)), brassMat);
        belt.rotation.x = Math.PI / 2;
        belt.scale.set(1.06, 0.86, 1);
        belt.position.y = 0.15;
        body.add(belt);

        const pocket = new THREE.Mesh(trackDisp(new THREE.BoxGeometry(0.24, 0.16, 0.03)), darkWalnutMat);
        pocket.position.set(0, 0.02, 0.235);
        body.add(pocket);

        const strapGeo = trackDisp(new THREE.TorusGeometry(0.18, 0.013, 8, 22, Math.PI));
        [-0.14, 0.14].forEach((sx) => {
          const strap = new THREE.Mesh(strapGeo, brassMat);
          strap.rotation.y = Math.PI / 2;
          strap.position.set(sx, 0.56, 0);
          body.add(strap);
        });

        const bowGeo = trackDisp(new THREE.ConeGeometry(0.036, 0.075, 10));
        [-1, 1].forEach((dir) => {
          const bow = new THREE.Mesh(bowGeo, eyeDarkMat);
          bow.rotation.z = (Math.PI / 2) * dir;
          bow.position.set(0.042 * dir, 0.68, 0.145);
          body.add(bow);
        });
      } else if (cfg.outfit === "streetwear") {
        // Khách hàng AI: cổ áo hoodie kem + khóa kéo dọc trẻ trung
        const hoodCollar = new THREE.Mesh(
          trackDisp(new THREE.TorusGeometry(0.175, 0.045, 10, 24)),
          collarWhiteMat
        );
        hoodCollar.rotation.x = Math.PI / 2 - 0.15;
        hoodCollar.position.set(0, 0.67, -0.02);
        body.add(hoodCollar);

        const zipper = new THREE.Mesh(trackDisp(new THREE.BoxGeometry(0.024, 0.58, 0.03)), brassMat);
        zipper.position.set(0, 0.34, 0.22);
        body.add(zipper);
      } else if (cfg.outfit === "blazer") {
        // Lễ tân Bảng giá: cổ sơ mi trắng chữ V + cà vạt vàng đồng + hàng cúc vest
        const shirtV = new THREE.Mesh(trackDisp(new THREE.ConeGeometry(0.11, 0.32, 4)), collarWhiteMat);
        shirtV.rotation.x = Math.PI;
        shirtV.scale.set(1, 1, 0.35);
        shirtV.position.set(0, 0.54, 0.185);
        body.add(shirtV);

        const tie = new THREE.Mesh(trackDisp(new THREE.BoxGeometry(0.055, 0.36, 0.028)), brassMat);
        tie.position.set(0, 0.44, 0.22);
        body.add(tie);
      } else if (cfg.outfit === "vest") {
        // Master Director: ghi-lê nâu cổ điển với 3 cúc đồng & dây xích đồng hồ bỏ túi
        [0.44, 0.31, 0.18].forEach((by) => {
          const btn = new THREE.Mesh(trackDisp(new THREE.SphereGeometry(0.018, 10, 10)), brassMat);
          btn.position.set(0, by, 0.228);
          body.add(btn);
        });
        const chain = new THREE.Mesh(
          trackDisp(new THREE.TorusGeometry(0.09, 0.008, 8, 18, Math.PI)),
          brassMat
        );
        chain.rotation.z = Math.PI;
        chain.position.set(0.09, 0.22, 0.225);
        body.add(chain);
      } else if (cfg.outfit === "casual") {
        // Khách hàng hài lòng: cổ sơ mi lịch sự & thắt lưng nâu khóa đồng
        const casualBelt = new THREE.Mesh(
          trackDisp(new THREE.TorusGeometry(0.225, 0.02, 10, 26)),
          darkWalnutMat
        );
        casualBelt.rotation.x = Math.PI / 2;
        casualBelt.scale.set(1.04, 0.84, 1);
        casualBelt.position.y = 0.06;
        body.add(casualBelt);

        const buckle = new THREE.Mesh(trackDisp(new THREE.BoxGeometry(0.06, 0.04, 0.03)), brassMat);
        buckle.position.set(0, 0.06, 0.2);
        body.add(buckle);
      }

      // Đầu, gương mặt & kiểu tóc riêng cho từng nhân vật
      const head = new THREE.Group();
      head.position.set(0, 0.72, 0);
      body.add(head);

      const neck = new THREE.Mesh(sharedNeckGeo, pSkinMat);
      neck.position.y = 0.05;
      head.add(neck);

      const skull = new THREE.Mesh(sharedSkullGeo, pSkinMat);
      skull.scale.set(0.9, 1.06, 0.96);
      skull.position.set(0, 0.25, 0.015);
      head.add(skull);

      [-0.19, 0.19].forEach((ex) => {
        const ear = new THREE.Mesh(earGeo, pSkinMat);
        ear.scale.set(0.45, 1.0, 0.72);
        ear.position.set(ex, 0.24, 0);
        head.add(ear);
      });

      const nose = new THREE.Mesh(sharedNoseGeo, pSkinMat);
      nose.position.set(0, 0.235, 0.22);
      nose.rotation.x = 0.2;
      head.add(nose);

      [-0.068, 0.068].forEach((ex) => {
        const eye = new THREE.Mesh(eyeGeo, eyeDarkMat);
        eye.scale.setScalar(0.92);
        eye.position.set(ex, 0.272, 0.2);
        head.add(eye);

        const glint = new THREE.Mesh(glintGeo, collarWhiteMat);
        glint.position.set(ex + 0.005, 0.279, 0.216);
        head.add(glint);

        const brow = new THREE.Mesh(browGeo, pHairMat);
        brow.scale.setScalar(0.88);
        brow.position.set(ex, 0.314, 0.202);
        head.add(brow);
      });

      if (cfg.mustache) {
        [-1, 1].forEach((dir) => {
          const mHalf = new THREE.Mesh(sharedMustacheGeo, pHairMat);
          mHalf.position.set(0.036 * dir, 0.198, 0.212);
          mHalf.rotation.z = (Math.PI / 2 - 0.24) * dir;
          head.add(mHalf);
        });
      }

      const smile = new THREE.Mesh(sharedSmileGeo, smileMat);
      smile.position.set(0, 0.184, 0.205);
      smile.rotation.z = Math.PI * 1.11;
      head.add(smile);

      const hBack = new THREE.Mesh(sharedHairBackGeo, pHairMat);
      hBack.scale.set(0.92, 1.04, 0.98);
      hBack.position.set(0, 0.265, -0.004);
      hBack.rotation.x = -0.3;
      head.add(hBack);

      if (cfg.hairStyle === "layer") {
        // Kiểu Layer hiện đại trẻ trung cho khách hàng AI
        [
          { pos: [-0.07, 0.41, 0.13] as [number, number, number], rot: [0.5, 0.2, 0.45] as [number, number, number] },
          { pos: [0.02, 0.44, 0.12] as [number, number, number], rot: [0.45, -0.1, -0.2] as [number, number, number] },
          { pos: [0.1, 0.4, 0.1] as [number, number, number], rot: [0.4, -0.3, -0.5] as [number, number, number] },
          { pos: [0.0, 0.44, -0.04] as [number, number, number], rot: [1.3, 0, 0] as [number, number, number] },
        ].forEach((t) => {
          const tuft = new THREE.Mesh(sharedLayerTuftGeo, pHairMat);
          tuft.position.set(...t.pos);
          tuft.rotation.set(...t.rot);
          head.add(tuft);
        });
      } else {
        const pomp = new THREE.Mesh(sharedPompGeo, pHairMat);
        pomp.scale.set(cfg.hairStyle === "sidepart" ? 1.28 : 1.36, 1.0, 1.0);
        if (cfg.hairStyle === "sidepart") pomp.rotation.y = 0.2;
        head.add(pomp);

        const tip = new THREE.Mesh(sharedPompTipGeo, pHairMat);
        tip.scale.set(1.32, 0.86, 0.9);
        tip.position.set(cfg.hairStyle === "sidepart" ? 0.035 : -0.012, 0.395, 0.148);
        head.add(tip);
      }

      // 2 cánh tay linh hoạt
      const buildArm = (side: -1 | 1) => {
        const armPivot = new THREE.Group();
        armPivot.position.set(0.32 * side, 0.58, 0);
        armPivot.add(new THREE.Mesh(sharedShoulderGeo, pSleeveMat));

        const upper = new THREE.Mesh(sharedSleeveGeo, pSleeveMat);
        upper.position.set(0.03 * side, -0.15, 0);
        upper.rotation.z = 0.12 * side;
        armPivot.add(upper);

        const lower = new THREE.Mesh(sharedForearmGeo, cfg.longSleeve ? pSleeveMat : pSkinMat);
        lower.position.set(0.05 * side, -0.4, 0.06);
        lower.rotation.x = -0.25;
        armPivot.add(lower);

        const hand = new THREE.Mesh(sharedHandGeo, pSkinMat);
        hand.position.set(0.05 * side, -0.56, 0.11);
        armPivot.add(hand);

        body.add(armPivot);
        return armPivot;
      };

      const leftArm = buildArm(-1);
      const rightArm = buildArm(1);

      return { root, body, head, leftLeg, rightLeg, leftArm, rightArm };
    };

    // --- NHÂN VẬT SECTION 3: ANH THỢ BARBER TẠP DỀ DA NÂU (dựng 3 bảng dịch vụ) ---
    const serviceBarber = buildStylizedPerson({
      shirtColor: 0xf4ede2,
      pantsColor: 0x24201d,
      shoeColor: 0x2b170d,
      hairColor: 0x1b130d,
      hairStyle: "pompadour",
      outfit: "apron",
      mustache: true,
    });
    const barberHandComb = buildBarberComb(0.34);
    barberHandComb.position.set(0.05, -0.59, 0.22);
    barberHandComb.rotation.set(0.3, 0.2, 0.35);
    serviceBarber.rightArm.add(barberHandComb);
    stageRig.add(serviceBarber.root);

    // 3 bệ đồng mảnh phát sáng trên sàn nâng đỡ đúng 3 cột dịch vụ
    const serviceEaselsGroup = new THREE.Group();
    stageRig.add(serviceEaselsGroup);
    const easelBaseGeo = trackDisp(new THREE.BoxGeometry(1.72, 0.05, 0.26));
    const easelPillarGeo = trackDisp(new THREE.BoxGeometry(0.036, 1.45, 0.036));
    const serviceEasels: THREE.Group[] = [];
    [-2.55, 0, 2.55].forEach((ex) => {
      const easel = new THREE.Group();
      easel.position.set(ex, -2.38, 0.85);
      easel.add(new THREE.Mesh(easelBaseGeo, brassMat));
      [-0.78, 0.78].forEach((px) => {
        const p = new THREE.Mesh(easelPillarGeo, warmLedMat);
        p.position.set(px, 0.72, 0);
        easel.add(p);
      });
      serviceEaselsGroup.add(easel);
      serviceEasels.push(easel);
    });

    // =========================================================================
    // 4) SECTION AI STYLIST: KHUNG ẢNH AI RỖNG TÂM + KHÁCH HÀNG NHẢY VÀO QUÉT MẶT
    // =========================================================================
    const aiMirrorGroup = new THREE.Group();
    stageRig.add(aiMirrorGroup);

    const smartMirrorTex = trackDisp(createSmartMirrorTexture());

    // Nền khung phía sau khách hàng 3D (có lưới quang học + 4 góc lấy nét + thanh kết quả)
    const smBackdrop = new THREE.Mesh(
      trackDisp(new THREE.PlaneGeometry(2.14, 3.16)),
      trackDisp(
        new THREE.MeshStandardMaterial({
          map: smartMirrorTex,
          roughness: 0.24,
          metalness: 0.18,
        })
      )
    );
    smBackdrop.position.z = -0.42;
    aiMirrorGroup.add(smBackdrop);

    // 4 thanh khung đồng rỗng giữa tạo thành buồng chụp ảnh quét 3D có chiều sâu
    const pillarVGeo = trackDisp(new THREE.BoxGeometry(0.11, 3.36, 0.56));
    const pillarHGeo = trackDisp(new THREE.BoxGeometry(2.36, 0.11, 0.56));
    [-1.12, 1.12].forEach((fx) => {
      const p = new THREE.Mesh(pillarVGeo, brassMat);
      p.position.set(fx, 0, -0.14);
      aiMirrorGroup.add(p);
    });
    [-1.63, 1.63].forEach((fy) => {
      const p = new THREE.Mesh(pillarHGeo, brassMat);
      p.position.set(0, fy, -0.14);
      aiMirrorGroup.add(p);
    });

    // Bệ đứng gỗ óc chó dưới chân khung chụp AI
    const smTray = new THREE.Mesh(
      trackDisp(new THREE.BoxGeometry(2.58, 0.14, 0.88)),
      darkWalnutMat
    );
    smTray.position.set(0, -1.72, -0.02);
    aiMirrorGroup.add(smTray);

    // --- NHÂN VẬT SECTION 4: ANH KHÁCH HÀNG TRẺ NHẢY VÀO TRONG KHUNG AI ĐỂ QUÉT MẶT ---
    const aiCustomer = buildStylizedPerson({
      shirtColor: 0x2c4b40,
      longSleeve: true,
      pantsColor: 0x2b3648,
      shoeColor: 0xf2ede5,
      hairColor: 0x241911,
      skinColor: 0xe6b695,
      hairStyle: "layer",
      outfit: "streetwear",
      mustache: false,
    });
    aiCustomer.root.scale.setScalar(0.95);
    aiMirrorGroup.add(aiCustomer.root);

    // Thanh tia laser vàng + màn ánh sáng quét ngang trực tiếp qua khuôn mặt nhân vật 3D
    const scanBeamGroup = new THREE.Group();
    scanBeamGroup.position.z = 0.22;
    aiMirrorGroup.add(scanBeamGroup);

    const scanBar = new THREE.Mesh(
      trackDisp(new THREE.BoxGeometry(2.04, 0.036, 0.036)),
      edisonBulbMat
    );
    scanBeamGroup.add(scanBar);

    const scanHaloPlane = new THREE.Mesh(
      trackDisp(new THREE.PlaneGeometry(2.02, 0.34)),
      trackDisp(
        new THREE.MeshBasicMaterial({
          color: 0xf4c878,
          transparent: true,
          opacity: 0.22,
          blending: THREE.AdditiveBlending,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      )
    );
    scanHaloPlane.position.y = -0.15;
    scanBeamGroup.add(scanHaloPlane);

    // Các điểm mốc tỷ lệ khuôn mặt phát sáng nổi ngay trước mặt anh khách hàng khi laser quét
    const aiFaceDotsGroup = new THREE.Group();
    aiFaceDotsGroup.position.set(0, 0.34, 0.25);
    const faceDotGeo = trackDisp(new THREE.SphereGeometry(0.02, 10, 10));
    const faceDotCoords: Array<[number, number]> = [
      [0, 0.2],
      [-0.14, 0.1],
      [0.14, 0.1],
      [-0.16, -0.02],
      [0.16, -0.02],
      [-0.1, -0.14],
      [0.1, -0.14],
      [0, -0.21],
      [-0.07, 0.04],
      [0.07, 0.04],
    ];
    faceDotCoords.forEach(([dx, dy]) => {
      const dot = new THREE.Mesh(faceDotGeo, edisonBulbMat);
      dot.position.set(dx, dy, 0);
      aiFaceDotsGroup.add(dot);
    });
    const faceOvalRing = new THREE.Mesh(
      trackDisp(new THREE.TorusGeometry(0.22, 0.008, 10, 36)),
      warmLedMat
    );
    faceOvalRing.scale.set(0.84, 1.12, 1);
    aiFaceDotsGroup.add(faceOvalRing);
    aiMirrorGroup.add(aiFaceDotsGroup);

    // --- NHÂN VẬT SECTION 5: LỄ TÂN VEST ĐEN CÀ VẠT VÀNG CẦM MENU BẢNG GIÁ ---
    const pricingHost = buildStylizedPerson({
      shirtColor: 0x1a191c,
      longSleeve: true,
      pantsColor: 0x18171a,
      shoeColor: 0x14100d,
      hairColor: 0x2b1d14,
      hairStyle: "sidepart",
      outfit: "blazer",
      mustache: false,
    });
    const menuBoardProp = new THREE.Mesh(
      trackDisp(new THREE.BoxGeometry(0.28, 0.38, 0.026)),
      brassMat
    );
    menuBoardProp.position.set(0.05, -0.52, 0.25);
    menuBoardProp.rotation.set(-0.4, -0.25, 0.1);
    pricingHost.rightArm.add(menuBoardProp);
    stageRig.add(pricingHost.root);

    // --- NHÂN VẬT SECTION 6: MASTER DIRECTOR MẶC GHI-LÊ NÂU CẦM KÉO VÀNG GIỚI THIỆU ĐỘI NGŨ ---
    const masterDirector = buildStylizedPerson({
      shirtColor: 0x4e2f1d,
      sleeveColor: 0xf1e8db,
      pantsColor: 0x221a14,
      shoeColor: 0x2b170d,
      hairColor: 0x3a3532,
      hairStyle: "pompadour",
      outfit: "vest",
      mustache: true,
    });
    const directorShears = buildBarberScissors(0.28);
    directorShears.root.position.set(0.06, -0.56, 0.22);
    directorShears.root.rotation.set(0.2, -0.4, 0.45);
    masterDirector.rightArm.add(directorShears.root);
    stageRig.add(masterDirector.root);

    // --- NHÂN VẬT SECTION 7: VỊ KHÁCH HÀI LÒNG SƠ MI XANH NAVY VẪY TAY DỰNG 3 BẢNG ĐÁNH GIÁ ---
    const happyGuest = buildStylizedPerson({
      shirtColor: 0x233b56,
      pantsColor: 0xb79d7b,
      shoeColor: 0x4b2c18,
      hairColor: 0x1c140e,
      hairStyle: "pompadour",
      outfit: "casual",
      mustache: false,
    });
    stageRig.add(happyGuest.root);

    // =========================================================================
    // 5) SECTION BẢNG GIÁ: BỘ DỤNG CỤ BARBER 3D (KÉO + DAO CẠO + HỘP SÁP + CHỔI)
    // =========================================================================
    const groomingKitGroup = new THREE.Group();
    stageRig.add(groomingKitGroup);

    // Cây kéo Barber cỡ lớn đặt nghiêng giữa khung
    const kitScissors = buildBarberScissors(1.48);
    kitScissors.root.position.set(-0.25, 0.3, 0.1);
    kitScissors.root.rotation.set(0.18, -0.2, 0.42);
    groomingKitGroup.add(kitScissors.root);

    // Dao cạo râu cổ điển (Straight Razor) mở lưỡi chữ V sắc nét
    const razorGroup = new THREE.Group();
    razorGroup.position.set(1.95, 0.15, 0.25);
    razorGroup.rotation.set(0.12, -0.32, -0.35);

    const razorHandle = new THREE.Mesh(
      trackDisp(new THREE.BoxGeometry(1.45, 0.2, 0.08)),
      darkWalnutMat
    );
    razorHandle.position.set(-0.68, -0.18, 0);
    razorHandle.rotation.z = 0.28;
    razorGroup.add(razorHandle);

    const razorBlade = new THREE.Mesh(
      trackDisp(new THREE.BoxGeometry(1.38, 0.22, 0.028)),
      chromeSteelMat
    );
    razorBlade.position.set(0.68, 0.14, 0);
    razorBlade.rotation.z = 0.18;
    razorGroup.add(razorBlade);

    const razorPivot = new THREE.Mesh(
      trackDisp(new THREE.CylinderGeometry(0.06, 0.06, 0.12, 16)),
      brassMat
    );
    razorPivot.rotation.x = Math.PI / 2;
    razorGroup.add(razorPivot);
    groomingKitGroup.add(razorGroup);

    // Hộp sáp vuốt tóc Vintage Fade Pomade bằng đồng & nắp nhãn sắc nét
    const pomadeGroup = new THREE.Group();
    pomadeGroup.position.set(-2.1, -0.55, 0.35);
    pomadeGroup.rotation.set(0.55, 0.35, -0.12);

    const pomadeBody = new THREE.Mesh(
      trackDisp(new THREE.CylinderGeometry(0.66, 0.64, 0.44, 36)),
      darkBrassMat
    );
    pomadeGroup.add(pomadeBody);

    const pomadeLidTex = trackDisp(createPomadeLidTexture());
    const pomadeLidMat = trackDisp(
      new THREE.MeshStandardMaterial({
        map: pomadeLidTex,
        metalness: 0.45,
        roughness: 0.26,
      })
    );
    const pomadeLid = new THREE.Mesh(
      trackDisp(new THREE.CylinderGeometry(0.68, 0.68, 0.1, 36)),
      [brassMat, pomadeLidMat, brassMat]
    );
    pomadeLid.position.y = 0.25;
    pomadeGroup.add(pomadeLid);
    groomingKitGroup.add(pomadeGroup);

    // Chổi cạo râu gỗ óc chó + vòng đồng + đầu lông kem cổ điển
    const brushGroup = new THREE.Group();
    brushGroup.position.set(1.55, -0.95, -0.2);
    brushGroup.rotation.set(0.25, 0.2, 0.42);

    const brushProfile = [
      new THREE.Vector2(0.0, -0.55),
      new THREE.Vector2(0.28, -0.55),
      new THREE.Vector2(0.32, -0.35),
      new THREE.Vector2(0.18, -0.1),
      new THREE.Vector2(0.24, 0.12),
      new THREE.Vector2(0.0, 0.12),
    ];
    const brushHandle = new THREE.Mesh(
      trackDisp(new THREE.LatheGeometry(brushProfile, 28)),
      darkWalnutMat
    );
    brushGroup.add(brushHandle);

    const brushRing = new THREE.Mesh(
      trackDisp(new THREE.CylinderGeometry(0.25, 0.22, 0.12, 24)),
      brassMat
    );
    brushRing.position.y = 0.14;
    brushGroup.add(brushRing);

    const bristleMat = trackDisp(
      new THREE.MeshStandardMaterial({
        color: 0xe6d4b8,
        roughness: 0.85,
        metalness: 0.02,
      })
    );
    const brushBristle = new THREE.Mesh(
      trackDisp(new THREE.SphereGeometry(0.32, 24, 18)),
      bristleMat
    );
    brushBristle.scale.set(1.0, 1.18, 1.0);
    brushBristle.position.y = 0.48;
    brushGroup.add(brushBristle);
    groomingKitGroup.add(brushGroup);

    // =========================================================================
    // 6) SECTION ĐỘI NGŨ MASTER: 4 KHUNG CHÂN DUNG BARBER VIỀN ĐỒNG 3D
    // =========================================================================
    const mastersGroup = new THREE.Group();
    stageRig.add(mastersGroup);

    const monolithBackGeo = trackDisp(new THREE.BoxGeometry(1.32, 1.76, 0.07));
    const monolithFaceGeo = trackDisp(new THREE.PlaneGeometry(1.24, 1.66));
    const masterCards: THREE.Group[] = [];

    MASTER_BARBERS.forEach((b, idx) => {
      const card = new THREE.Group();
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      card.position.set(
        col === 0 ? -0.82 : 0.82,
        row === 0 ? 0.96 : -0.96,
        idx % 2 === 0 ? 0.24 : -0.18
      );
      card.rotation.y = col === 0 ? 0.18 : -0.18;

      card.add(new THREE.Mesh(monolithBackGeo, brassMat));

      const cardTex = trackDisp(createBarberCardTexture(b));
      const faceMat = trackDisp(
        new THREE.MeshStandardMaterial({
          map: cardTex,
          roughness: 0.28,
          metalness: 0.1,
        })
      );
      const face = new THREE.Mesh(monolithFaceGeo, faceMat);
      face.position.z = 0.038;
      card.add(face);

      mastersGroup.add(card);
      masterCards.push(card);
    });

    // =========================================================================
    // ĐỒNG BỘ CAMERA & VẬT THỂ 3D THEO TỪNG SECTION TRÊN TOÀN TRANG
    // =========================================================================
    const SECTION_COUNT = 7;
    const targetW = new Array<number>(SECTION_COUNT).fill(0);
    const smoothW = new Array<number>(SECTION_COUNT).fill(0);
    const targetP = new Array<number>(SECTION_COUNT).fill(0);
    const smoothP = new Array<number>(SECTION_COUNT).fill(0);
    targetW[0] = 1;
    smoothW[0] = 1;
    targetP[0] = 1;
    smoothP[0] = 1;

    let targetGlobal = 0;
    let smoothGlobal = 0;
    let prevServBarberX = -2.65;
    let smoothServBarberVel = 0;
    let prevHostX = -2.55;
    let smoothHostVel = 0;
    let prevDirX = -1.15;
    let smoothDirVel = 0;
    let prevGuestX = -2.55;
    let smoothGuestVel = 0;
    let mouseX = 0;
    let mouseY = 0;
    let smoothMouseX = 0;
    let smoothMouseY = 0;
    let isDragging = false;
    let dragStartX = 0;
    let dragStartY = 0;
    let dragRotY = 0;
    let dragRotX = 0;
    let smoothDragY = 0;
    let smoothDragX = 0;

    // Trạng thái công tắc kéo dây đèn Edison + bật sáng 3 gương vòm
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let lightsOn = false;
    let lightLevel = 0;
    let isPullingCord = false;
    let pullStartClientY = 0;
    let pullHasToggled = false;
    let activePullLampIdx = 2;
    let targetPullDrop = 0;
    let smoothPullDrop = 0;
    let pullSpringVel = 0;
    let rafId = 0;

    const triggerLightToggle = (lampIdx?: number) => {
      lightsOn = !lightsOn;
      if (typeof lampIdx === "number") activePullLampIdx = lampIdx;
      pullSpringVel = 0.12;
      smoothPullDrop = Math.max(smoothPullDrop, 0.44);
    };

    const raycastPullCord = (clientX: number, clientY: number): number => {
      const w = window.innerWidth || 1;
      const h = window.innerHeight || 1;
      pointerNdc.set((clientX / w) * 2 - 1, -(clientY / h) * 2 + 1);
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(pullHitTargets, false);
      if (hits.length > 0) {
        const idx = hits[0].object.userData.lampIndex;
        return typeof idx === "number" ? idx : 2;
      }
      return -1;
    };

    const computeSectionWeights = () => {
      const vh = window.innerHeight || 800;
      const vc = vh * 0.5;
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - vh);
      targetGlobal = Math.max(0, Math.min(1, window.scrollY / maxScroll));

      for (let i = 0; i < SECTION_COUNT; i++) {
        const el = sectionRefs.current[i];
        if (!el) {
          targetW[i] = 0;
          targetP[i] = 0;
          continue;
        }
        const rect = el.getBoundingClientRect();
        if (i >= 2) {
          // Toàn bộ 5 mục kể chuyện (Dịch vụ, AI, Bảng giá, Đội ngũ, Đánh giá) dùng khung sticky giữ nhịp chậm & đồng bộ 1:1
          const scrollable = Math.max(1, rect.height - vh);
          const pRaw = (vh * 0.16 - rect.top) / (scrollable * 0.88 + vh * 0.16);
          targetP[i] = Math.max(0, Math.min(1, pRaw));
          const inSticky = rect.top <= vh * 0.72 && rect.bottom >= vh * 0.28;
          if (inSticky) {
            const enterW = smoothstep(vh * 0.72, vh * 0.1, rect.top);
            const leaveW = smoothstep(vh * 0.28, vh * 0.88, rect.bottom);
            targetW[i] = Math.min(enterW, leaveW);
          } else {
            targetW[i] = 0;
          }
        } else {
          const center = rect.top + rect.height * 0.5;
          const span = Math.max(vh * 0.78, rect.height * 0.7);
          const raw = Math.max(0, 1 - Math.abs(center - vc) / span);
          targetW[i] = smoothstep(0, 1, raw);
          const pRaw = (vh * 0.92 - rect.top) / (vh * 0.92);
          targetP[i] = Math.max(0, Math.min(1, pRaw));
        }
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const w = window.innerWidth || 1;
      const h = window.innerHeight || 1;
      mouseX = (e.clientX / w - 0.5) * 2;
      mouseY = (e.clientY / h - 0.5) * 2;

      if (isPullingCord) {
        const dy = Math.max(0, (e.clientY - pullStartClientY) * 0.0065);
        targetPullDrop = Math.min(0.62, dy);
        if (dy >= 0.16 && !pullHasToggled) {
          pullHasToggled = true;
          lightsOn = !lightsOn;
        }
        document.body.style.cursor = "grabbing";
        return;
      }

      if (isDragging) {
        dragRotY = Math.max(-1.1, Math.min(1.1, (e.clientX - dragStartX) * 0.007));
        dragRotX = Math.max(-0.32, Math.min(0.32, (e.clientY - dragStartY) * 0.005));
        return;
      }

      // Đổi con trỏ thành bàn tay khi rê vào dây kéo bóng đèn
      const target = e.target as HTMLElement | null;
      if (!target?.closest("a, button, .navbar, .footer")) {
        const hitIdx = raycastPullCord(e.clientX, e.clientY);
        document.body.style.cursor = hitIdx >= 0 ? "grab" : "";
      } else {
        document.body.style.cursor = "";
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target?.closest(
          "a, button, input, textarea, .navbar, .footer, .ant-modal, .ant-drawer"
        )
      ) {
        return;
      }

      // Ưu tiên kiểm tra kéo dây bóng đèn Edison trước khi xoay camera 3D
      const hitIdx = raycastPullCord(e.clientX, e.clientY);
      if (hitIdx >= 0) {
        e.preventDefault();
        window.getSelection()?.removeAllRanges();
        isPullingCord = true;
        activePullLampIdx = hitIdx;
        pullStartClientY = e.clientY;
        pullHasToggled = false;
        targetPullDrop = 0.08;
        document.body.style.cursor = "grabbing";
        return;
      }

      e.preventDefault();
      window.getSelection()?.removeAllRanges();
      isDragging = true;
      dragStartX = e.clientX;
      dragStartY = e.clientY;
    };

    const onPointerUp = () => {
      if (isPullingCord) {
        if (!pullHasToggled) {
          // Bấm nhanh vào dây đèn cũng bật/tắt đèn kèm nhịp kéo đàn hồi
          triggerLightToggle(activePullLampIdx);
        }
        isPullingCord = false;
        targetPullDrop = 0;
        document.body.style.cursor = "";
      }
      isDragging = false;
      dragRotY = 0;
      dragRotX = 0;
    };

    const onResize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
      renderer.setSize(w, h);
      computeSectionWeights();
    };

    const clock = new THREE.Clock();

    const animate = () => {
      const elapsed = clock.getElapsedTime();
      const isCompact = window.innerWidth < 992;
      const lerp = prefersReducedMotion ? 1 : 0.085;

      smoothGlobal += (targetGlobal - smoothGlobal) * lerp;
      for (let i = 0; i < SECTION_COUNT; i++) {
        smoothW[i] += (targetW[i] - smoothW[i]) * lerp;
        smoothP[i] += (targetP[i] - smoothP[i]) * (prefersReducedMotion ? 1 : 0.075);
      }

      smoothMouseX += (mouseX - smoothMouseX) * 0.055;
      smoothMouseY += (mouseY - smoothMouseY) * 0.055;
      smoothDragY += (dragRotY - smoothDragY) * 0.08;
      smoothDragX += (dragRotX - smoothDragX) * 0.08;

      const s = smoothGlobal;
      const [wHero, wAbout, wServices, wAI, wPricing, wMasters, wFinale] = smoothW;

      // Camera di chuyển ngang dọc êm ái trong căn phòng tiệm Barber
      const baseZ = isCompact ? 8.8 : 7.0;
      const camX = Math.sin(s * Math.PI * 2.5) * (isCompact ? 0.24 : 0.65) + smoothMouseX * 0.42;
      const camY = 0.2 + Math.cos(s * Math.PI * 3) * 0.14 - smoothMouseY * 0.24;
      const camZ = baseZ - wAbout * 0.4 - wAI * 0.35 + wServices * 0.3 + wPricing * 0.2;
      camera.position.set(camX, camY, camZ);
      camera.lookAt(0, -0.05, -0.8);

      // Căn phòng dịch nhẹ tạo cảm giác đi dọc bên trong tiệm
      roomGroup.position.x = -Math.sin(s * Math.PI * 2) * 1.1;
      stageRig.rotation.y = smoothDragY + smoothMouseX * 0.12;
      stageRig.rotation.x = smoothDragX + smoothMouseY * 0.05;

      // 1) HERO & FINALE: Trụ Barber Pole + 2 kéo cắt & lược quay quanh
      const poleFocus = Math.max(wHero, wFinale);
      poleGroup.visible = poleFocus > 0.025;
      if (poleGroup.visible) {
        const weightSum = Math.max(0.001, wHero + wFinale);
        const poleX = isCompact ? 0 : (1.92 * wHero + 0.0 * wFinale) / weightSum;
        const poleY = (isCompact ? 0.42 : -0.06) + Math.sin(elapsed * 1.0) * 0.05;
        const poleZ = (0.35 * wHero + -1.25 * wFinale) / weightSum - (1 - poleFocus) * 2.5;
        const poleScale = (isCompact ? 0.66 : 0.88 - wFinale * 0.06) * (0.64 + poleFocus * 0.36);

        poleGroup.position.set(poleX, poleY, poleZ);
        poleGroup.scale.setScalar(poleScale);
        poleGroup.rotation.z = (-0.09 * wHero) / weightSum + Math.sin(elapsed * 0.55) * 0.025;

        poleTexture.offset.x = -(elapsed * 0.24 + s * 4.0);
        innerPoleMesh.rotation.y = elapsed * 0.45 + s * Math.PI * 4;

        orbitArc1.rotation.z = elapsed * 0.62 + s * 2.5;
        orbitArc2.rotation.z = -elapsed * 0.48 - s * 2.0;

        const snip1 = 0.05 + 0.35 * Math.pow(0.5 + 0.5 * Math.sin(elapsed * 4.4), 1.65);
        heroScissors1.halfA.rotation.z = -snip1;
        heroScissors1.halfB.rotation.z = snip1;
        heroScissors1.root.rotation.y = 0.46 + Math.sin(elapsed * 1.5) * 0.16;

        const snip2 = 0.05 + 0.32 * Math.pow(0.5 + 0.5 * Math.sin(elapsed * 4.4 + 1.8), 1.65);
        heroScissors2.halfA.rotation.z = -snip2;
        heroScissors2.halfB.rotation.z = snip2;
        heroScissors2.root.rotation.y = -0.42 + Math.cos(elapsed * 1.4) * 0.16;
      }

      // 2) CÂU CHUYỆN THƯƠNG HIỆU: Ghế Barber & Quý ông ngồi cầm gương soi tóc sống động
      chairGroup.visible = wAbout > 0.02;
      if (chairGroup.visible) {
        chairGroup.position.set(
          isCompact ? 0 : -1.88,
          (isCompact ? 0.18 : -0.16) - (1 - wAbout) * 1.15,
          -2.2 + wAbout * 2.85
        );
        chairGroup.scale.setScalar((isCompact ? 0.62 : 0.9) * (0.65 + wAbout * 0.35));
        // Xoay nhẹ góc 3/4 hướng về người xem để nhìn rõ gương mặt, kiểu tóc và gương cầm tay
        chairGroup.rotation.y = 0.26 + Math.sin(elapsed * 0.48) * 0.36 + (s - 0.16) * 0.9;

        // Nhân vật quay đầu trái-phải soi gương đồng, tay phải nghiêng gương nhẹ và tay trái tựa êm
        clientHeadPivot.rotation.y = 0.26 + Math.sin(elapsed * 1.1) * 0.28;
        clientHeadPivot.rotation.x = 0.03 + Math.sin(elapsed * 0.85) * 0.05;
        clientHeadPivot.rotation.z = Math.sin(elapsed * 0.72) * 0.04;

        clientRightArmPivot.rotation.x = Math.sin(elapsed * 1.1) * 0.055;
        clientRightArmPivot.rotation.y = Math.sin(elapsed * 0.85) * 0.075;
        clientLeftArmPivot.rotation.x = Math.sin(elapsed * 1.1) * 0.015;
        clientLeftArmPivot.rotation.z = 0;
      }

      // 3) SECTION DỊCH VỤ: ANH THỢ BARBER TẠP DỀ DA ĐI BỘ DỰNG LẦN LƯỢT 3 BẢNG 01 -> 02 -> 03
      const pServ = smoothP[2];
      serviceEaselsGroup.visible = wServices > 0.02;
      serviceBarber.root.visible = wServices > 0.02;
      for (let i = 0; i < 3; i++) {
        const start = 0.08 + i * 0.27;
        const end = start + 0.27;
        const u = prefersReducedMotion ? 1 : smoothstep(start, end, pServ);

        const cardEl = serviceCardRefs.current[i];
        if (cardEl) {
          const rotX = (1 - u) * 76;
          const ty = (1 - u) * 92;
          const sc = 0.88 + u * 0.12;
          cardEl.style.transform = `perspective(1100px) translate3d(0, ${ty.toFixed(1)}px, 0) rotateX(${rotX.toFixed(1)}deg) scale(${sc.toFixed(4)})`;
          cardEl.style.opacity = Math.min(1, u * 1.35).toFixed(3);
          const glowing = u > 0.06 && u < 0.94;
          cardEl.style.borderColor = glowing
            ? "rgba(235, 200, 140, 0.72)"
            : "rgba(223, 192, 143, 0.2)";
        }

        const easel = serviceEasels[i];
        if (easel) {
          easel.scale.set(isCompact ? 0.65 : 1, Math.max(0.01, u * wServices), 1);
          easel.position.x = (i - 1) * (isCompact ? 1.45 : 2.55);
        }
      }

      if (serviceBarber.root.visible) {
        const bx = -2.65 + pServ * 5.3;
        const vel = (bx - prevServBarberX) * 60;
        prevServBarberX = bx;
        smoothServBarberVel += (vel - smoothServBarberVel) * 0.14;

        serviceBarber.root.position.set(bx, -2.26 - (1 - wServices) * 1.15, 1.25);
        serviceBarber.root.scale.setScalar((isCompact ? 0.72 : 1.02) * (0.7 + wServices * 0.3));

        const stride = Math.min(1, Math.abs(smoothServBarberVel) * 0.22);
        const phase = bx * 4.6;
        serviceBarber.leftLeg.rotation.x = Math.sin(phase) * 0.62 * stride;
        serviceBarber.rightLeg.rotation.x = -Math.sin(phase) * 0.62 * stride;
        serviceBarber.body.position.y = 0.9 + Math.abs(Math.sin(phase)) * 0.065 * stride;

        const liftPulse =
          Math.sin(Math.min(1, Math.max(0, (pServ - 0.08) / 0.27)) * Math.PI) +
          Math.sin(Math.min(1, Math.max(0, (pServ - 0.35) / 0.27)) * Math.PI) +
          Math.sin(Math.min(1, Math.max(0, (pServ - 0.62) / 0.27)) * Math.PI);
        const lift = Math.min(1, liftPulse * 1.15);

        serviceBarber.root.rotation.y =
          Math.max(-0.85, Math.min(0.85, smoothServBarberVel * 0.25)) * stride;
        const armSwing = Math.sin(phase) * 0.48 * stride;
        serviceBarber.rightArm.rotation.x = -armSwing - lift * 2.05;
        serviceBarber.rightArm.rotation.z = 0.16 + lift * 0.32;
        serviceBarber.leftArm.rotation.x = armSwing - lift * 1.85;
        serviceBarber.leftArm.rotation.z = -0.16 - lift * 0.26;
        serviceBarber.head.rotation.x = -lift * 0.14;
        serviceBarber.head.rotation.y = Math.sin(elapsed * 0.9) * 0.15;
      }

      // 4) SECTION AI STYLIST: KHÁCH HÀNG TRẺ NHẢY VÀO TRONG KHUNG ẢNH AI RỒI QUÉT LASER KHUÔN MẶT
      const pAI = smoothP[3];
      aiMirrorGroup.visible = wAI > 0.02;
      if (aiMirrorGroup.visible) {
        aiMirrorGroup.position.set(
          isCompact ? 0 : -1.82,
          (1 - wAI) * -1.1 + (isCompact ? 0.38 : 0.02),
          -1.5 + wAI * 1.95
        );
        aiMirrorGroup.scale.setScalar((isCompact ? 0.64 : 0.92) * (0.72 + wAI * 0.28));
        aiMirrorGroup.rotation.y = 0.22 + Math.sin(elapsed * 0.55) * 0.07;

        // Pha 1 (0.04 -> 0.46): Khách hàng nhảy vòng cung từ ngoài trái bay thẳng vào giữa khung ảnh
        const jumpT = prefersReducedMotion ? 1 : smoothstep(0.04, 0.46, pAI);
        const arc = Math.sin(jumpT * Math.PI);
        const landSquat = Math.sin(smoothstep(0.45, 0.57, pAI) * Math.PI);
        const scanT = prefersReducedMotion ? 1 : smoothstep(0.46, 0.64, pAI);

        aiCustomer.root.position.set(
          -2.35 * (1 - jumpT),
          -1.46 + arc * 1.18 - landSquat * 0.14,
          0.62 * (1 - jumpT) + -0.05 * jumpT
        );
        // Xoay nhẹ về hướng nhảy lúc trên không, rồi quay thẳng mặt ra trước ống kính khi đáp xuống
        aiCustomer.root.rotation.y = 0.65 * (1 - jumpT) * arc;

        // Tư thế co chân dang tay khi bật nhảy giữa không trung -> đáp xuống tạo dáng quét mặt tự tin
        aiCustomer.leftLeg.rotation.x = -0.78 * arc + landSquat * 0.22;
        aiCustomer.rightLeg.rotation.x = 0.56 * arc - landSquat * 0.22;
        aiCustomer.body.rotation.z = -0.18 * arc;

        aiCustomer.rightArm.rotation.x = -0.95 * arc - 1.35 * scanT;
        aiCustomer.rightArm.rotation.z = 0.85 * arc + 0.18 * scanT;
        aiCustomer.leftArm.rotation.x = -0.75 * arc - 0.25 * scanT;
        aiCustomer.leftArm.rotation.z = -0.85 * arc - 0.24 * scanT;

        // Khi đã đứng trong khung -> quay nhẹ đầu trái/phải để AI quét các góc mặt
        aiCustomer.head.rotation.y = Math.sin(elapsed * 1.25) * 0.32 * scanT;
        aiCustomer.head.rotation.x = -0.12 * arc + Math.sin(elapsed * 0.9) * 0.06 * scanT;

        // Pha 2 (sau khi nhảy vào khung): Bật tia laser vàng & các điểm mốc tỷ lệ quét trực tiếp lên mặt
        scanBeamGroup.visible = scanT > 0.12;
        aiFaceDotsGroup.visible = scanT > 0.22;
        if (scanBeamGroup.visible) {
          scanBeamGroup.position.y = 0.22 + Math.sin(elapsed * 2.3) * 0.68;
          scanBeamGroup.scale.set(scanT, 1, 1);
        }
        if (aiFaceDotsGroup.visible) {
          aiFaceDotsGroup.scale.setScalar(scanT * (0.96 + Math.sin(elapsed * 4.0) * 0.04));
          aiFaceDotsGroup.rotation.y = aiCustomer.head.rotation.y * 0.7;
        }
      }

      // 5) SECTION BẢNG GIÁ (Sticky chậm): LỄ TÂN VEST ĐEN ĐI CHẬM TỪ TRÁI SANG PHẢI DỰNG TỪNG CỘT GIÁ
      const pPrice = smoothP[4];
      const uBoardFrame = prefersReducedMotion ? 1 : smoothstep(0.06, 0.28, pPrice);
      const uPriceLeft = prefersReducedMotion ? 1 : smoothstep(0.14, 0.48, pPrice);
      const uPriceRight = prefersReducedMotion ? 1 : smoothstep(0.5, 0.84, pPrice);
      const uKit = prefersReducedMotion ? 1 : smoothstep(0.12, 0.82, pPrice);

      if (pricingBoardRef.current) {
        pricingBoardRef.current.style.opacity = Math.min(1, uBoardFrame * 1.25).toFixed(3);
        pricingBoardRef.current.style.transform = `translate3d(0, ${((1 - uBoardFrame) * 32).toFixed(1)}px, 0)`;
      }

      [uPriceLeft, uPriceRight].forEach((uCol, idx) => {
        const colEl = pricingColRefs.current[idx];
        if (!colEl) return;
        const rotX = (1 - uCol) * 68;
        const ty = (1 - uCol) * 78;
        colEl.style.transform = `perspective(1100px) translate3d(0, ${ty.toFixed(1)}px, 0) rotateX(${rotX.toFixed(1)}deg) scale(${(0.9 + uCol * 0.1).toFixed(4)})`;
        colEl.style.opacity = Math.min(1, uCol * 1.35).toFixed(3);
      });

      pricingHost.root.visible = wPricing > 0.025;
      if (pricingHost.root.visible) {
        // Lễ tân đi từ Trái (-2.55) sang Phải (+2.55) chậm rãi đúng theo nhịp dựng cột trái -> cột phải
        const hx = -2.55 + pPrice * 5.1;
        const hVel = (hx - prevHostX) * 60;
        prevHostX = hx;
        smoothHostVel += (hVel - smoothHostVel) * 0.12;

        pricingHost.root.position.set(hx, -2.26 - (1 - wPricing) * 1.15, 1.18);
        pricingHost.root.scale.setScalar((isCompact ? 0.7 : 1.0) * (0.72 + wPricing * 0.28));

        const hStride = Math.min(1, Math.abs(smoothHostVel) * 0.22);
        const hPhase = hx * 4.2;
        pricingHost.leftLeg.rotation.x = Math.sin(hPhase) * 0.56 * hStride;
        pricingHost.rightLeg.rotation.x = -Math.sin(hPhase) * 0.56 * hStride;
        pricingHost.body.position.y = 0.9 + Math.abs(Math.sin(hPhase)) * 0.055 * hStride;
        pricingHost.root.rotation.y =
          Math.max(-0.75, Math.min(0.75, smoothHostVel * 0.22)) * hStride;

        const liftHost = Math.min(
          1,
          Math.sin(Math.min(1, Math.max(0, (pPrice - 0.12) / 0.36)) * Math.PI) +
            Math.sin(Math.min(1, Math.max(0, (pPrice - 0.48) / 0.36)) * Math.PI)
        );
        const armSwingH = Math.sin(hPhase) * 0.42 * hStride;
        pricingHost.rightArm.rotation.x = -armSwingH - liftHost * 1.95 - 0.35 * uPriceRight;
        pricingHost.rightArm.rotation.z = 0.18 + liftHost * 0.28;
        pricingHost.leftArm.rotation.x = armSwingH - liftHost * 1.55;
        pricingHost.leftArm.rotation.z = -0.15 - liftHost * 0.2;
        pricingHost.head.rotation.x = -liftHost * 0.12;
        pricingHost.head.rotation.y = Math.sin(elapsed * 0.9) * 0.14;
      }

      groomingKitGroup.visible = wPricing > 0.02;
      if (groomingKitGroup.visible) {
        groomingKitGroup.position.set(
          0,
          (1 - uKit) * -1.45 + Math.sin(elapsed * 0.8) * 0.06,
          -2.8 + uKit * 1.45
        );
        groomingKitGroup.scale.setScalar((isCompact ? 0.62 : 0.95) * (0.65 + uKit * 0.35));
        groomingKitGroup.rotation.y = Math.sin(elapsed * 0.42) * 0.22;

        const kitSnip = 0.08 + 0.36 * (0.5 + 0.5 * Math.sin(elapsed * 2.1));
        kitScissors.halfA.rotation.z = -kitSnip;
        kitScissors.halfB.rotation.z = kitSnip;
        razorGroup.rotation.y = -0.32 + Math.sin(elapsed * 0.9) * 0.2;
        pomadeGroup.rotation.y = elapsed * 0.45;
        brushGroup.rotation.z = 0.42 + Math.sin(elapsed * 1.1) * 0.08;
      }

      // 6) SECTION ĐỘI NGŨ MASTER (Sticky chậm): MASTER DIRECTOR BƯỚC RA NHẤP KÉO DỰNG TỪNG THẺ 1 -> 2 -> 3 -> 4
      const pMast = smoothP[5];
      mastersGroup.visible = wMasters > 0.02;
      masterDirector.root.visible = wMasters > 0.025;
      if (mastersGroup.visible) {
        mastersGroup.position.set(
          isCompact ? 0 : 2.1,
          isCompact ? 0.46 : 0,
          -1.8 + wMasters * 2.15
        );
        mastersGroup.scale.setScalar(isCompact ? 0.58 : 0.92);
        mastersGroup.rotation.y = -0.14 + Math.sin(elapsed * 0.6) * 0.08;

        masterCards.forEach((card, idx) => {
          const startC = 0.1 + idx * 0.18;
          const endC = startC + 0.24;
          const uCard = prefersReducedMotion ? 1 : smoothstep(startC, endC, pMast);
          const row = Math.floor(idx / 2);
          const baseY = row === 0 ? 0.96 : -0.96;
          card.position.y = baseY - (1 - uCard) * 1.2 + Math.sin(elapsed * 1.3 + idx * 1.2) * 0.05;
          card.rotation.x = (1 - uCard) * 1.25;
          card.scale.setScalar(0.45 + uCard * 0.55);
        });
      }

      if (masterDirector.root.visible) {
        const dxTarget = (isCompact ? -1.4 : -1.05) + smoothstep(0.05, 0.85, pMast) * 0.95;
        const dVel = (dxTarget - prevDirX) * 60;
        prevDirX = dxTarget;
        smoothDirVel += (dVel - smoothDirVel) * 0.12;

        masterDirector.root.position.set(
          dxTarget,
          -2.26 - (1 - wMasters) * 1.15,
          0.95
        );
        masterDirector.root.scale.setScalar((isCompact ? 0.66 : 0.98) * (0.72 + wMasters * 0.28));

        const dStride = Math.min(1, Math.abs(smoothDirVel) * 0.26);
        const dPhase = dxTarget * 5.0;
        masterDirector.leftLeg.rotation.x = Math.sin(dPhase) * 0.52 * dStride;
        masterDirector.rightLeg.rotation.x = -Math.sin(dPhase) * 0.52 * dStride;
        masterDirector.body.position.y = 0.9 + Math.abs(Math.sin(dPhase)) * 0.05 * dStride;

        const dirPulse =
          Math.sin(Math.min(1, Math.max(0, (pMast - 0.1) / 0.22)) * Math.PI) +
          Math.sin(Math.min(1, Math.max(0, (pMast - 0.28) / 0.22)) * Math.PI) +
          Math.sin(Math.min(1, Math.max(0, (pMast - 0.46) / 0.22)) * Math.PI) +
          Math.sin(Math.min(1, Math.max(0, (pMast - 0.64) / 0.22)) * Math.PI);
        const dirLift = Math.min(1, dirPulse * 0.9 + smoothstep(0.7, 0.95, pMast) * 0.65);

        masterDirector.root.rotation.y = 0.55;
        masterDirector.rightArm.rotation.x = -0.35 - dirLift * 1.55;
        masterDirector.rightArm.rotation.z = 0.2 + dirLift * 0.28;
        masterDirector.leftArm.rotation.x = Math.sin(dPhase) * 0.35 * dStride - 0.2;
        masterDirector.head.rotation.y = 0.22 + Math.sin(elapsed * 1.0) * 0.14;

        const dirSnip = 0.06 + 0.34 * (0.5 + 0.5 * Math.sin(elapsed * 3.8 + dirLift * 2));
        directorShears.halfA.rotation.z = -dirSnip;
        directorShears.halfB.rotation.z = dirSnip;
      }

      // 7) SECTION ĐÁNH GIÁ (Sticky chậm): VỊ KHÁCH SƠ MI NAVY ĐI CHẬM TRÁI -> GIỮA -> PHẢI DỰNG TỪNG BẢNG 1 -> 2 -> 3
      const pFin = smoothP[6];
      happyGuest.root.visible = wFinale > 0.025;
      for (let i = 0; i < 3; i++) {
        const startR = 0.08 + i * 0.26;
        const endR = startR + 0.26;
        const uRev = prefersReducedMotion ? 1 : smoothstep(startR, endR, pFin);
        const revEl = reviewCardRefs.current[i];
        if (revEl) {
          const rRotX = (1 - uRev) * 72;
          const rTy = (1 - uRev) * 86;
          revEl.style.transform = `perspective(1100px) translate3d(0, ${rTy.toFixed(1)}px, 0) rotateX(${rRotX.toFixed(1)}deg) scale(${(0.88 + uRev * 0.12).toFixed(4)})`;
          revEl.style.opacity = Math.min(1, uRev * 1.35).toFixed(3);
          const glowing = uRev > 0.06 && uRev < 0.94;
          revEl.style.borderColor = glowing
            ? "rgba(235, 200, 140, 0.72)"
            : "rgba(223, 192, 143, 0.18)";
        }
      }

      if (closingCtaRef.current) {
        const uCta = prefersReducedMotion ? 1 : smoothstep(0.76, 0.96, pFin);
        closingCtaRef.current.style.opacity = uCta.toFixed(3);
        closingCtaRef.current.style.transform = `translate3d(0, ${((1 - uCta) * 32).toFixed(1)}px, 0)`;
      }

      if (happyGuest.root.visible) {
        const gx = -2.55 + Math.min(1, pFin / 0.9) * 5.1;
        const gVel = (gx - prevGuestX) * 60;
        prevGuestX = gx;
        smoothGuestVel += (gVel - smoothGuestVel) * 0.12;

        happyGuest.root.position.set(gx, -2.26 - (1 - wFinale) * 1.15, 1.18);
        happyGuest.root.scale.setScalar((isCompact ? 0.7 : 0.98) * (0.72 + wFinale * 0.28));

        const gStride = Math.min(1, Math.abs(smoothGuestVel) * 0.22);
        const gPhase = gx * 4.4;
        happyGuest.leftLeg.rotation.x = Math.sin(gPhase) * 0.58 * gStride;
        happyGuest.rightLeg.rotation.x = -Math.sin(gPhase) * 0.58 * gStride;
        happyGuest.body.position.y = 0.9 + Math.abs(Math.sin(gPhase)) * 0.06 * gStride;
        happyGuest.root.rotation.y =
          Math.max(-0.8, Math.min(0.8, smoothGuestVel * 0.24)) * gStride;

        const liftGuest = Math.min(
          1,
          Math.sin(Math.min(1, Math.max(0, (pFin - 0.08) / 0.26)) * Math.PI) +
            Math.sin(Math.min(1, Math.max(0, (pFin - 0.34) / 0.26)) * Math.PI) +
            Math.sin(Math.min(1, Math.max(0, (pFin - 0.6) / 0.26)) * Math.PI)
        );
        const waveMode = smoothstep(0.82, 0.96, pFin);
        const armSwingG = Math.sin(gPhase) * 0.44 * gStride;
        happyGuest.rightArm.rotation.x = -armSwingG - liftGuest * 1.95 - waveMode * 2.25;
        happyGuest.rightArm.rotation.z =
          0.16 + liftGuest * 0.28 + waveMode * (0.35 + Math.sin(elapsed * 6.5) * 0.28);
        happyGuest.leftArm.rotation.x = armSwingG - liftGuest * 1.75;
        happyGuest.leftArm.rotation.z = -0.16 - liftGuest * 0.24;
        happyGuest.head.rotation.x = -liftGuest * 0.12;
        happyGuest.head.rotation.y = Math.sin(elapsed * 1.1) * 0.16;
      }

      // Chuyển động đàn hồi lò xo dây kéo đèn + bật sáng 4 bóng Edison & 3 gương vòm
      const targetLight = lightsOn ? 1 : 0;
      lightLevel += (targetLight - lightLevel) * 0.09;

      if (isPullingCord) {
        smoothPullDrop += (targetPullDrop - smoothPullDrop) * 0.35;
        pullSpringVel = 0;
      } else {
        // Đàn hồi nảy nhẹ khi thả tay dây đèn
        const force = (0 - smoothPullDrop) * 0.22;
        pullSpringVel = (pullSpringVel + force) * 0.76;
        smoothPullDrop += pullSpringVel;
      }

      lampPullGroups.forEach((pg, idx) => {
        const drop = idx === activePullLampIdx ? Math.max(-0.08, smoothPullDrop) : 0;
        pg.position.y = -0.04 - drop;
        // Lắc nhẹ tự nhiên như dây treo trong phòng
        pg.rotation.z = Math.sin(elapsed * 1.4 + idx * 1.3) * 0.025;
      });

      // Cường độ ánh sáng toàn phòng + 4 bóng Edison + 3 gương Salon LED
      ambientLight.intensity = 0.52 + lightLevel * 0.44;
      keyLight.intensity = 2.25 + lightLevel * 0.7;
      pendantRoomLight.intensity = 1.2 + lightLevel * 9.5;
      mirrorGlowLight.intensity = 1.6 + lightLevel * 7.2;

      pendantBulbMat.emissiveIntensity = 0.45 + lightLevel * 3.35;
      mirrorLedMat.emissiveIntensity = 0.28 + lightLevel * 2.55;
      mirrorGlassMat.emissiveIntensity = 0.06 + lightLevel * 1.05;

      bulbHaloSprites.forEach((sp, idx) => {
        const flicker = 1 + Math.sin(elapsed * 3.2 + idx * 1.7) * 0.04;
        (sp.material as THREE.SpriteMaterial).opacity = (0.12 + lightLevel * 0.78) * flicker;
        sp.scale.setScalar((0.72 + lightLevel * 1.28) * flicker);
      });

      warmFill.position.x = Math.cos(elapsed * 0.6 + s * 3) * 3.4;
      warmFill.position.y = 1.8 + Math.sin(elapsed * 0.8) * 0.8;

      renderer.render(scene, camera);
      rafId = window.requestAnimationFrame(animate);
    };

    computeSectionWeights();
    window.addEventListener("scroll", computeSectionWeights, { passive: true });
    window.addEventListener("resize", onResize, { passive: true });
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointerup", onPointerUp);

    rafId = window.requestAnimationFrame(animate);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      document.body.style.cursor = "";
      window.removeEventListener("scroll", computeSectionWeights);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointerup", onPointerUp);
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === hostEl) {
        hostEl.removeChild(renderer.domElement);
      }
    };
  }, []);

  const { t, tr } = useLanguage();

  // Lấy đánh giá thật 5 sao từ khách (đã duyệt) để thay cho đánh giá mẫu; thiếu thì bù bằng bản mẫu
  const { data: liveReviews } = useQuery({
    queryKey: ["reviews_home"],
    queryFn: () => reviewService.getReviewsByBarberId(undefined, 40),
    staleTime: 5 * 60 * 1000,
  });
  const liveTestimonials = (() => {
    const real = (liveReviews || [])
      .filter((r: any) => Number(r.barberRating) >= 5 && (r.comment || "").trim().length >= 20)
      .slice(0, 3)
      .map((r: any, i: number) => {
        const barber = r.barber?.employee?.user?.fullName;
        return {
          name: maskName(r.customer?.fullName, t("Khách hàng", "Customer")),
          role: barber ? t(`Thợ: ${barber}`, `Barber: ${barber}`) : t("Khách hàng", "Customer"),
          avatar: r.customer?.avatarUrl || TESTIMONIALS[i % TESTIMONIALS.length].avatar,
          quote: String(r.comment).trim().slice(0, 170),
        };
      });
    return [...real, ...TESTIMONIALS.slice(real.length)].slice(0, 3);
  })();

  const scrollToNextSection = () => {
    const nextEl = sectionRefs.current[1];
    if (nextEl) {
      nextEl.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <div ref={pageRef} className="vf-fp-root">
      {/* Không gian 3D phòng Barber Atelier cố định xuyên suốt toàn trang */}
      <div className="vf-fp-canvas-layer" aria-hidden="true">
        {!webglFallback ? (
          <div ref={canvasHostRef} className="vf-3d-canvas-host" />
        ) : (
          <div
            className="vf-3d-fallback-bg"
            style={{ backgroundImage: 'url("/customer/img/slider/2.jpg")' }}
          />
        )}
        <div className="vf-3d-vignette" />
      </div>

      {/* 7 phần nội dung toàn trang trượt mượt bên trong phòng 3D */}
      <div className="vf-fp-content">
        {/* SECTION 1: HERO 3D (Trụ Barber Pole + 2 Kéo cắt & Lược bay quanh) */}
        <section
          ref={(el) => {
            sectionRefs.current[0] = el;
          }}
          className="vf-fp-section vf-fp-hero vf-no-reveal"
        >
          <div className="vf-fp-container vf-fp-align-left">
            <div className="vf-3d-editorial vf-fp-anim is-inview">
              <div className="vf-3d-eyebrow">
                <span className="vf-3d-eyebrow-bar" />
                <span>Vintage Fade Barber</span>
              </div>
              <h1 className="vf-3d-display-title">
                {t("Nghệ Thuật", "The Art of")}
                <br />
                <span className="vf-3d-title-accent">{t("Quý Ông Đích Thực", "The True Gentleman")}</span>
              </h1>
              <p className="vf-3d-lead">
                {t("Không gian barber thủ công giữa lòng Hà Nội — nơi từng đường kéo khẳng định phong thái riêng của bạn.", "A handcrafted barbershop in the heart of Hanoi — where every cut defines your own style.")}
              </p>
              <div className="vf-3d-actions">
                <button
                  type="button"
                  onClick={handleBookingClick}
                  className="vf-3d-primary-btn"
                >
                  <span>{t("Đặt lịch hẹn ngay", "Book an appointment")}</span>
                  <i className="ti-arrow-right" />
                </button>
                <Link to="/services" className="vf-3d-ghost-link">
                  <span>{t("Khám phá dịch vụ", "Explore services")}</span>
                  <i className="ti-arrow-top-right" />
                </Link>
              </div>
            </div>
          </div>

          <button
            type="button"
            className="vf-scroll-cue vf-3d-scroll-cue"
            onClick={scrollToNextSection}
          >
            <span>{t("Cuộn để khám phá", "Scroll to explore")}</span>
            <span className="vf-scroll-cue-line" />
          </button>
        </section>

        {/* SECTION 2: CÂU CHUYỆN THƯƠNG HIỆU (Ghế Barber Da & Đồng cổ điển 3D bên Trái) */}
        <section
          ref={(el) => {
            sectionRefs.current[1] = el;
          }}
          className="vf-fp-section vf-no-reveal"
        >
          <div className="vf-fp-container vf-fp-align-right">
            <div className="vf-3d-editorial vf-fp-anim">
              <div className="vf-3d-eyebrow">
                <span className="vf-3d-eyebrow-bar" />
                <span>{t("Câu chuyện thương hiệu", "Our story")}</span>
              </div>
              <h2 className="vf-3d-display-title vf-3d-display-sub">
                {t("Tỉ Mỉ Trong", "Precision In")}
                <br />
                <span className="vf-3d-title-accent">{t("Từng Đường Kéo", "Every Cut")}</span>
              </h2>
              <p className="vf-3d-lead">
                {t("Vintage Fade Barber kết hợp tinh hoa cắt tóc cổ điển châu Âu cùng kỹ thuật tạo kiểu hiện đại. Mỗi khách hàng đều được phân tích chất tóc, dáng đầu và phong cách sống trước khi bắt đầu.", "Vintage Fade Barber blends classic European barbering with modern styling techniques. Every client is assessed on hair type, head shape and lifestyle before we begin.")}
              </p>

              <ul className="vf-fp-checklist">
                <li>{t("Đội ngũ barber giàu kinh nghiệm, nắm vững mọi kỹ thuật Fade & Taper.", "Experienced barbers who master every Fade & Taper technique.")}</li>
                <li>{t("100% sản phẩm tạo kiểu và dưỡng tóc chính hãng, an toàn cho da đầu.", "100% genuine styling and hair-care products, safe for your scalp.")}</li>
                <li>{t("Không gian riêng tư, thư giãn trọn vẹn cùng quy trình đặt hẹn đúng giờ.", "A private, fully relaxing space with an on-time booking process.")}</li>
              </ul>

              <div className="vf-fp-founder">
                <img
                  src="/customer/img/signature.svg"
                  alt="Chữ ký nhà sáng lập"
                  className="vf-fp-signature"
                />
                <div>
                  <div className="vf-fp-founder-role">{t("Nhà sáng lập · Master Barber", "Founder · Master Barber")}</div>
                  <div className="vf-fp-founder-name">Trần Xuân Dũng</div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 3: DỊCH VỤ NỔI BẬT (Sticky stage — Anh Barber 3D đi bộ dựng từng khung bảng 01 -> 02 -> 03) */}
        <section
          ref={(el) => {
            sectionRefs.current[2] = el;
          }}
          className="vf-fp-service-track vf-no-reveal"
        >
          <div className="vf-fp-sticky-frame">
            <div className="vf-fp-container">
              <div className="vf-fp-center-head vf-fp-anim">
                <div className="vf-3d-eyebrow">
                  <span className="vf-3d-eyebrow-bar" />
                  <span>{t("Dịch vụ nổi bật", "Featured services")}</span>
                </div>
                <h2 className="vf-3d-display-title vf-3d-display-sub">
                  {t("Đường Fade Sắc Nét", "Sharp Fades")}
                  <br />
                  <span className="vf-3d-title-accent">{t("Tạo Kiểu Chuẩn Xu Hướng", "On-Trend Styling")}</span>
                </h2>
              </div>

              <div className="vf-fp-service-grid">
                {CORE_SERVICES.map((svc, idx) => (
                  <div
                    key={svc.num}
                    ref={(el) => {
                      serviceCardRefs.current[idx] = el;
                    }}
                    className="vf-fp-service-card vf-fp-hinge-card"
                  >
                    <div className="vf-fp-service-top">
                      <span className="vf-fp-service-num">{svc.num}</span>
                      <span className="vf-fp-service-time">{tr(svc.duration)}</span>
                    </div>
                    <h3>{tr(svc.title)}</h3>
                    <p>{tr(svc.desc)}</p>
                    <div className="vf-fp-service-foot">
                      <strong>{tr(svc.price)}</strong>
                      <Link to="/services" className="vf-3d-ghost-link">
                        <span>{t("Chi tiết", "Details")}</span>
                        <i className="ti-arrow-top-right" />
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 4: AI STYLIST 3D (Sticky stage — Khách hàng nhảy vào khung ảnh AI rồi quét laser) */}
        <section
          ref={(el) => {
            sectionRefs.current[3] = el;
          }}
          className="vf-fp-ai-track vf-no-reveal"
        >
          <div className="vf-fp-sticky-frame">
            <div className="vf-fp-container vf-fp-align-right">
              <div className="vf-3d-editorial vf-fp-anim">
                <div className="vf-3d-eyebrow">
                  <span className="vf-3d-eyebrow-bar" />
                  <span>{t("Công nghệ AI Stylist", "AI Stylist technology")}</span>
                </div>
                <h2 className="vf-3d-display-title vf-3d-display-sub">
                  {t("Phân Tích Dáng Mặt", "Face Shape Analysis")}
                  <br />
                  <span className="vf-3d-title-accent">{t("Gợi Ý Tóc Chuẩn Gu", "Hairstyle Suggestions")}</span>
                </h2>
                <p className="vf-3d-lead">
                  {t("Tải ảnh chân dung trong 3 giây — hệ thống AI tự động đo tỷ lệ khuôn mặt và đề xuất 9 kiểu tóc phù hợp nhất để bạn chọn trước khi đến tiệm.", "Upload a portrait in 3 seconds — our AI measures your facial proportions and suggests the 9 hairstyles that suit you best before you visit.")}
                </p>

                <div className="vf-3d-stat-strip">
                  <div className="vf-3d-stat-item">
                    <strong>06</strong>
                    <span>{t("Dáng mặt", "Face shapes")}</span>
                  </div>
                  <div className="vf-3d-stat-sep" />
                  <div className="vf-3d-stat-item">
                    <strong>09</strong>
                    <span>{t("Kiểu tóc gợi ý", "Suggested styles")}</span>
                  </div>
                  <div className="vf-3d-stat-sep" />
                  <div className="vf-3d-stat-item">
                    <strong>3s</strong>
                    <span>{t("Phân tích tức thì", "Instant analysis")}</span>
                  </div>
                </div>

                <div className="vf-3d-actions">
                  <Link to="/ai-stylist" className="vf-3d-primary-btn">
                    <span>{t("Thử AI tư vấn tóc", "Try the AI Hair Advisor")}</span>
                    <i className="ti-arrow-right" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 5: BẢNG GIÁ MINH BẠCH (Sticky chậm — Lễ tân đi từ trái sang phải dựng từng cột giá) */}
        <section
          ref={(el) => {
            sectionRefs.current[4] = el;
          }}
          className="vf-fp-pricing-track vf-no-reveal"
        >
          <div className="vf-fp-sticky-frame">
            <div className="vf-fp-container">
              <div className="vf-fp-center-head vf-fp-anim">
                <div className="vf-3d-eyebrow">
                  <span className="vf-3d-eyebrow-bar" />
                  <span>{t("Bảng giá niêm yết", "Price list")}</span>
                </div>
                <h2 className="vf-3d-display-title vf-3d-display-sub">
                  {t("Giá Dịch Vụ", "Service Prices")} <span className="vf-3d-title-accent">{t("Minh Bạch", "Made Transparent")}</span>
                </h2>
              </div>

              <div ref={pricingBoardRef} className="vf-fp-pricing-grid">
                <div
                  ref={(el) => {
                    pricingColRefs.current[0] = el;
                  }}
                  className="vf-fp-pricing-col vf-fp-hinge-card"
                >
                  {PRICING_LEFT.map((item) => (
                    <div key={item.title} className="vf-fp-price-row">
                      <div className="vf-fp-price-head">
                        <span className="vf-fp-price-title">{tr(item.title)}</span>
                        <span className="vf-fp-price-dots" />
                        <span className="vf-fp-price-val">{item.price}</span>
                      </div>
                      <p className="vf-fp-price-desc">{tr(item.desc)}</p>
                    </div>
                  ))}
                </div>
                <div
                  ref={(el) => {
                    pricingColRefs.current[1] = el;
                  }}
                  className="vf-fp-pricing-col vf-fp-hinge-card"
                >
                  {PRICING_RIGHT.map((item) => (
                    <div key={item.title} className="vf-fp-price-row">
                      <div className="vf-fp-price-head">
                        <span className="vf-fp-price-title">{tr(item.title)}</span>
                        <span className="vf-fp-price-dots" />
                        <span className="vf-fp-price-val">{item.price}</span>
                      </div>
                      <p className="vf-fp-price-desc">{tr(item.desc)}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="vf-fp-center-actions vf-fp-anim">
                <Link to="/pricing" className="vf-3d-ghost-link">
                  <span>{t("Xem toàn bộ bảng giá & combo", "View full price list & combos")}</span>
                  <i className="ti-arrow-top-right" />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 6: ĐỘI NGŨ MASTER BARBER (Sticky chậm — Master Director nhấp kéo dựng từng thẻ 1 -> 4) */}
        <section
          ref={(el) => {
            sectionRefs.current[5] = el;
          }}
          className="vf-fp-masters-track vf-no-reveal"
        >
          <div className="vf-fp-sticky-frame">
            <div className="vf-fp-container vf-fp-align-left">
              <div className="vf-3d-editorial vf-fp-anim">
                <div className="vf-3d-eyebrow">
                  <span className="vf-3d-eyebrow-bar" />
                  <span>{t("Đội ngũ nghệ nhân", "Our artisans")}</span>
                </div>
                <h2 className="vf-3d-display-title vf-3d-display-sub">
                  Master Barber
                  <br />
                  <span className="vf-3d-title-accent">{t("Tạo Mẫu Hàng Đầu", "Top Hair Stylists")}</span>
                </h2>
                <p className="vf-3d-lead">
                  {t("Chọn đích danh người thợ hiểu mái tóc bạn nhất, xem lịch trống theo thời gian thực và giữ chỗ mượt mà chỉ trong 30 giây.", "Choose the barber who knows your hair best, see real-time availability and reserve your spot in just 30 seconds.")}
                </p>

                <div className="vf-3d-roster-line">
                  {MASTER_BARBERS.map((b, bIdx) => (
                    <span key={b.name}>
                      {bIdx > 0 && <em className="vf-3d-dot-sep">·</em>}
                      {b.name}
                    </span>
                  ))}
                </div>

                <div className="vf-3d-actions">
                  <button
                    type="button"
                    onClick={handleBookingClick}
                    className="vf-3d-primary-btn"
                  >
                    <span>{t("Chọn thợ & Đặt lịch", "Choose barber & Book")}</span>
                    <i className="ti-arrow-right" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 7: ĐÁNH GIÁ KHÁCH HÀNG & FINALE (Sticky chậm — Khách hài lòng đi qua dựng từng bảng 1 -> 2 -> 3) */}
        <section
          ref={(el) => {
            sectionRefs.current[6] = el;
          }}
          className="vf-fp-finale-track vf-no-reveal"
        >
          <div className="vf-fp-sticky-frame">
            <div className="vf-fp-container">
              <div className="vf-fp-center-head vf-fp-anim">
                <div className="vf-3d-eyebrow">
                  <span className="vf-3d-eyebrow-bar" />
                  <span>{t("Khách hàng nói gì", "What clients say")}</span>
                </div>
                <h2 className="vf-3d-display-title vf-3d-display-sub">
                  {t("Trải Nghiệm", "Experience")} <span className="vf-3d-title-accent">{t("Được Khẳng Định", "Proven")}</span>
                </h2>
              </div>

              <div className="vf-fp-review-grid">
                {liveTestimonials.map((t, idx) => (
                  <div
                    key={t.name}
                    ref={(el) => {
                      reviewCardRefs.current[idx] = el;
                    }}
                    className="vf-fp-review-card vf-fp-hinge-card"
                  >
                    <div className="vf-fp-stars">★★★★★</div>
                    <p className="vf-fp-review-quote">“{tr(t.quote)}”</p>
                    <div className="vf-fp-review-author">
                      <img src={t.avatar} alt={t.name} />
                      <div>
                        <strong>{t.name}</strong>
                        <span>{tr(t.role)}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div ref={closingCtaRef} className="vf-fp-closing-cta">
                <h3>{t("Sẵn sàng nâng tầm diện mạo cùng Vintage Fade?", "Ready to elevate your look with Vintage Fade?")}</h3>
                <div className="vf-fp-center-actions">
                  <button
                    type="button"
                    onClick={handleBookingClick}
                    className="vf-3d-primary-btn"
                  >
                    <span>{t("Đặt lịch hẹn ngay", "Book an appointment")}</span>
                    <i className="ti-arrow-right" />
                  </button>
                  <Link to="/contact" className="vf-3d-ghost-link">
                    <span>{t("Liên hệ cơ sở", "Contact the shop")}</span>
                    <i className="ti-arrow-top-right" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
