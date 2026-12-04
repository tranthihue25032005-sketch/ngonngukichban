import dns from "dns";

dns.setDefaultResultOrder("ipv4first");

const FLAGSHIP_CANDIDATES = [
  "gemini-4-carbon",
  "gemini-4-hydrogen",
  "gemini-3.8-flash",
];

// Hai cụm server độc lập trên Google để tự động dự phòng chéo khi một cụm bị 503
const FAST_FALLBACK_MODELS = [
  "gemini-flash-lite-latest",
  "gemini-3.5-flash-lite",
  "gemini-robotics-er-2-preview",
];

let promotedFlagshipModel = null;
let isProbing = false;
let networkOfflineUntil = 0;

export function isNetworkError(err) {
  const msg = String(err?.message || err?.cause?.message || "").toLowerCase();
  const code = String(err?.code || err?.cause?.code || "");
  return (
    code === "ENOTFOUND" ||
    code === "EAI_AGAIN" ||
    code === "ENETUNREACH" ||
    code === "ECONNREFUSED" ||
    code === "ECONNRESET" ||
    code === "UND_ERR_CONNECT_TIMEOUT" ||
    msg.includes("fetch failed") ||
    msg.includes("enotfound") ||
    msg.includes("network") ||
    msg.includes("getaddrinfo")
  );
}

export function classifyGeminiError(err) {
  const msg = String(err?.message || "");
  const status = err?.status;
  const isOffline = isNetworkError(err);
  const isTimeout = err?.name === "TimeoutError" || err?.name === "AbortError" || msg.includes("timeout") || msg.includes("aborted");
  const isQuota429 = status === 429 || msg.includes("429") || msg.includes("exceeded your current quota");
  const isOverload503 = status === 503 || isTimeout || msg.includes("503") || msg.includes("high demand");
  const isNotFound404 = status === 404 || msg.includes("404") || msg.includes("not found");
  return { isOffline, isTimeout, isQuota429, isOverload503, isNotFound404 };
}

function buildThinkingConfigForModel(modelName) {
  if (modelName.includes("robotics")) {
    return { thinkingBudget: 0 };
  }
  return { thinkingLevel: "MINIMAL" };
}

