import crypto from "crypto";

// ============================================================================
// TEXT-TO-SPEECH: giọng "chị Google" (Google Dịch) + giọng Gemini AI tự nhiên
// ============================================================================
const MAX_TEXT_LEN = 700;
const CACHE_LIMIT = 80;
const ttsCache = new Map();

const GEMINI_TTS_MODELS = [
  "gemini-2.5-flash-preview-tts",
  "gemini-3.1-flash-tts-preview",
];

const BROWSER_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36";

function cacheGet(key) {
  const hit = ttsCache.get(key);
  if (hit) {
    // đưa lên cuối Map để giữ vai trò LRU
    ttsCache.delete(key);
    ttsCache.set(key, hit);
  }
  return hit || null;
}

function cacheSet(key, value) {
  ttsCache.set(key, value);
  if (ttsCache.size > CACHE_LIMIT) {
    const oldest = ttsCache.keys().next().value;
    ttsCache.delete(oldest);
  }
}

// Gói dữ liệu PCM 16-bit thành file WAV để trình duyệt phát được
function pcmToWav(pcmBuffer, sampleRate = 24000, channels = 1) {
  const byteRate = sampleRate * channels * 2;
  const header = Buffer.alloc(44);
  header.write("RIFF", 0);
  header.writeUInt32LE(36 + pcmBuffer.length, 4);
  header.write("WAVE", 8);
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(channels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(channels * 2, 32);
  header.writeUInt16LE(16, 34);
  header.write("data", 36);
  header.writeUInt32LE(pcmBuffer.length, 40);
  return Buffer.concat([header, pcmBuffer]);
}

// Chia văn bản thành các đoạn ngắn theo câu (Google Dịch chỉ nhận ~200 ký tự/lần)
function splitText(text, maxLen = 180) {
  const sentences = text.match(/[^.!?;:\n]+[.!?;:]?/g) || [text];
  const chunks = [];
  let current = "";
  const push = () => {
    if (current.trim()) chunks.push(current.trim());
    current = "";
  };
  for (const raw of sentences) {
    let piece = raw.trim();
    if (!piece) continue;
    while (piece.length > maxLen) {
      // câu quá dài: cắt theo dấu phẩy hoặc khoảng trắng gần nhất
      let cut = piece.lastIndexOf(",", maxLen);
      if (cut < maxLen * 0.4) cut = piece.lastIndexOf(" ", maxLen);
      if (cut <= 0) cut = maxLen;
      if (current) push();
      chunks.push(piece.slice(0, cut + 1).trim());
      piece = piece.slice(cut + 1).trim();
    }
    if (!piece) continue;
    if ((current + " " + piece).trim().length > maxLen) push();
    current = (current + " " + piece).trim();
  }
  push();
  return chunks;
}

// ---------- Giọng chị Google (Google Dịch) ----------
async function googleTranslateTts(text, lang = "vi") {
  const chunks = splitText(text, 180);
  const buffers = [];
  for (const chunk of chunks) {
    const url =
      `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${lang === "en" ? "en" : "vi"}&ttsspeed=1&q=` +
      encodeURIComponent(chunk);
    const res = await fetch(url, {
      headers: { "User-Agent": BROWSER_UA, Referer: "https://translate.google.com/" },
      signal: AbortSignal.timeout(12000),
    });
    if (!res.ok) throw new Error(`Google Translate TTS HTTP ${res.status}`);
    buffers.push(Buffer.from(await res.arrayBuffer()));
  }
  return { buffer: Buffer.concat(buffers), mime: "audio/mpeg", provider: "google" };
}

// ---------- Giọng Gemini AI (tự nhiên, có cảm xúc) ----------
async function geminiTts(text, lang = "vi") {
  const apiKey = (process.env.GEMINI_API_KEY || "").trim();
  if (!apiKey) throw new Error("Chưa cấu hình GEMINI_API_KEY");
  const voiceName = (process.env.TTS_GEMINI_VOICE || "Kore").trim();

  let lastError = null;
  for (const modelName of GEMINI_TTS_MODELS) {
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${apiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: AbortSignal.timeout(30000),
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  {
                    text:
                      lang === "en"
                        ? `Read in a gentle, friendly female voice, like a helpful customer service advisor: ${text}`
                        : `Đọc với giọng nữ miền Bắc nhẹ nhàng, thân thiện như nhân viên tư vấn: ${text}`,
                  },
                ],
              },
            ],
            generationConfig: {
              responseModalities: ["AUDIO"],
              speechConfig: {
                voiceConfig: { prebuiltVoiceConfig: { voiceName } },
              },
            },
          }),
        }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        lastError = new Error(data?.error?.message || `Gemini TTS HTTP ${res.status}`);
        continue;
      }
      const part = data?.candidates?.[0]?.content?.parts?.find((p) => p?.inlineData?.data);
      if (!part) {
        lastError = new Error("Gemini TTS không trả về âm thanh");
        continue;
      }
      const raw = Buffer.from(part.inlineData.data, "base64");
      const mimeType = String(part.inlineData.mimeType || "").toLowerCase();
      if (mimeType.includes("wav") || mimeType.includes("mpeg") || mimeType.includes("mp3")) {
        return { buffer: raw, mime: mimeType.split(";")[0] || "audio/wav", provider: "gemini" };
      }
      const rateMatch = mimeType.match(/rate=(\d+)/);
      const sampleRate = rateMatch ? Number(rateMatch[1]) : 24000;
      return { buffer: pcmToWav(raw, sampleRate, 1), mime: "audio/wav", provider: "gemini" };
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError || new Error("Gemini TTS lỗi");
}

/**
 * Tạo giọng đọc từ văn bản.
 * provider = "google" (chị Google, nhanh, mặc định) hoặc "gemini" (tự nhiên hơn).
 * Nếu giọng được chọn lỗi thì tự chuyển sang giọng còn lại.
 */
export async function synthesizeSpeech({ text, provider = "google", lang = "vi" }) {
  const ttsLang = lang === "en" ? "en" : "vi";
  const clean = String(text || "").replace(/\s+/g, " ").trim().slice(0, MAX_TEXT_LEN);
  if (!clean) return null;

  const primary = provider === "gemini" ? "gemini" : "google";
  const order = primary === "gemini" ? ["gemini", "google"] : ["google", "gemini"];
  const cacheKey = crypto.createHash("sha1").update(`${primary}|${ttsLang}|${clean}`).digest("hex");

  const cached = cacheGet(cacheKey);
  if (cached) return cached;

  for (const name of order) {
    try {
      const result = name === "gemini" ? await geminiTts(clean, ttsLang) : await googleTranslateTts(clean, ttsLang);
      cacheSet(cacheKey, result);
      return result;
    } catch (err) {
      console.warn(`[TTS] ${name} lỗi: ${err?.message || err}`);
    }
  }
  return null;
}
