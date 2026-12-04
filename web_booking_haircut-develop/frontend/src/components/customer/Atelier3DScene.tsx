import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { tl } from "../../contexts/LanguageContext";

export type AtelierSceneVariant =
  | "about"
  | "services"
  | "pricing"
  | "contact"
  | "booking"
  | "ai";

interface Atelier3DSceneProps {
  variant: AtelierSceneVariant;
  isBusy?: boolean;
}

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

// Hào quang ánh sáng vàng ấm quanh bóng đèn Edison khi bật sáng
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

  ctx.strokeStyle = "rgba(255, 228, 172, 0.9)";
  ctx.lineWidth = 10;
  ctx.strokeRect(12, 12, 232, 360);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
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

// Nhãn nắp hộp sáp Vintage Fade Pomade 3D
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
  ctx.fillText("EST. 2006 · HANOI", 256, 178);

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

// Giao diện khung AI Face-Scan 3D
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

  ctx.fillStyle = "rgba(18, 12, 8, 0.84)";
  ctx.fillRect(36, 36, 440, 44);
  ctx.strokeStyle = "rgba(223, 192, 143, 0.55)";
  ctx.lineWidth = 2;
  ctx.strokeRect(36, 36, 440, 44);
  ctx.fillStyle = "#f2d29a";
  ctx.font = "600 17px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("VINTAGE FADE · AI FACE SCANNER", 256, 64);

  ctx.fillStyle = "rgba(16, 11, 7, 0.9)";
  ctx.fillRect(36, 594, 440, 128);
  ctx.strokeStyle = "rgba(223, 192, 143, 0.52)";
  ctx.strokeRect(36, 594, 440, 128);

  ctx.textAlign = "left";
  ctx.fillStyle = "#dfc08f";
  ctx.font = "600 15px system-ui, -apple-system, sans-serif";
  ctx.fillText(tl("GEMINI VISION 3D · CHUẨN TỶ LỆ MẶT", "GEMINI VISION 3D · FACIAL PROPORTION ANALYSIS"), 56, 632);

  ctx.fillStyle = "#ffffff";
  ctx.font = "700 25px Georgia, serif";
  ctx.fillText("Side Part 7/3 · Low Taper Fade", 56, 672);

  ctx.fillStyle = "rgba(255,255,255,0.68)";
  ctx.font = "400 15px system-ui, -apple-system, sans-serif";
  ctx.fillText(tl("Phân tích tự động & gợi ý kiểu tóc phù hợp", "Automatic analysis & matching hairstyle suggestions"), 56, 704);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// Mặt đồng hồ lịch hẹn cổ điển cho trang Đặt lịch
function createClockDialTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;

  const grad = ctx.createRadialGradient(256, 256, 18, 256, 256, 252);
  grad.addColorStop(0, "#241911");
  grad.addColorStop(0.76, "#150e09");
  grad.addColorStop(1, "#0d0805");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  ctx.strokeStyle = "#dfc08f";
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(256, 256, 232, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = "rgba(223, 192, 143, 0.32)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(256, 256, 206, 0, Math.PI * 2);
  ctx.stroke();

  const romans = ["XII", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI"];
  ctx.fillStyle = "#f2d6a2";
  ctx.font = "700 28px Georgia, serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
    ctx.fillText(romans[i], 256 + Math.cos(a) * 172, 256 + Math.sin(a) * 172);
  }

  ctx.fillStyle = "#dfc08f";
  ctx.font = "600 16px system-ui, sans-serif";
  ctx.fillText("VINTAGE FADE", 256, 182);
  ctx.fillStyle = "rgba(255,255,255,0.6)";
  ctx.font = "500 13px system-ui, sans-serif";
  ctx.fillText("BARBER SHOP · HANOI", 256, 336);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// Bệ la bàn địa chỉ 125 Cầu Giấy, Hà Nội cho trang Liên hệ
function createCompassDiscTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;

  const grad = ctx.createRadialGradient(256, 256, 20, 256, 256, 252);
  grad.addColorStop(0, "#261a11");
  grad.addColorStop(0.8, "#140d08");
  grad.addColorStop(1, "#0b0705");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  ctx.strokeStyle = "#dfc08f";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(256, 256, 232, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = "rgba(223, 192, 143, 0.35)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(256, 256, 178, 0, Math.PI * 2);
  ctx.stroke();

  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    const r0 = i % 3 === 0 ? 198 : 210;
    ctx.strokeStyle = i % 9 === 0 ? "#f4d399" : "rgba(223, 192, 143, 0.4)";
    ctx.lineWidth = i % 9 === 0 ? 4 : 2;
    ctx.beginPath();
    ctx.moveTo(256 + Math.cos(a) * r0, 256 + Math.sin(a) * r0);
    ctx.lineTo(256 + Math.cos(a) * 224, 256 + Math.sin(a) * 224);
    ctx.stroke();
  }

  ctx.fillStyle = "#f2d29a";
  ctx.font = "700 24px Georgia, serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("N", 256, 110);
  ctx.fillText("S", 256, 404);
  ctx.fillText("E", 404, 256);
  ctx.fillText("W", 110, 256);

  ctx.fillStyle = "#ffffff";
  ctx.font = "700 20px system-ui, sans-serif";
  ctx.fillText(tl("125 CẦU GIẤY", "125 CAU GIAY"), 256, 240);
  ctx.fillStyle = "#dfc08f";
  ctx.font = "600 15px system-ui, sans-serif";
  ctx.fillText(tl("HÀ NỘI · VIỆT NAM", "HANOI · VIETNAM"), 256, 272);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export default function Atelier3DScene({ variant, isBusy = false }: Atelier3DSceneProps) {
  const canvasHostRef = useRef<HTMLDivElement>(null);
  const isBusyRef = useRef(isBusy);
  const [webglFallback, setWebglFallback] = useState(false);

  useEffect(() => {
    isBusyRef.current = isBusy;
  }, [isBusy]);

  useEffect(() => {
    const hostEl = canvasHostRef.current;
    if (!hostEl) return;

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

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x160f09);
    scene.fog = new THREE.FogExp2(0x160f09, 0.052);

    const envTexture = trackDisp(createStudioEnvTexture(renderer));
    scene.environment = envTexture;

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 65);
    camera.position.set(0, 0.18, 7.0);

    // Hệ thống ánh sáng nội thất tiệm Barber ấm áp (bừng sáng đồng bộ khi kéo dây đèn Edison)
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

    // Vật liệu PBR chủ đạo đồng bộ 100% với trang chủ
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
    const skinMat = trackDisp(
      new THREE.MeshStandardMaterial({ color: 0xe3b18e, roughness: 0.54, metalness: 0.03 })
    );
    const hairMat = trackDisp(
      new THREE.MeshStandardMaterial({ color: 0x1b130d, roughness: 0.42, metalness: 0.1 })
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
      new THREE.MeshStandardMaterial({ color: 0x24201d, roughness: 0.78, metalness: 0.04 })
    );
    const collarWhiteMat = trackDisp(
      new THREE.MeshStandardMaterial({ color: 0xf4eee4, roughness: 0.68, metalness: 0.02 })
    );
    const shoeLeatherMat = trackDisp(
      new THREE.MeshStandardMaterial({ color: 0x2b170d, roughness: 0.24, metalness: 0.18 })
    );
    const eyeDarkMat = trackDisp(
      new THREE.MeshStandardMaterial({ color: 0x120d0a, roughness: 0.14, metalness: 0.2 })
    );
    const smileMat = trackDisp(
      new THREE.MeshStandardMaterial({ color: 0x8b4f39, roughness: 0.55 })
    );
    const handMirrorGlassMat = trackDisp(
      new THREE.MeshStandardMaterial({
        color: 0xf7fbff,
        metalness: 0.98,
        roughness: 0.04,
        envMapIntensity: 2.0,
      })
    );

    // =========================================================================
    // KIẾN TRÚC PHÒNG BARBERSHOP ATELIER 3D (SÀN MARBLE, VÁCH GỖ, 3 GƯƠNG, 4 ĐÈN)
    // =========================================================================
    const roomGroup = new THREE.Group();
    scene.add(roomGroup);

    const floorTex = trackDisp(createBarberFloorTexture());
    const floorMesh = new THREE.Mesh(
      trackDisp(new THREE.PlaneGeometry(34, 24)),
      trackDisp(
        new THREE.MeshStandardMaterial({
          map: floorTex,
          metalness: 0.26,
          roughness: 0.24,
          envMapIntensity: 1.1,
        })
      )
    );
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.set(0, -2.42, -1.5);
    roomGroup.add(floorMesh);

    const wallTex = trackDisp(createWalnutWallTexture());
    const backWall = new THREE.Mesh(
      trackDisp(new THREE.PlaneGeometry(34, 14)),
      trackDisp(
        new THREE.MeshStandardMaterial({
          map: wallTex,
          metalness: 0.1,
          roughness: 0.56,
        })
      )
    );
    backWall.position.set(0, 2.2, -5.8);
    roomGroup.add(backWall);

    const baseboard = new THREE.Mesh(
      trackDisp(new THREE.BoxGeometry(34, 0.35, 0.18)),
      darkWalnutMat
    );
    baseboard.position.set(0, -2.24, -5.7);
    roomGroup.add(baseboard);

    const trimLine = new THREE.Mesh(
      trackDisp(new THREE.BoxGeometry(34, 0.045, 0.22)),
      brassMat
    );
    trimLine.position.set(0, -2.06, -5.68);
    roomGroup.add(trimLine);

    // 3 Gương vòm Salon phát sáng đồng bộ với dàn đèn Edison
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

      const glowFrame = new THREE.Mesh(mirrorBackGeo, mirrorLedMat);
      glowFrame.scale.set(1.06, 1.04, 0.5);
      glowFrame.position.z = -0.025;
      alcove.add(glowFrame);

      alcove.add(new THREE.Mesh(mirrorBackGeo, brassMat));

      const glass = new THREE.Mesh(mirrorGlassGeo, mirrorGlassMat);
      glass.position.z = 0.045;
      alcove.add(glass);

      const arch = new THREE.Mesh(archTrimGeo, brassMat);
      arch.position.set(0, 1.64, 0.03);
      alcove.add(arch);

      const archLed = new THREE.Mesh(archLedGeo, mirrorLedMat);
      archLed.position.set(0, 1.64, 0.048);
      alcove.add(archLed);

      const shelf = new THREE.Mesh(shelfGeo, darkWalnutMat);
      shelf.position.set(0, -1.85, 0.28);
      alcove.add(shelf);

      roomGroup.add(alcove);
    });

    // 4 Đèn thả trần Edison dây dài + dây kéo công tắc đồng tương tác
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

      const hitMesh = new THREE.Mesh(pullHitGeo, pullHitMat);
      hitMesh.position.set(0.08, -0.55, 0);
      hitMesh.userData.lampIndex = idx;
      lamp.add(hitMesh);
      pullHitTargets.push(hitMesh);

      roomGroup.add(lamp);
    });

    // =========================================================================
    // HÀM DỰNG DỤNG CỤ & NHÂN VẬT 3D CAO CẤP (DÙNG CHUNG THEO TỪNG VARIANT)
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
    const pinkyTangGeo = trackDisp(
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(-0.98, 0.28, 0),
          new THREE.Vector3(-1.14, 0.37, 0),
          new THREE.Vector3(-1.26, 0.32, 0),
        ]),
        12,
        0.022,
        8,
        false
      )
    );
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

    const buildBarberPole = () => {
      const group = new THREE.Group();
      const poleTexture = trackDisp(createBarberPoleTexture());
      const innerPole = new THREE.Mesh(
        trackDisp(new THREE.CylinderGeometry(0.45, 0.45, 2.52, 48, 1, true)),
        trackDisp(
          new THREE.MeshStandardMaterial({
            map: poleTexture,
            metalness: 0.12,
            roughness: 0.22,
            envMapIntensity: 0.95,
          })
        )
      );
      group.add(innerPole);

      const glassMesh = new THREE.Mesh(
        trackDisp(new THREE.CylinderGeometry(0.56, 0.56, 2.56, 48, 1, true)),
        trackDisp(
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
        )
      );
      group.add(glassMesh);

      const capGeo = trackDisp(
        new THREE.LatheGeometry(
          [
            new THREE.Vector2(0.0, 0.0),
            new THREE.Vector2(0.65, 0.0),
            new THREE.Vector2(0.67, 0.08),
            new THREE.Vector2(0.58, 0.15),
            new THREE.Vector2(0.62, 0.21),
            new THREE.Vector2(0.46, 0.32),
            new THREE.Vector2(0.3, 0.45),
            new THREE.Vector2(0.14, 0.52),
            new THREE.Vector2(0.0, 0.56),
          ],
          40
        )
      );
      const topCap = new THREE.Mesh(capGeo, brassMat);
      topCap.position.y = 1.26;
      group.add(topCap);

      const bottomCap = new THREE.Mesh(capGeo, brassMat);
      bottomCap.rotation.x = Math.PI;
      bottomCap.position.y = -1.26;
      group.add(bottomCap);

      const crown = new THREE.Mesh(
        trackDisp(new THREE.SphereGeometry(0.22, 32, 24)),
        edisonBulbMat
      );
      crown.position.y = 1.94;
      group.add(crown);

      const pedestal = new THREE.Mesh(
        trackDisp(new THREE.CylinderGeometry(0.76, 0.92, 0.28, 36)),
        darkMarbleMat
      );
      pedestal.position.y = -1.92;
      group.add(pedestal);

      const pedestalRim = new THREE.Mesh(
        trackDisp(new THREE.TorusGeometry(0.82, 0.026, 14, 48)),
        brassMat
      );
      pedestalRim.rotation.x = Math.PI / 2;
      pedestalRim.position.y = -1.8;
      group.add(pedestalRim);

      const collarGeo = trackDisp(new THREE.TorusGeometry(0.57, 0.025, 14, 48));
      const topCollar = new THREE.Mesh(collarGeo, warmLedMat);
      topCollar.rotation.x = Math.PI / 2;
      topCollar.position.y = 1.26;
      group.add(topCollar);

      const botCollar = new THREE.Mesh(collarGeo, warmLedMat);
      botCollar.rotation.x = Math.PI / 2;
      botCollar.position.y = -1.26;
      group.add(botCollar);

      return { group, innerPole, poleTexture };
    };

    const earGeo = trackDisp(new THREE.SphereGeometry(0.048, 12, 12));
    const eyeGeo = trackDisp(new THREE.SphereGeometry(0.021, 12, 12));
    const glintGeo = trackDisp(new THREE.SphereGeometry(0.0065, 8, 8));
    const browGeo = trackDisp(new THREE.BoxGeometry(0.068, 0.015, 0.018));

    const buildBarberChair = (withClient: boolean) => {
      const chairGroup = new THREE.Group();

      const chairBase = new THREE.Mesh(
        trackDisp(new THREE.CylinderGeometry(0.92, 1.04, 0.14, 40)),
        chromeSteelMat
      );
      chairBase.position.y = -1.68;
      chairGroup.add(chairBase);

      const chairBaseTrim = new THREE.Mesh(
        trackDisp(new THREE.TorusGeometry(0.98, 0.03, 12, 48)),
        brassMat
      );
      chairBaseTrim.rotation.x = Math.PI / 2;
      chairBaseTrim.position.y = -1.61;
      chairGroup.add(chairBaseTrim);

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

      backrestGroup.add(
        new THREE.Mesh(
          trackDisp(new THREE.BoxGeometry(1.22, 1.28, 0.22)),
          cognacLeatherMat
        )
      );

      const bolsterGeo = trackDisp(new THREE.CylinderGeometry(0.095, 0.095, 1.16, 16));
      [-0.4, -0.14, 0.12, 0.38].forEach((by) => {
        const bolster = new THREE.Mesh(bolsterGeo, cognacLeatherMat);
        bolster.rotation.z = Math.PI / 2;
        bolster.position.set(0, by, 0.09);
        backrestGroup.add(bolster);
      });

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

      const armFrameGeo = trackDisp(
        new THREE.TubeGeometry(
          new THREE.CatmullRomCurve3([
            new THREE.Vector3(0, -0.64, 0.54),
            new THREE.Vector3(0, -0.02, 0.56),
            new THREE.Vector3(0, 0.02, -0.48),
          ]),
          20,
          0.042,
          10,
          false
        )
      );
      const armPadGeo = trackDisp(new THREE.BoxGeometry(0.15, 0.09, 0.92));
      [-0.72, 0.72].forEach((ax) => {
        const armFrame = new THREE.Mesh(armFrameGeo, brassMat);
        armFrame.position.x = ax;
        chairGroup.add(armFrame);
        const armPad = new THREE.Mesh(armPadGeo, cognacLeatherMat);
        armPad.position.set(ax, 0.06, 0.04);
        chairGroup.add(armPad);
      });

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

      let clientHeadPivot: THREE.Group | null = null;
      let clientRightArmPivot: THREE.Group | null = null;
      let clientLeftArmPivot: THREE.Group | null = null;

      if (withClient) {
        const clientGroup = new THREE.Group();
        clientGroup.position.set(0, 0, 0.14);
        chairGroup.add(clientGroup);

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

        const capeGeo = trackDisp(
          new THREE.LatheGeometry(
            [
              new THREE.Vector2(0.48, -0.47),
              new THREE.Vector2(0.52, -0.44),
              new THREE.Vector2(0.49, -0.22),
              new THREE.Vector2(0.44, 0.02),
              new THREE.Vector2(0.41, 0.22),
              new THREE.Vector2(0.36, 0.33),
              new THREE.Vector2(0.24, 0.39),
              new THREE.Vector2(0.13, 0.41),
            ],
            36
          )
        );
        const capeMesh = new THREE.Mesh(capeGeo, capeMat);
        capeMesh.scale.set(1.06, 1.0, 0.86);
        capeMesh.position.set(0, 0.13, 0.02);
        capeMesh.rotation.x = -0.06;
        clientGroup.add(capeMesh);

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

        clientHeadPivot = new THREE.Group();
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

        [-0.21, 0.21].forEach((ex) => {
          const ear = new THREE.Mesh(earGeo, skinMat);
          ear.scale.set(0.48, 1.12, 0.78);
          ear.position.set(ex, 0.27, 0.0);
          clientHeadPivot!.add(ear);
        });

        const nose = new THREE.Mesh(
          trackDisp(new THREE.CapsuleGeometry(0.021, 0.046, 6, 10)),
          skinMat
        );
        nose.position.set(0, 0.26, 0.246);
        nose.rotation.x = 0.2;
        clientHeadPivot.add(nose);

        [-0.076, 0.076].forEach((ex) => {
          const eye = new THREE.Mesh(eyeGeo, eyeDarkMat);
          eye.position.set(ex, 0.302, 0.226);
          clientHeadPivot!.add(eye);

          const glint = new THREE.Mesh(glintGeo, collarWhiteMat);
          glint.position.set(ex + 0.006, 0.309, 0.244);
          clientHeadPivot!.add(glint);

          const brow = new THREE.Mesh(browGeo, hairMat);
          brow.position.set(ex, 0.348, 0.228);
          brow.rotation.z = ex < 0 ? 0.06 : -0.06;
          clientHeadPivot!.add(brow);
        });

        const smileArc = new THREE.Mesh(
          trackDisp(new THREE.TorusGeometry(0.044, 0.0075, 8, 18, Math.PI * 0.78)),
          smileMat
        );
        smileArc.position.set(0, 0.214, 0.233);
        smileArc.rotation.z = Math.PI * 1.11;
        clientHeadPivot.add(smileArc);

        const hairBackCap = new THREE.Mesh(
          trackDisp(
            new THREE.SphereGeometry(0.248, 28, 24, 0, Math.PI * 2, 0, Math.PI * 0.56)
          ),
          hairMat
        );
        hairBackCap.scale.set(0.92, 1.04, 0.98);
        hairBackCap.position.set(0, 0.295, -0.004);
        hairBackCap.rotation.x = -0.3;
        clientHeadPivot.add(hairBackCap);

        const pompMesh = new THREE.Mesh(
          trackDisp(
            new THREE.TubeGeometry(
              new THREE.CatmullRomCurve3([
                new THREE.Vector3(-0.015, 0.435, 0.175),
                new THREE.Vector3(0.015, 0.515, 0.07),
                new THREE.Vector3(0.01, 0.51, -0.06),
                new THREE.Vector3(0.0, 0.45, -0.17),
              ]),
              24,
              0.088,
              16,
              false
            )
          ),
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

        const shoulderCapGeo = trackDisp(new THREE.SphereGeometry(0.095, 14, 14));
        const cuffGeo = trackDisp(new THREE.TorusGeometry(0.068, 0.013, 10, 20));
        const handGeo = trackDisp(new THREE.SphereGeometry(0.068, 14, 14));

        clientRightArmPivot = new THREE.Group();
        clientRightArmPivot.position.set(0.35, 0.41, 0.0);
        clientGroup.add(clientRightArmPivot);
        clientRightArmPivot.add(new THREE.Mesh(shoulderCapGeo, capeMat));
        clientRightArmPivot.add(
          new THREE.Mesh(
            trackDisp(
              new THREE.TubeGeometry(
                new THREE.CatmullRomCurve3([
                  new THREE.Vector3(0, 0, 0),
                  new THREE.Vector3(0.24, -0.18, 0.2),
                  new THREE.Vector3(0.08, 0.14, 0.53),
                ]),
                22,
                0.072,
                12,
                false
              )
            ),
            capeMat
          )
        );
        const rightCuff = new THREE.Mesh(cuffGeo, brassMat);
        rightCuff.position.set(0.1, 0.09, 0.48);
        rightCuff.rotation.set(0.75, 0.28, 0);
        clientRightArmPivot.add(rightCuff);
        const rightHand = new THREE.Mesh(handGeo, skinMat);
        rightHand.position.set(0.08, 0.16, 0.55);
        clientRightArmPivot.add(rightHand);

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

        const hmGlass = new THREE.Mesh(
          trackDisp(new THREE.CircleGeometry(0.182, 32)),
          handMirrorGlassMat
        );
        hmGlass.scale.set(0.84, 1.08, 1);
        hmGlass.rotation.y = Math.PI;
        hmGlass.position.z = -0.008;
        mirrorHead.add(hmGlass);

        clientLeftArmPivot = new THREE.Group();
        clientLeftArmPivot.position.set(-0.35, 0.41, 0.0);
        clientGroup.add(clientLeftArmPivot);
        clientLeftArmPivot.add(new THREE.Mesh(shoulderCapGeo, capeMat));
        clientLeftArmPivot.add(
          new THREE.Mesh(
            trackDisp(
              new THREE.TubeGeometry(
                new THREE.CatmullRomCurve3([
                  new THREE.Vector3(0, 0, 0),
                  new THREE.Vector3(-0.33, -0.22, 0.02),
                  new THREE.Vector3(-0.36, -0.23, 0.44),
                ]),
                22,
                0.072,
                12,
                false
              )
            ),
            capeMat
          )
        );
        const leftCuff = new THREE.Mesh(cuffGeo, brassMat);
        leftCuff.position.set(-0.36, -0.23, 0.42);
        clientLeftArmPivot.add(leftCuff);
        const leftHand = new THREE.Mesh(handGeo, skinMat);
        leftHand.position.set(-0.36, -0.23, 0.49);
        clientLeftArmPivot.add(leftHand);
      }

      return { chairGroup, clientHeadPivot, clientRightArmPivot, clientLeftArmPivot };
    };

    const sharedLegGeo = trackDisp(new THREE.CapsuleGeometry(0.084, 0.66, 8, 16));
    const sharedBootGeo = trackDisp(new THREE.CapsuleGeometry(0.072, 0.16, 8, 14));
    const sharedTorsoGeo = trackDisp(
      new THREE.LatheGeometry(
        [
          new THREE.Vector2(0.0, 0.0),
          new THREE.Vector2(0.22, 0.02),
          new THREE.Vector2(0.21, 0.24),
          new THREE.Vector2(0.28, 0.52),
          new THREE.Vector2(0.29, 0.63),
          new THREE.Vector2(0.16, 0.69),
          new THREE.Vector2(0.11, 0.71),
        ],
        28
      )
    );
    const sharedNeckGeo = trackDisp(new THREE.CylinderGeometry(0.082, 0.098, 0.16, 16));
    const sharedSkullGeo = trackDisp(new THREE.SphereGeometry(0.215, 28, 24));
    const sharedNoseGeo = trackDisp(new THREE.CapsuleGeometry(0.019, 0.04, 6, 10));
    const sharedSmileGeo = trackDisp(
      new THREE.TorusGeometry(0.038, 0.0065, 8, 16, Math.PI * 0.78)
    );
    const sharedMustacheGeo = trackDisp(new THREE.CapsuleGeometry(0.014, 0.048, 6, 10));
    const sharedHairBackGeo = trackDisp(
      new THREE.SphereGeometry(0.224, 26, 22, 0, Math.PI * 2, 0, Math.PI * 0.56)
    );
    const sharedPompGeo = trackDisp(
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(-0.012, 0.395, 0.155),
          new THREE.Vector3(0.015, 0.468, 0.06),
          new THREE.Vector3(0.008, 0.462, -0.055),
          new THREE.Vector3(0.0, 0.405, -0.155),
        ]),
        20,
        0.08,
        14,
        false
      )
    );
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
      outfit: "apron" | "streetwear" | "blazer" | "vest";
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

      const body = new THREE.Group();
      body.position.y = 0.9;
      root.add(body);

      const torsoMesh = new THREE.Mesh(sharedTorsoGeo, pShirtMat);
      torsoMesh.scale.set(1.04, 1.0, 0.8);
      body.add(torsoMesh);

      if (cfg.outfit === "apron") {
        const apronMat = trackDisp(
          new THREE.MeshStandardMaterial({ color: 0x5c2916, roughness: 0.44, metalness: 0.12 })
        );
        const apron = new THREE.Mesh(
          trackDisp(
            new THREE.CylinderGeometry(
              0.24,
              0.26,
              0.74,
              24,
              1,
              true,
              -Math.PI * 0.42,
              Math.PI * 0.84
            )
          ),
          apronMat
        );
        apron.scale.set(1.08, 1.0, 0.88);
        apron.position.set(0, 0.2, 0.02);
        body.add(apron);

        const belt = new THREE.Mesh(
          trackDisp(new THREE.TorusGeometry(0.24, 0.018, 10, 28)),
          brassMat
        );
        belt.rotation.x = Math.PI / 2;
        belt.scale.set(1.06, 0.86, 1);
        belt.position.y = 0.15;
        body.add(belt);

        const bowGeo = trackDisp(new THREE.ConeGeometry(0.036, 0.075, 10));
        [-1, 1].forEach((dir) => {
          const bow = new THREE.Mesh(bowGeo, eyeDarkMat);
          bow.rotation.z = (Math.PI / 2) * dir;
          bow.position.set(0.042 * dir, 0.68, 0.145);
          body.add(bow);
        });
      } else if (cfg.outfit === "streetwear") {
        const hoodCollar = new THREE.Mesh(
          trackDisp(new THREE.TorusGeometry(0.175, 0.045, 10, 24)),
          collarWhiteMat
        );
        hoodCollar.rotation.x = Math.PI / 2 - 0.15;
        hoodCollar.position.set(0, 0.67, -0.02);
        body.add(hoodCollar);

        const zipper = new THREE.Mesh(
          trackDisp(new THREE.BoxGeometry(0.024, 0.58, 0.03)),
          brassMat
        );
        zipper.position.set(0, 0.34, 0.22);
        body.add(zipper);
      } else if (cfg.outfit === "blazer") {
        const shirtV = new THREE.Mesh(
          trackDisp(new THREE.ConeGeometry(0.11, 0.32, 4)),
          collarWhiteMat
        );
        shirtV.rotation.x = Math.PI;
        shirtV.scale.set(1, 1, 0.35);
        shirtV.position.set(0, 0.54, 0.185);
        body.add(shirtV);

        const tie = new THREE.Mesh(
          trackDisp(new THREE.BoxGeometry(0.055, 0.36, 0.028)),
          brassMat
        );
        tie.position.set(0, 0.44, 0.22);
        body.add(tie);
      } else if (cfg.outfit === "vest") {
        [0.44, 0.31, 0.18].forEach((by) => {
          const btn = new THREE.Mesh(
            trackDisp(new THREE.SphereGeometry(0.018, 10, 10)),
            brassMat
          );
          btn.position.set(0, by, 0.228);
          body.add(btn);
        });
      }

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

    // =========================================================================
    // DỰNG TỔ HỢP 3D ĐỘC BẢN CHO TỪNG TRANG CON
    // =========================================================================
    const stageRig = new THREE.Group();
    scene.add(stageRig);

    let updateVariant: (elapsed: number, scrollP: number, isCompact: boolean) => void = () => {};

    if (variant === "about") {
      // GIỚI THIỆU: Ghế Barber Da Bò & Quý ông ngồi cầm gương soi tóc + 2 kéo vàng bay phía sau
      const { chairGroup, clientHeadPivot, clientRightArmPivot, clientLeftArmPivot } =
        buildBarberChair(true);
      stageRig.add(chairGroup);

      const accentArc = new THREE.Group();
      const accentShears = buildBarberScissors(0.68);
      accentShears.root.position.set(1.55, 0.65, -0.4);
      accentShears.root.rotation.set(0.18, -0.35, 0.65);
      accentArc.add(accentShears.root);
      stageRig.add(accentArc);

      updateVariant = (elapsed, scrollP, isCompact) => {
        chairGroup.position.set(
          isCompact ? 0 : 1.98 - scrollP * 0.45,
          (isCompact ? 0.32 : -0.16) - scrollP * 0.22,
          0.35 - scrollP * 1.1
        );
        chairGroup.scale.setScalar((isCompact ? 0.62 : 0.88) * (1 - scrollP * 0.12));
        chairGroup.rotation.y = -0.38 + Math.sin(elapsed * 0.48) * 0.34 - scrollP * 0.55;

        if (clientHeadPivot) {
          clientHeadPivot.rotation.y = 0.24 + Math.sin(elapsed * 1.1) * 0.28;
          clientHeadPivot.rotation.x = 0.03 + Math.sin(elapsed * 0.85) * 0.05;
        }
        if (clientRightArmPivot) {
          clientRightArmPivot.rotation.x = Math.sin(elapsed * 1.1) * 0.055;
          clientRightArmPivot.rotation.y = Math.sin(elapsed * 0.85) * 0.075;
        }
        if (clientLeftArmPivot) {
          clientLeftArmPivot.rotation.x = Math.sin(elapsed * 1.1) * 0.015;
        }

        accentArc.position.copy(chairGroup.position);
        accentArc.rotation.y = elapsed * 0.22;
        const snip = 0.06 + 0.3 * (0.5 + 0.5 * Math.sin(elapsed * 3.6));
        accentShears.halfA.rotation.z = -snip;
        accentShears.halfB.rotation.z = snip;
      };
    } else if (variant === "services") {
      // DỊCH VỤ: Trụ Barber Pole + 2 Kéo Nhật & Lược quay quanh + Anh thợ Barber tạp dề da chào đón
      const { group: poleGroup, innerPole, poleTexture } = buildBarberPole();
      stageRig.add(poleGroup);

      const orbitArc = new THREE.Group();
      orbitArc.rotation.set(0.32, 0.18, 0.22);
      poleGroup.add(orbitArc);

      const trailMesh = new THREE.Mesh(
        trackDisp(new THREE.TorusGeometry(1.56, 0.007, 8, 96)),
        trackDisp(
          new THREE.MeshBasicMaterial({ color: 0xdab479, transparent: true, opacity: 0.32 })
        )
      );
      orbitArc.add(trailMesh);

      const scissors1 = buildBarberScissors(0.76);
      scissors1.root.position.set(1.56, 0, 0);
      scissors1.root.rotation.set(0.24, 0.42, Math.PI / 2);
      orbitArc.add(scissors1.root);

      const comb = buildBarberComb(0.6);
      comb.position.set(-1.56, 0, 0);
      comb.rotation.set(0.22, -0.4, -Math.PI / 2);
      orbitArc.add(comb);

      const barber = buildStylizedPerson({
        shirtColor: 0xf4ede2,
        pantsColor: 0x24201d,
        shoeColor: 0x2b170d,
        hairColor: 0x1b130d,
        hairStyle: "pompadour",
        outfit: "apron",
        mustache: true,
      });
      const handComb = buildBarberComb(0.32);
      handComb.position.set(0.05, -0.59, 0.22);
      handComb.rotation.set(0.3, 0.2, 0.35);
      barber.rightArm.add(handComb);
      stageRig.add(barber.root);

      updateVariant = (elapsed, scrollP, isCompact) => {
        poleGroup.position.set(
          isCompact ? 0 : 2.38 - scrollP * 0.55,
          (isCompact ? 0.45 : -0.05) + Math.sin(elapsed * 1.0) * 0.05,
          0.1 - scrollP * 1.25
        );
        poleGroup.scale.setScalar((isCompact ? 0.58 : 0.8) * (1 - scrollP * 0.14));
        poleGroup.rotation.z = -0.06 + Math.sin(elapsed * 0.6) * 0.025;
        poleTexture.offset.x = -(elapsed * 0.24 + scrollP * 2.4);
        innerPole.rotation.y = elapsed * 0.45 + scrollP * Math.PI * 2;
        orbitArc.rotation.z = elapsed * 0.6 + scrollP * 2.0;

        const snip = 0.05 + 0.34 * Math.pow(0.5 + 0.5 * Math.sin(elapsed * 4.2), 1.6);
        scissors1.halfA.rotation.z = -snip;
        scissors1.halfB.rotation.z = snip;

        barber.root.position.set(
          isCompact ? -0.95 : 0.92 + scrollP * 0.6,
          -2.22 - scrollP * 0.35,
          0.85 - scrollP * 0.9
        );
        barber.root.scale.setScalar((isCompact ? 0.68 : 0.96) * (1 - scrollP * 0.12));
        barber.root.rotation.y = -0.35 + Math.sin(elapsed * 0.55) * 0.14;
        barber.head.rotation.y = Math.sin(elapsed * 1.1) * 0.18;
        barber.rightArm.rotation.x = -1.65 + Math.sin(elapsed * 2.2) * 0.22;
        barber.rightArm.rotation.z = 0.25 + Math.sin(elapsed * 3.0) * 0.12;
        barber.leftArm.rotation.x = -0.25 + Math.sin(elapsed * 1.2) * 0.08;
      };
    } else if (variant === "pricing") {
      // BẢNG GIÁ: Bộ Dụng Cụ Grooming 3D (Kéo, Dao cạo, Hộp sáp Pomade, Chổi) + Lễ tân vest đen cầm Menu
      const kitGroup = new THREE.Group();
      stageRig.add(kitGroup);

      const kitScissors = buildBarberScissors(1.26);
      kitScissors.root.position.set(-0.15, 0.38, 0.12);
      kitScissors.root.rotation.set(0.18, -0.22, 0.42);
      kitGroup.add(kitScissors.root);

      const razorGroup = new THREE.Group();
      razorGroup.position.set(1.52, 0.18, 0.22);
      razorGroup.rotation.set(0.12, -0.32, -0.35);
      const razorHandle = new THREE.Mesh(
        trackDisp(new THREE.BoxGeometry(1.25, 0.18, 0.075)),
        darkWalnutMat
      );
      razorHandle.position.set(-0.58, -0.15, 0);
      razorHandle.rotation.z = 0.28;
      razorGroup.add(razorHandle);
      const razorBlade = new THREE.Mesh(
        trackDisp(new THREE.BoxGeometry(1.18, 0.2, 0.026)),
        chromeSteelMat
      );
      razorBlade.position.set(0.58, 0.12, 0);
      razorBlade.rotation.z = 0.18;
      razorGroup.add(razorBlade);
      const razorPivot = new THREE.Mesh(
        trackDisp(new THREE.CylinderGeometry(0.055, 0.055, 0.11, 16)),
        brassMat
      );
      razorPivot.rotation.x = Math.PI / 2;
      razorGroup.add(razorPivot);
      kitGroup.add(razorGroup);

      const pomadeGroup = new THREE.Group();
      pomadeGroup.position.set(-1.35, -0.58, 0.28);
      pomadeGroup.rotation.set(0.52, 0.35, -0.1);
      pomadeGroup.add(
        new THREE.Mesh(
          trackDisp(new THREE.CylinderGeometry(0.58, 0.56, 0.38, 36)),
          darkBrassMat
        )
      );
      const pomadeLidTex = trackDisp(createPomadeLidTexture());
      const pomadeLid = new THREE.Mesh(
        trackDisp(new THREE.CylinderGeometry(0.6, 0.6, 0.09, 36)),
        [
          brassMat,
          trackDisp(
            new THREE.MeshStandardMaterial({
              map: pomadeLidTex,
              metalness: 0.45,
              roughness: 0.26,
            })
          ),
          brassMat,
        ]
      );
      pomadeLid.position.y = 0.22;
      pomadeGroup.add(pomadeLid);
      kitGroup.add(pomadeGroup);

      const brushGroup = new THREE.Group();
      brushGroup.position.set(1.25, -0.82, -0.18);
      brushGroup.rotation.set(0.25, 0.2, 0.42);
      brushGroup.add(
        new THREE.Mesh(
          trackDisp(
            new THREE.LatheGeometry(
              [
                new THREE.Vector2(0.0, -0.48),
                new THREE.Vector2(0.24, -0.48),
                new THREE.Vector2(0.28, -0.3),
                new THREE.Vector2(0.16, -0.08),
                new THREE.Vector2(0.21, 0.1),
                new THREE.Vector2(0.0, 0.1),
              ],
              28
            )
          ),
          darkWalnutMat
        )
      );
      const brushRing = new THREE.Mesh(
        trackDisp(new THREE.CylinderGeometry(0.22, 0.19, 0.1, 24)),
        brassMat
      );
      brushRing.position.y = 0.12;
      brushGroup.add(brushRing);
      const brushBristle = new THREE.Mesh(
        trackDisp(new THREE.SphereGeometry(0.28, 24, 18)),
        trackDisp(
          new THREE.MeshStandardMaterial({ color: 0xe6d4b8, roughness: 0.85, metalness: 0.02 })
        )
      );
      brushBristle.scale.set(1.0, 1.18, 1.0);
      brushBristle.position.y = 0.42;
      brushGroup.add(brushBristle);
      kitGroup.add(brushGroup);

      const host = buildStylizedPerson({
        shirtColor: 0x1a191c,
        longSleeve: true,
        pantsColor: 0x18171a,
        shoeColor: 0x14100d,
        hairColor: 0x2b1d14,
        hairStyle: "sidepart",
        outfit: "blazer",
      });
      const menuBoard = new THREE.Mesh(
        trackDisp(new THREE.BoxGeometry(0.28, 0.38, 0.026)),
        brassMat
      );
      menuBoard.position.set(0.05, -0.52, 0.25);
      menuBoard.rotation.set(-0.4, -0.25, 0.1);
      host.rightArm.add(menuBoard);
      stageRig.add(host.root);

      updateVariant = (elapsed, scrollP, isCompact) => {
        kitGroup.position.set(
          isCompact ? 0 : 2.1 - scrollP * 0.45,
          (isCompact ? 0.42 : 0.12) + Math.sin(elapsed * 0.85) * 0.06,
          -0.25 - scrollP * 1.15
        );
        kitGroup.scale.setScalar((isCompact ? 0.56 : 0.82) * (1 - scrollP * 0.12));
        kitGroup.rotation.y = -0.18 + Math.sin(elapsed * 0.44) * 0.22 - scrollP * 0.35;

        const snip = 0.08 + 0.34 * (0.5 + 0.5 * Math.sin(elapsed * 2.2));
        kitScissors.halfA.rotation.z = -snip;
        kitScissors.halfB.rotation.z = snip;
        razorGroup.rotation.y = -0.32 + Math.sin(elapsed * 0.9) * 0.2;
        pomadeGroup.rotation.y = elapsed * 0.48;
        brushGroup.rotation.z = 0.42 + Math.sin(elapsed * 1.1) * 0.08;

        host.root.position.set(
          isCompact ? 1.1 : 3.25 - scrollP * 0.85,
          -2.25 - scrollP * 0.28,
          0.65 - scrollP * 0.9
        );
        host.root.scale.setScalar((isCompact ? 0.65 : 0.92) * (1 - scrollP * 0.1));
        host.root.rotation.y = -0.45 + Math.sin(elapsed * 0.6) * 0.12;
        host.rightArm.rotation.x = -1.25 + Math.sin(elapsed * 1.6) * 0.14;
        host.rightArm.rotation.z = 0.2;
        host.head.rotation.y = -0.12 + Math.sin(elapsed * 1.0) * 0.15;
      };
    } else if (variant === "contact") {
      // LIÊN HỆ: La bàn 3D 125 Cầu Giấy + Ghim Định Vị Vàng Đồng + Trụ Barber Pole + Lễ Tân chào đón
      const contactRig = new THREE.Group();
      stageRig.add(contactRig);

      // Đĩa la bàn đồng khắc địa chỉ 125 Cầu Giấy Hà Nội
      const compassGroup = new THREE.Group();
      compassGroup.position.set(0, -1.05, 0.25);
      compassGroup.rotation.x = 0.22;
      const compassTex = trackDisp(createCompassDiscTexture());
      const compassDisc = new THREE.Mesh(
        trackDisp(new THREE.CylinderGeometry(1.18, 1.24, 0.14, 48)),
        [
          brassMat,
          trackDisp(
            new THREE.MeshStandardMaterial({
              map: compassTex,
              metalness: 0.35,
              roughness: 0.28,
            })
          ),
          darkMarbleMat,
        ]
      );
      compassGroup.add(compassDisc);

      const compassOuterRing = new THREE.Mesh(
        trackDisp(new THREE.TorusGeometry(1.36, 0.025, 12, 64)),
        warmLedMat
      );
      compassOuterRing.rotation.x = Math.PI / 2;
      compassGroup.add(compassOuterRing);
      contactRig.add(compassGroup);

      // Ghim định vị 3D mạ vàng đồng lơ lửng ngay trên la bàn
      const pinGroup = new THREE.Group();
      pinGroup.position.set(0, 0.25, 0.25);
      const pinCone = new THREE.Mesh(
        trackDisp(new THREE.ConeGeometry(0.46, 0.92, 32)),
        brassMat
      );
      pinCone.rotation.x = Math.PI;
      pinCone.position.y = -0.48;
      pinGroup.add(pinCone);

      const pinHead = new THREE.Mesh(
        trackDisp(new THREE.TorusGeometry(0.36, 0.14, 18, 36)),
        brassMat
      );
      pinHead.position.y = 0.24;
      pinGroup.add(pinHead);

      const pinCore = new THREE.Mesh(
        trackDisp(new THREE.SphereGeometry(0.16, 20, 20)),
        edisonBulbMat
      );
      pinCore.position.y = 0.24;
      pinGroup.add(pinCore);
      contactRig.add(pinGroup);

      const { group: miniPole, innerPole, poleTexture } = buildBarberPole();
      miniPole.scale.setScalar(0.62);
      miniPole.position.set(-1.62, -0.35, -0.45);
      contactRig.add(miniPole);

      const host = buildStylizedPerson({
        shirtColor: 0x4e2f1d,
        sleeveColor: 0xf1e8db,
        pantsColor: 0x221a14,
        shoeColor: 0x2b170d,
        hairColor: 0x241911,
        hairStyle: "pompadour",
        outfit: "vest",
        mustache: true,
      });
      host.root.position.set(1.48, -1.78, 0.4);
      host.root.scale.setScalar(0.86);
      contactRig.add(host.root);

      updateVariant = (elapsed, scrollP, isCompact) => {
        contactRig.position.set(
          isCompact ? 0 : 1.92 - scrollP * 0.35,
          isCompact ? 0.32 : -0.1,
          0.1 - scrollP * 1.15
        );
        contactRig.scale.setScalar((isCompact ? 0.62 : 0.88) * (1 - scrollP * 0.12));
        contactRig.rotation.y = -0.22 + Math.sin(elapsed * 0.45) * 0.16;

        compassGroup.rotation.y = elapsed * 0.25 + scrollP * 1.5;
        pinGroup.position.y = 0.28 + Math.sin(elapsed * 2.1) * 0.14;
        pinGroup.rotation.y = elapsed * 0.85;

        poleTexture.offset.x = -(elapsed * 0.24);
        innerPole.rotation.y = elapsed * 0.45;

        host.root.rotation.y = -0.48 + Math.sin(elapsed * 0.7) * 0.1;
        host.rightArm.rotation.x = -2.1;
        host.rightArm.rotation.z = 0.32 + Math.sin(elapsed * 5.0) * 0.22;
        host.head.rotation.y = -0.12 + Math.sin(elapsed * 1.1) * 0.14;
      };
    } else if (variant === "booking") {
      // ĐẶT LỊCH HẸN: Đồng hồ Lịch Hẹn Vàng Đồng 3D có kim quay + Ghế Barber sang trọng + 2 Kéo cắt nhịp nhàng
      const bookingRig = new THREE.Group();
      stageRig.add(bookingRig);

      const { chairGroup } = buildBarberChair(false);
      chairGroup.scale.setScalar(0.76);
      chairGroup.position.set(0.55, -0.58, -0.65);
      chairGroup.rotation.y = -0.48;
      bookingRig.add(chairGroup);

      // Đồng hồ đặt lịch bằng đồng & đá cẩm thạch đen nổi bật phía trước
      const clockGroup = new THREE.Group();
      clockGroup.position.set(-0.55, 0.38, 0.35);

      const dialTex = trackDisp(createClockDialTexture());
      const clockBody = new THREE.Mesh(
        trackDisp(new THREE.CylinderGeometry(1.06, 1.06, 0.18, 48)),
        [
          brassMat,
          trackDisp(
            new THREE.MeshStandardMaterial({
              map: dialTex,
              metalness: 0.38,
              roughness: 0.24,
            })
          ),
          darkBrassMat,
        ]
      );
      clockBody.rotation.x = Math.PI / 2;
      clockGroup.add(clockBody);

      const clockRim = new THREE.Mesh(
        trackDisp(new THREE.TorusGeometry(1.12, 0.055, 16, 48)),
        brassMat
      );
      clockGroup.add(clockRim);

      const clockCrown = new THREE.Mesh(
        trackDisp(new THREE.CylinderGeometry(0.11, 0.14, 0.22, 16)),
        brassMat
      );
      clockCrown.position.y = 1.24;
      clockGroup.add(clockCrown);

      const clockBail = new THREE.Mesh(
        trackDisp(new THREE.TorusGeometry(0.18, 0.028, 12, 24)),
        brassMat
      );
      clockBail.position.y = 1.44;
      clockGroup.add(clockBail);

      // Kim giờ & kim phút mạ vàng quay mượt
      const hourHandPivot = new THREE.Group();
      hourHandPivot.position.z = 0.12;
      const hourHand = new THREE.Mesh(
        trackDisp(new THREE.BoxGeometry(0.05, 0.5, 0.025)),
        brassMat
      );
      hourHand.position.y = 0.2;
      hourHandPivot.add(hourHand);
      clockGroup.add(hourHandPivot);

      const minHandPivot = new THREE.Group();
      minHandPivot.position.z = 0.14;
      const minHand = new THREE.Mesh(
        trackDisp(new THREE.BoxGeometry(0.036, 0.74, 0.022)),
        edisonBulbMat
      );
      minHand.position.y = 0.32;
      minHandPivot.add(minHand);
      clockGroup.add(minHandPivot);

      const centerPin = new THREE.Mesh(
        trackDisp(new THREE.SphereGeometry(0.065, 14, 14)),
        brassMat
      );
      centerPin.position.z = 0.15;
      clockGroup.add(centerPin);

      const bookingShears = buildBarberScissors(0.64);
      bookingShears.root.position.set(1.25, 0.65, 0.25);
      bookingShears.root.rotation.set(0.15, -0.3, 0.55);
      clockGroup.add(bookingShears.root);

      bookingRig.add(clockGroup);

      updateVariant = (elapsed, scrollP, isCompact) => {
        bookingRig.position.set(
          isCompact ? 0 : 2.15 - scrollP * 0.3,
          (isCompact ? 0.35 : -0.02) - scrollP * 0.2,
          0.1 - scrollP * 1.45
        );
        bookingRig.scale.setScalar((isCompact ? 0.6 : 0.84) * (1 - scrollP * 0.16));
        bookingRig.rotation.y = -0.2 + Math.sin(elapsed * 0.42) * 0.14;

        clockGroup.position.y = 0.38 + Math.sin(elapsed * 1.1) * 0.07;
        hourHandPivot.rotation.z = -elapsed * 0.12 - 0.8;
        minHandPivot.rotation.z = -elapsed * 0.72 - scrollP * Math.PI * 2;

        const snip = 0.06 + 0.3 * (0.5 + 0.5 * Math.sin(elapsed * 3.4));
        bookingShears.halfA.rotation.z = -snip;
        bookingShears.halfB.rotation.z = snip;
      };
    } else if (variant === "ai") {
      // PHÂN TÍCH KIỂU TÓC AI: Buồng Quét 3D rỗng tâm + Khách hàng nhảy vào tạo dáng + Tia Laser & 10 Điểm Mốc Khuôn Mặt
      const aiMirrorGroup = new THREE.Group();
      stageRig.add(aiMirrorGroup);

      const smartMirrorTex = trackDisp(createSmartMirrorTexture());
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

      const smTray = new THREE.Mesh(
        trackDisp(new THREE.BoxGeometry(2.58, 0.14, 0.88)),
        darkWalnutMat
      );
      smTray.position.set(0, -1.72, -0.02);
      aiMirrorGroup.add(smTray);

      const aiCustomer = buildStylizedPerson({
        shirtColor: 0x2c4b40,
        longSleeve: true,
        pantsColor: 0x2b3648,
        shoeColor: 0xf2ede5,
        hairColor: 0x241911,
        skinColor: 0xe6b695,
        hairStyle: "layer",
        outfit: "streetwear",
      });
      aiCustomer.root.scale.setScalar(0.95);
      aiMirrorGroup.add(aiCustomer.root);

      const scanBeamGroup = new THREE.Group();
      scanBeamGroup.position.z = 0.22;
      aiMirrorGroup.add(scanBeamGroup);

      const scanBarMat = trackDisp(
        new THREE.MeshStandardMaterial({
          color: 0xffe4ad,
          emissive: 0xffb85c,
          emissiveIntensity: 2.5,
          roughness: 0.12,
        })
      );
      scanBeamGroup.add(new THREE.Mesh(trackDisp(new THREE.BoxGeometry(2.04, 0.036, 0.036)), scanBarMat));

      const scanHaloMat = trackDisp(
        new THREE.MeshBasicMaterial({
          color: 0xf4c878,
          transparent: true,
          opacity: 0.24,
          blending: THREE.AdditiveBlending,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      const scanHaloPlane = new THREE.Mesh(
        trackDisp(new THREE.PlaneGeometry(2.02, 0.36)),
        scanHaloMat
      );
      scanHaloPlane.position.y = -0.15;
      scanBeamGroup.add(scanHaloPlane);

      const aiFaceDotsGroup = new THREE.Group();
      aiFaceDotsGroup.position.set(0, 0.34, 0.25);
      const faceDotGeo = trackDisp(new THREE.SphereGeometry(0.022, 10, 10));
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
        const dot = new THREE.Mesh(faceDotGeo, scanBarMat);
        dot.position.set(dx, dy, 0);
        aiFaceDotsGroup.add(dot);
      });
      const faceOvalRing = new THREE.Mesh(
        trackDisp(new THREE.TorusGeometry(0.22, 0.009, 10, 36)),
        warmLedMat
      );
      faceOvalRing.scale.set(0.84, 1.12, 1);
      aiFaceDotsGroup.add(faceOvalRing);
      aiMirrorGroup.add(aiFaceDotsGroup);

      updateVariant = (elapsed, scrollP, isCompact) => {
        const busy = isBusyRef.current;
        // Nhịp nhảy vào khung ấn tượng trong 1.25 giây đầu khi mới vào trang
        const introJump = prefersReducedMotion ? 1 : smoothstep(0.1, 1.2, elapsed);
        const arc = Math.sin(introJump * Math.PI);
        const scanT = prefersReducedMotion ? 1 : smoothstep(1.05, 1.55, elapsed);

        aiMirrorGroup.position.set(
          isCompact ? 0 : 2.02 - scrollP * 0.42,
          (isCompact ? 0.35 : -0.02) - scrollP * 0.2,
          (busy ? 0.65 : 0.25) - scrollP * 1.15
        );
        aiMirrorGroup.scale.setScalar((isCompact ? 0.6 : 0.86) * (1 - scrollP * 0.12));
        aiMirrorGroup.rotation.y = -0.24 + Math.sin(elapsed * 0.55) * 0.08;

        aiCustomer.root.position.set(
          -1.95 * (1 - introJump),
          -1.46 + arc * 1.1,
          0.52 * (1 - introJump) - 0.05 * introJump
        );
        aiCustomer.root.rotation.y = 0.6 * (1 - introJump) * arc;
        aiCustomer.leftLeg.rotation.x = -0.7 * arc;
        aiCustomer.rightLeg.rotation.x = 0.5 * arc;
        aiCustomer.body.rotation.z = -0.15 * arc;
        aiCustomer.rightArm.rotation.x = -0.9 * arc - 1.3 * scanT;
        aiCustomer.rightArm.rotation.z = 0.8 * arc + 0.18 * scanT;
        aiCustomer.leftArm.rotation.x = -0.7 * arc - 0.25 * scanT;
        aiCustomer.leftArm.rotation.z = -0.8 * arc - 0.24 * scanT;
        aiCustomer.head.rotation.y = Math.sin(elapsed * (busy ? 2.4 : 1.25)) * 0.3 * scanT;
        aiCustomer.head.rotation.x = -0.1 * arc + Math.sin(elapsed * 0.9) * 0.06 * scanT;

        scanBeamGroup.visible = scanT > 0.1;
        aiFaceDotsGroup.visible = scanT > 0.2;
        const speed = busy ? 5.2 : 2.3;
        scanBeamGroup.position.y = 0.22 + Math.sin(elapsed * speed) * 0.68;
        scanBeamGroup.scale.set(scanT, 1, 1);
        scanBarMat.emissiveIntensity = busy ? 4.4 : 2.4;
        scanHaloMat.opacity = busy ? 0.42 : 0.22;

        aiFaceDotsGroup.scale.setScalar(
          scanT * (0.96 + Math.sin(elapsed * (busy ? 8.5 : 4.0)) * (busy ? 0.08 : 0.04))
        );
        aiFaceDotsGroup.rotation.y = aiCustomer.head.rotation.y * 0.7;
      };
    }

    // =========================================================================
    // TƯƠNG TÁC CUỘN TRANG, PARALLAX CHUỘT & KÉO DÂY CÔNG TẮC ĐÈN EDISON
    // =========================================================================
    let targetScroll = 0;
    let smoothScroll = 0;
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

    const onScroll = () => {
      const vh = window.innerHeight || 800;
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - vh);
      targetScroll = Math.max(0, Math.min(1, window.scrollY / maxScroll));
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
        dragRotY = Math.max(-0.85, Math.min(0.85, (e.clientX - dragStartX) * 0.006));
        dragRotX = Math.max(-0.24, Math.min(0.24, (e.clientY - dragStartY) * 0.004));
        return;
      }

      const target = e.target as HTMLElement | null;
      if (
        !target?.closest(
          "a, button, input, textarea, select, label, iframe, .navbar, .footer, .ant-modal, .ant-drawer"
        )
      ) {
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
          "a, button, input, textarea, select, label, iframe, .navbar, .footer, .ant-modal, .ant-drawer, .ant-select, .ant-picker"
        )
      ) {
        return;
      }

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

      // Chỉ xoay 3D khi kéo ở vùng hero / nền trống, không cản trở chọn chữ trong thẻ nội dung
      if (target?.closest(".vf-glass-panel, .bp-content, .vf-subpage-interactive")) {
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
      onScroll();
    };

    const clock = new THREE.Clock();

    const animate = () => {
      const elapsed = clock.getElapsedTime();
      const isCompact = window.innerWidth < 992;
      const lerp = prefersReducedMotion ? 1 : 0.08;

      smoothScroll += (targetScroll - smoothScroll) * lerp;
      smoothMouseX += (mouseX - smoothMouseX) * 0.055;
      smoothMouseY += (mouseY - smoothMouseY) * 0.055;
      smoothDragY += (dragRotY - smoothDragY) * 0.08;
      smoothDragX += (dragRotX - smoothDragX) * 0.08;

      const baseZ = isCompact ? 8.8 : 7.0;
      const camX =
        Math.sin(smoothScroll * Math.PI * 1.4) * (isCompact ? 0.2 : 0.45) +
        smoothMouseX * 0.36;
      const camY = 0.2 + Math.cos(smoothScroll * Math.PI * 1.6) * 0.12 - smoothMouseY * 0.2;
      camera.position.set(camX, camY, baseZ + smoothScroll * 0.45);
      camera.lookAt(0, -0.05, -0.8);

      roomGroup.position.x = -Math.sin(smoothScroll * Math.PI * 1.2) * 0.85;
      stageRig.rotation.y = smoothDragY + smoothMouseX * 0.1;
      stageRig.rotation.x = smoothDragX + smoothMouseY * 0.04;

      updateVariant(elapsed, smoothScroll, isCompact);

      // Lò xo dây kéo đèn & hiệu ứng bật sáng 4 bóng Edison + 3 gương vòm
      const targetLight = lightsOn ? 1 : 0;
      lightLevel += (targetLight - lightLevel) * 0.09;

      if (isPullingCord) {
        smoothPullDrop += (targetPullDrop - smoothPullDrop) * 0.35;
        pullSpringVel = 0;
      } else {
        const force = (0 - smoothPullDrop) * 0.22;
        pullSpringVel = (pullSpringVel + force) * 0.76;
        smoothPullDrop += pullSpringVel;
      }

      lampPullGroups.forEach((pg, idx) => {
        const drop = idx === activePullLampIdx ? Math.max(-0.08, smoothPullDrop) : 0;
        pg.position.y = -0.04 - drop;
        pg.rotation.z = Math.sin(elapsed * 1.4 + idx * 1.3) * 0.025;
      });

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

      warmFill.position.x = Math.cos(elapsed * 0.6 + smoothScroll * 2.5) * 3.4;
      warmFill.position.y = 1.8 + Math.sin(elapsed * 0.8) * 0.8;

      renderer.render(scene, camera);
      rafId = window.requestAnimationFrame(animate);
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize, { passive: true });
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointerup", onPointerUp);

    rafId = window.requestAnimationFrame(animate);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      document.body.style.cursor = "";
      window.removeEventListener("scroll", onScroll);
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
  }, [variant]);

  return (
    <div className="vf-fp-canvas-layer" aria-hidden="true">
      {!webglFallback ? (
        <div ref={canvasHostRef} className="vf-3d-canvas-host" />
      ) : (
        <div
          className="vf-3d-fallback-bg"
          style={{
            background:
              "radial-gradient(circle at 65% 45%, #2e2116 0%, #160f09 55%, #0c0805 100%)",
            opacity: 1,
          }}
        />
      )}
      <div className="vf-3d-vignette" />
    </div>
  );
}