// Gọi trực tiếp Gemini REST v1beta (hỗ trợ đầy đủ role 'user' cho functionResponse, lọc bỏ thought nội bộ & timeout chặt chẽ)
export async function callGeminiV1Beta(modelName, payload, timeoutMs = 8000) {
  const apiKey = (process.env.GEMINI_API_KEY || "").trim();
  if (!apiKey) {
    const err = new Error("Chưa cấu hình GEMINI_API_KEY trong file .env");
    err.status = 401;
    throw err;
  }

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${apiKey}`;
  const generationConfig = {
    ...(payload.generationConfig || {}),
    thinkingConfig:
      payload.generationConfig?.thinkingConfig || buildThinkingConfigForModel(modelName),
  };

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    signal: AbortSignal.timeout(timeoutMs),
    body: JSON.stringify({
      ...payload,
      generationConfig,
    }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data?.error?.message || `Gemini HTTP ${res.status}`);
    err.status = res.status;
    throw err;
  }

  const candidateContent = data?.candidates?.[0]?.content || { role: "model", parts: [] };
  const parts = Array.isArray(candidateContent.parts) ? candidateContent.parts : [];
  // Chỉ lấy text câu trả lời thật, loại bỏ các phần suy nghĩ ngầm (thought: true)
  const visibleText = parts
    .filter((p) => !p.thought && typeof p.text === "string")
    .map((p) => p.text)
    .join("");
  const functionCalls = parts
    .filter((p) => p.functionCall)
    .map((p) => p.functionCall);

  return {
    raw: data,
    modelContent: candidateContent,
    text: visibleText,
    functionCalls,
  };
}

export async function probeFlagshipInBackground() {
  const apiKey = (process.env.GEMINI_API_KEY || "").trim();
  if (!apiKey || isProbing || Date.now() < networkOfflineUntil) return;
  isProbing = true;
  try {
    for (const modelName of FLAGSHIP_CANDIDATES) {
      try {
        await callGeminiV1Beta(
          modelName,
          {
            contents: [{ role: "user", parts: [{ text: "OK" }] }],
            generationConfig: { maxOutputTokens: 8 },
          },
          2500
        );
        promotedFlagshipModel = modelName;
        console.log(`[Gemini] Đã mở khóa & kích hoạt model cao cấp: ${modelName}`);
        return;
      } catch (err) {
        if (isNetworkError(err)) {
          networkOfflineUntil = Date.now() + 15000;
          break;
        }
      }
    }
    promotedFlagshipModel = null;
  } finally {
    isProbing = false;
  }
}

setTimeout(() => {
  probeFlagshipInBackground();
  setInterval(probeFlagshipInBackground, 5 * 60 * 1000).unref?.();
}, 2000);

export function getExecutionChain() {
  const customModel = (process.env.GEMINI_MODEL || "").trim();
  const chain = [];
  if (customModel) chain.push(customModel);
  if (promotedFlagshipModel && !chain.includes(promotedFlagshipModel)) {
    chain.push(promotedFlagshipModel);
  }
  for (const fastModel of FAST_FALLBACK_MODELS) {
    if (!chain.includes(fastModel)) chain.push(fastModel);
  }
  return chain;
}

export async function generateGeminiWithFallback(payload, { timeoutMs = 8000 } = {}) {
  if (Date.now() < networkOfflineUntil) {
    const offlineErr = new Error("Network offline cooldown active");
    offlineErr.code = "ENOTFOUND";
    throw offlineErr;
  }

  const candidates = getExecutionChain();
  let lastError = null;

  for (const modelName of candidates) {
    try {
      const t0 = Date.now();
      const response = await callGeminiV1Beta(modelName, payload, timeoutMs);
      console.log(`[Gemini] ${modelName} phản hồi trong ${Date.now() - t0}ms`);
      return { ...response, modelName };
    } catch (err) {
      lastError = err;
      if (modelName === promotedFlagshipModel) {
        promotedFlagshipModel = null;
      }
      const { isOffline, isQuota429, isOverload503, isNotFound404 } = classifyGeminiError(err);
      if (isOffline) {
        // Mất mạng Internet -> ngắt ngay lập tức để chuyển sang Offline Assistant trong vài ms!
        networkOfflineUntil = Date.now() + 15000;
        console.warn("[Gemini] Phát hiện mất kết nối Internet -> Chuyển ngay sang chế độ Offline nội bộ.");
        throw err;
      }
      console.warn(`[Gemini] ${modelName} lỗi (${err?.status || err?.message}), chuyển ngay sang cụm dự phòng...`);
      if (!isQuota429 && !isOverload503 && !isNotFound404) {
        throw err;
      }
    }
  }

  throw lastError || new Error("Máy chủ Gemini hiện đang quá tải.");
}

// Danh sách model chỉnh sửa / ghép ảnh gốc của Google Gemini (Nano Banana / Flash Image)
const IMAGE_EDIT_MODELS = [
  "gemini-2.5-flash-image",
  "gemini-3.1-flash-image-preview",
  "gemini-3.1-flash-image",
  "gemini-3.1-flash-lite-image",
];

let geminiImageQuotaBlockedUntil = 0;

function buildHairTryOnPrompt(styleName, styleDesc, faceShape) {
  return [
    `Edit ONLY the hair of the person in this portrait photo to give them a realistic "${styleName}" men's hairstyle.`,
    styleDesc ? `Hairstyle details: ${styleDesc}.` : "",
    faceShape ? `Tailor the silhouette cleanly for a ${faceShape} face shape.` : "",
    "STRICT REQUIREMENTS:",
    "- Keep the EXACT same face, eyes, eyebrows, nose, lips, ears, jawline, skin tone, expression, and head pose 100% identical.",
    "- Keep the EXACT same clothes/shirt, neck, studio lighting, and background unchanged.",
    "- Only replace/restyle the hair naturally with photorealistic hair strands, realistic hairline blending, and authentic barbershop finish.",
    "- Output a clean, sharp, realistic head-and-shoulders studio portrait photograph (no text, no watermark, no collage, no border).",
  ]
    .filter(Boolean)
    .join(" ");
}

