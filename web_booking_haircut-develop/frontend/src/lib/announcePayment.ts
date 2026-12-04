import axiosClient from "../api/axiosClient";
import { getLang } from "../contexts/LanguageContext";

const DIGITS = ["không", "một", "hai", "ba", "bốn", "năm", "sáu", "bảy", "tám", "chín"];
const UNITS = ["", " nghìn", " triệu", " tỷ"];

// Đọc một nhóm 3 chữ số (vd 179 -> "một trăm bảy mươi chín")
function readGroup(n: number, hasHigher: boolean): string {
  const h = Math.floor(n / 100);
  const t = Math.floor((n % 100) / 10);
  const u = n % 10;
  const parts: string[] = [];

  if (h > 0 || (hasHigher && (t > 0 || u > 0))) parts.push(`${DIGITS[h]} trăm`);

  if (t > 1) parts.push(`${DIGITS[t]} mươi`);
  else if (t === 1) parts.push("mười");
  else if (u > 0 && (h > 0 || hasHigher)) parts.push("lẻ");

  if (u > 0) {
    if (t > 1 && u === 1) parts.push("mốt");
    else if (t > 0 && u === 5) parts.push("lăm");
    else parts.push(DIGITS[u]);
  }
  return parts.join(" ");
}

// 179100 -> "một trăm bảy mươi chín nghìn một trăm"
export function numberToVietnamese(value: number): string {
  let n = Math.floor(Math.abs(Number(value) || 0));
  if (n === 0) return "không";

  const groups: number[] = [];
  while (n > 0) {
    groups.push(n % 1000);
    n = Math.floor(n / 1000);
  }

  const out: string[] = [];
  for (let i = groups.length - 1; i >= 0; i--) {
    if (groups[i] === 0) continue;
    const hasHigher = i < groups.length - 1;
    // Mỗi 9 chữ số lặp lại "tỷ"
    const unit = UNITS[Math.min(i, 3)];
    out.push(`${readGroup(groups[i], hasHigher)}${unit}`);
  }
  return out.join(" ");
}

const EN_ONES = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"];
const EN_TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];
const EN_SCALES = ["", " thousand", " million", " billion"];

function readGroupEnglish(n: number): string {
  const h = Math.floor(n / 100);
  const rest = n % 100;
  const parts: string[] = [];
  if (h > 0) parts.push(`${EN_ONES[h]} hundred`);
  if (rest > 0) {
    if (rest < 20) parts.push(EN_ONES[rest]);
    else {
      const tens = EN_TENS[Math.floor(rest / 10)];
      const unit = rest % 10;
      parts.push(unit > 0 ? `${tens}-${EN_ONES[unit]}` : tens);
    }
  }
  return parts.join(" ");
}

// 179100 -> "one hundred seventy-nine thousand one hundred"
export function numberToEnglish(value: number): string {
  let n = Math.floor(Math.abs(Number(value) || 0));
  if (n === 0) return "zero";

  const groups: number[] = [];
  while (n > 0) {
    groups.push(n % 1000);
    n = Math.floor(n / 1000);
  }

  const out: string[] = [];
  for (let i = groups.length - 1; i >= 0; i--) {
    if (groups[i] === 0) continue;
    out.push(`${readGroupEnglish(groups[i])}${EN_SCALES[Math.min(i, 3)]}`);
  }
  return out.join(" ");
}

let currentAudio: HTMLAudioElement | null = null;

function speakWithBrowser(text: string, lang: "vi" | "en" = "vi") {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  const voices = window.speechSynthesis.getVoices();
  const voice = voices.find((v) => v.lang.toLowerCase().startsWith(lang === "en" ? "en" : "vi")) || null;
  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = lang === "en" ? "en-US" : "vi-VN";
  if (voice) utter.voice = voice;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(utter);
}

// Đọc to một câu bằng giọng "chị Google" (máy chủ), dự phòng bằng giọng trình duyệt
export async function speakVietnamese(text: string, lang: "vi" | "en" = "vi"): Promise<void> {
  try {
    const res = await axiosClient.post("/ai/tts", { text, provider: "google", lang }, { responseType: "blob", timeout: 15000 });
    const url = URL.createObjectURL(res.data as Blob);
    if (currentAudio) currentAudio.pause();
    const audio = new Audio(url);
    currentAudio = audio;
    audio.onended = () => URL.revokeObjectURL(url);
    await audio.play();
  } catch {
    speakWithBrowser(text, lang);
  }
}

// Thông báo bằng giọng nói khi đã nhận tiền
export function announcePaymentReceived(amount: number, channel = "ZaloPay") {
  const lang = getLang();
  const text =
    lang === "en"
      ? `Received ${numberToEnglish(amount)} dong via ${channel}`
      : `Đã nhận ${numberToVietnamese(amount)} đồng qua ${channel}`;
  void speakVietnamese(text, lang);
}