async function tryGeminiHairEdit({ base64Data, mimeType, prompt, timeoutMs }) {
  const apiKey = (process.env.GEMINI_IMAGE_API_KEY || process.env.GEMINI_API_KEY || "").trim();
  if (!apiKey) return { image: null, quotaRequired: true, error: "Chưa cấu hình GEMINI_API_KEY" };
  if (Date.now() < geminiImageQuotaBlockedUntil) {
    return {
      image: null,
      quotaRequired: true,
      error: "GEMINI_API_KEY hiện ở gói miễn phí (chưa mở quota tạo ảnh 429)",
    };
  }

  let sawQuota429 = false;
  let lastMsg = "";

  for (const modelName of IMAGE_EDIT_MODELS) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${apiKey}`;
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(timeoutMs),
        body: JSON.stringify({
          contents: [
            {
              role: "user",
              parts: [
                { text: prompt },
                { inlineData: { mimeType, data: base64Data } },
              ],
            },
          ],
          generationConfig: {
            responseModalities: ["IMAGE", "TEXT"],
          },
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        lastMsg = data?.error?.message || `HTTP ${res.status}`;
        if (res.status === 429) {
          sawQuota429 = true;
          continue;
        }
        if (res.status === 404 || res.status === 503) {
          continue;
        }
        break;
      }

      const parts = data?.candidates?.[0]?.content?.parts || [];
      const imgPart = parts.find((p) => p?.inlineData?.data);
      if (imgPart?.inlineData?.data) {
        const outMime = imgPart.inlineData.mimeType || "image/png";
        return {
          image: `data:${outMime};base64,${imgPart.inlineData.data}`,
          provider: `gemini:${modelName}`,
          quotaRequired: false,
        };
      }
    } catch (err) {
      lastMsg = err?.message || "Gemini image error";
      if (isNetworkError(err)) break;
    }
  }

  if (sawQuota429) {
    geminiImageQuotaBlockedUntil = Date.now() + 45 * 1000;
  }
  return { image: null, quotaRequired: sawQuota429, error: lastMsg };
}

async function tryOpenAIHairEdit({ base64Data, mimeType, prompt, timeoutMs }) {
  const apiKey = (process.env.OPENAI_API_KEY || "").trim();
  if (!apiKey) return null;

  try {
    const buffer = Buffer.from(base64Data, "base64");
    const ext = mimeType.includes("png") ? "png" : "jpg";
    const form = new FormData();
    form.append("model", process.env.OPENAI_IMAGE_MODEL || "gpt-image-1");
    form.append("prompt", prompt);
    form.append("size", "1024x1024");
    form.append("quality", "low");
    form.append("image", new Blob([buffer], { type: mimeType }), `face.${ext}`);

    const res = await fetch("https://api.openai.com/v1/images/edits", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}` },
      signal: AbortSignal.timeout(timeoutMs),
      body: form,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { image: null, quotaRequired: res.status === 429, error: data?.error?.message || `OpenAI HTTP ${res.status}` };
    }
    const b64 = data?.data?.[0]?.b64_json;
    if (b64) {
      return { image: `data:image/png;base64,${b64}`, provider: "openai:gpt-image-1", quotaRequired: false };
    }
    if (data?.data?.[0]?.url) {
      return { image: data.data[0].url, provider: "openai:gpt-image-1", quotaRequired: false };
    }
  } catch (err) {
    return { image: null, quotaRequired: false, error: err?.message || "OpenAI edit error" };
  }
  return null;
}

async function tryFalKontextHairEdit({ base64Data, mimeType, prompt, timeoutMs }) {
  const falKey = (process.env.FAL_KEY || "").trim();
  if (!falKey) return null;

  try {
    const dataUri = `data:${mimeType};base64,${base64Data}`;
    const res = await fetch("https://fal.run/fal-ai/flux-pro/kontext", {
      method: "POST",
      headers: {
        Authorization: `Key ${falKey}`,
        "Content-Type": "application/json",
      },
      signal: AbortSignal.timeout(timeoutMs),
      body: JSON.stringify({
        prompt,
        image_url: dataUri,
        output_format: "jpeg",
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { image: null, quotaRequired: res.status === 429 || res.status === 402, error: data?.detail || `fal.ai HTTP ${res.status}` };
    }
    const imgUrl = data?.images?.[0]?.url;
    if (imgUrl) {
      return { image: imgUrl, provider: "fal:flux-kontext", quotaRequired: false };
    }
  } catch (err) {
    return { image: null, quotaRequired: false, error: err?.message || "fal.ai error" };
  }
  return null;
}

// MIỄN PHÍ 100% (0 đồng, không cần thẻ): Space chính thức Black Forest Labs FLUX.1-Kontext-Dev trên Hugging Face
const FREE_FLUX_KONTEXT_HOST = "https://black-forest-labs-flux-1-kontext-dev.hf.space";

async function tryFreeFluxKontextSpace({ base64Data, mimeType, prompt, timeoutMs = 60000 }) {
  const hfToken = (process.env.HF_TOKEN || "").trim();
  const authHeaders = hfToken ? { Authorization: `Bearer ${hfToken}` } : {};

  try {
    const buffer = Buffer.from(base64Data, "base64");
    const ext = mimeType.includes("png") ? "png" : "jpg";
    const form = new FormData();
    form.append("files", new Blob([buffer], { type: mimeType }), `face.${ext}`);

    // Bước 1: Upload ảnh khuôn mặt lên Space chính thức của Black Forest Labs
    const uploadRes = await fetch(`${FREE_FLUX_KONTEXT_HOST}/gradio_api/upload`, {
      method: "POST",
      headers: authHeaders,
      body: form,
      signal: AbortSignal.timeout(18000),
    });
    const uploadedFiles = await uploadRes.json().catch(() => null);
    if (!uploadRes.ok || !Array.isArray(uploadedFiles) || !uploadedFiles[0]) {
      return {
        image: null,
        quotaRequired: false,
        error: `Không tải được ảnh lên FLUX.1-Kontext miễn phí (HTTP ${uploadRes.status})`,
      };
    }

    // Bước 2: Khởi chạy job chỉnh sửa tóc (16 steps cân bằng tối ưu giữa độ sắc nét & tốc độ miễn phí)
    const fileData = { path: uploadedFiles[0], meta: { _type: "gradio.FileData" } };
    const callRes = await fetch(`${FREE_FLUX_KONTEXT_HOST}/gradio_api/call/infer`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...authHeaders,
      },
      body: JSON.stringify({
        data: [fileData, prompt, 42, true, 2.5, 16],
      }),
      signal: AbortSignal.timeout(18000),
    });
    const callJson = await callRes.json().catch(() => ({}));
    if (!callRes.ok || !callJson?.event_id) {
      return {
        image: null,
        quotaRequired: callRes.status === 429,
        error: `FLUX.1-Kontext miễn phí đang bận (HTTP ${callRes.status})`,
      };
    }

    // Bước 3: Đọc kết quả SSE từ Gradio Queue
    const sseRes = await fetch(
      `${FREE_FLUX_KONTEXT_HOST}/gradio_api/call/infer/${callJson.event_id}`,
      {
        headers: authHeaders,
        signal: AbortSignal.timeout(timeoutMs),
      }
    );
    const sseText = await sseRes.text();

    // Tìm dòng data ngay sau `event: complete`
    const completeMatch = sseText.match(/event:\s*complete\s*\r?\ndata:\s*(\[[\s\S]*?\])(?:\r?\n\r?\n|$)/);
    if (completeMatch) {
      const parsed = JSON.parse(completeMatch[1]);
      const imgObj = parsed?.[0];
      const remoteUrl =
        imgObj?.url ||
        (imgObj?.path ? `${FREE_FLUX_KONTEXT_HOST}/gradio_api/file=${imgObj.path}` : null);

      if (remoteUrl) {
        // Tải ảnh về dạng base64 để trình duyệt hiển thị vĩnh viễn không bị hết hạn file tạm
        const imgFetch = await fetch(remoteUrl, {
          headers: authHeaders,
          signal: AbortSignal.timeout(18000),
        });
        if (imgFetch.ok) {
          const outMime = imgFetch.headers.get("content-type") || "image/webp";
          const arrBuf = await imgFetch.arrayBuffer();
          const outB64 = Buffer.from(arrBuf).toString("base64");
          return {
            image: `data:${outMime};base64,${outB64}`,
            provider: "hf-free:flux-1-kontext",
            quotaRequired: false,
          };
        }
        return {
          image: remoteUrl,
          provider: "hf-free:flux-1-kontext",
          quotaRequired: false,
        };
      }
    }

    // Kiểm tra xem có chạm giới hạn ZeroGPU miễn phí trong ngày hay không
    const isZeroGpuLimit = /zerogpu|quota|exceeded|limit|sign in/i.test(sseText);
    return {
      image: null,
      quotaRequired: isZeroGpuLimit,
      error: isZeroGpuLimit
        ? "Đã dùng hết lượt GPU miễn phí trong ngày của Hugging Face. Bạn có thể tạo tài khoản miễn phí lấy HF_TOKEN (0 đồng) tại huggingface.co/settings/tokens dán vào backend/.env để tăng thêm lượt."
        : "Máy chủ FLUX.1-Kontext miễn phí đang quá tải, vui lòng bấm thử lại sau vài giây.",
    };
  } catch (err) {
    return {
      image: null,
      quotaRequired: false,
      error: err?.message || "Lỗi kết nối FLUX.1-Kontext miễn phí",
    };
  }
}

/**
 * Ghép kiểu tóc trực tiếp lên khuôn mặt khách hàng:
 * - Tự động dùng các API có trả phí nếu đã cấu hình (GEMINI_IMAGE_API_KEY / OPENAI_API_KEY / FAL_KEY)
 * - Tự động chuyển sang FLUX.1-Kontext miễn phí (0 đồng, không cần thẻ tín dụng) khi chưa có key trả phí!
 */
export async function generateHairstyleTryOnImage({
  base64Data,
  mimeType = "image/jpeg",
  styleName,
  styleDesc = "",
  faceShape = "",
  timeoutMs = 58000,
}) {
  const prompt = buildHairTryOnPrompt(styleName, styleDesc, faceShape);

  // 1. Ưu tiên key trả phí nếu người dùng đã chủ động cấu hình
  if ((process.env.GEMINI_IMAGE_API_KEY || "").trim()) {
    const geminiPaid = await tryGeminiHairEdit({ base64Data, mimeType, prompt, timeoutMs: 35000 });
    if (geminiPaid?.image) return geminiPaid;
  }

  if ((process.env.OPENAI_API_KEY || "").trim()) {
    const openaiRes = await tryOpenAIHairEdit({ base64Data, mimeType, prompt, timeoutMs: 35000 });
    if (openaiRes?.image) return openaiRes;
  }

  if ((process.env.FAL_KEY || "").trim()) {
    const falRes = await tryFalKontextHairEdit({ base64Data, mimeType, prompt, timeoutMs: 35000 });
    if (falRes?.image) return falRes;
  }

  // 2. Thử nhanh Gemini mặc định (tự bỏ qua ngay sau lần 429 đầu tiên, mất 0ms cho các ảnh tiếp theo)
  const geminiRes = await tryGeminiHairEdit({ base64Data, mimeType, prompt, timeoutMs: 25000 });
  if (geminiRes?.image) return geminiRes;

  // 3. MIỄN PHÍ 100% (0 đồng): Black Forest Labs FLUX.1-Kontext-Dev trên Hugging Face Spaces!
  const freeFluxRes = await tryFreeFluxKontextSpace({
    base64Data,
    mimeType,
    prompt,
    timeoutMs,
  });
  if (freeFluxRes?.image) return freeFluxRes;

  return {
    image: null,
    provider: null,
    quotaRequired: Boolean(freeFluxRes?.quotaRequired),
    error:
      freeFluxRes?.error ||
      geminiRes?.error ||
      "Máy chủ ghép tóc AI miễn phí đang tạm bận, bạn thử bấm lại sau ít phút.",
  };
}
