import { useCallback, useEffect, useRef, useState } from "react";
import axiosClient from "../api/axiosClient";
import { tl, useLanguage } from "../contexts/LanguageContext";

export type VoiceProvider = "google" | "gemini";

interface UseVoiceAssistantOptions {
  lang?: string;
  onFinalResult: (text: string) => void;
  onError?: (message: string) => void;
}

const MAX_SPEECH_CHARS = 600;

// Chuyển markdown/emoji/link của câu trả lời AI thành văn bản sạch để đọc to
function toSpeakableText(raw: string, english = false): string {
  return raw
    .replace(/\[IMAGE\][^\s]*/g, " ")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/https?:\/\/\S+/g, " ")
    .replace(/[`*_#>~|]/g, " ")
    .replace(/^\s*[-•]\s+/gm, "")
    .replace(/(\d)\.(\d{3})/g, "$1$2")
    .replace(/(\d+)\s*VND/gi, english ? "$1 Vietnamese dong" : "$1 đồng")
    .replace(/(\d+)\s*đ\b/gi, english ? "$1 Vietnamese dong" : "$1 đồng")
    .replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

// Chia câu dài thành các đoạn ngắn để phát sớm và nhẹ máy chủ
function splitIntoChunks(text: string, maxLen = 170): string[] {
  const sentences = text.match(/[^.!?;:\n]+[.!?;:]?/g) || [text];
  const chunks: string[] = [];
  let current = "";
  for (const s of sentences) {
    const piece = s.trim();
    if (!piece) continue;
    if ((current + " " + piece).trim().length > maxLen && current) {
      chunks.push(current.trim());
      current = piece;
    } else {
      current = (current + " " + piece).trim();
    }
  }
  if (current) chunks.push(current.trim());
  return chunks;
}

// Giới hạn độ dài đọc: cắt ở cuối câu gần nhất
function capSpeech(text: string, max = MAX_SPEECH_CHARS): string {
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  const lastStop = Math.max(cut.lastIndexOf("."), cut.lastIndexOf("!"), cut.lastIndexOf("?"));
  return (lastStop > max * 0.5 ? cut.slice(0, lastStop + 1) : cut).trim();
}

export function useVoiceAssistant({ onFinalResult, onError }: UseVoiceAssistantOptions) {
  // Ngôn ngữ nhận giọng / đọc giọng theo ngôn ngữ giao diện đang chọn
  const { lang: uiLang } = useLanguage();
  const isEn = uiLang === "en";
  const lang = isEn ? "en-US" : "vi-VN";
  const apiLang = isEn ? "en" : "vi";
  const SpeechRecognitionCtor: any =
    typeof window !== "undefined"
      ? (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
      : null;
  const recognitionSupported = Boolean(SpeechRecognitionCtor);
  const browserTts = typeof window !== "undefined" && "speechSynthesis" in window;
  // Giọng đọc phát từ máy chủ (chị Google / Gemini) nên trình duyệt nào cũng dùng được
  const ttsSupported = typeof window !== "undefined" && typeof Audio !== "undefined";

  const [isListening, setIsListening] = useState(false);
  const [interim, setInterim] = useState("");
  const [isSpeaking, setIsSpeaking] = useState(false);

  const recognitionRef = useRef<any>(null);
  const finalTextRef = useRef("");
  const speakRunIdRef = useRef(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const objectUrlsRef = useRef<Set<string>>(new Set());
  const onFinalRef = useRef(onFinalResult);
  const onErrorRef = useRef(onError);
  onFinalRef.current = onFinalResult;
  onErrorRef.current = onError;

  const releaseUrl = useCallback((url: string | null | undefined) => {
    if (!url) return;
    URL.revokeObjectURL(url);
    objectUrlsRef.current.delete(url);
  }, []);

  const stopSpeaking = useCallback(() => {
    speakRunIdRef.current += 1;
    if (audioRef.current) {
      try {
        audioRef.current.pause();
      } catch {
        // bỏ qua
      }
      audioRef.current = null;
    }
    if (browserTts) window.speechSynthesis.cancel();
    setIsSpeaking(false);
  }, [browserTts]);

  // Dự phòng: đọc bằng giọng có sẵn của trình duyệt khi máy chủ giọng nói không phản hồi
  const speakWithBrowser = useCallback(
    (text: string, runId: number) => {
      if (!browserTts) {
        setIsSpeaking(false);
        return;
      }
      const voices = window.speechSynthesis.getVoices();
      const voice = isEn
        ? voices.find((v) => v.lang.toLowerCase().replace("_", "-") === "en-us") ||
          voices.find((v) => v.lang.toLowerCase().startsWith("en")) ||
          null
        : voices.find((v) => v.lang.toLowerCase() === "vi-vn") ||
          voices.find((v) => v.lang.toLowerCase().startsWith("vi")) ||
          null;
      const chunks = splitIntoChunks(text);
      const speakChunk = (index: number) => {
        if (speakRunIdRef.current !== runId) return;
        if (index >= chunks.length) {
          setIsSpeaking(false);
          return;
        }
        const utter = new SpeechSynthesisUtterance(chunks[index]);
        utter.lang = lang;
        if (voice) utter.voice = voice;
        utter.onstart = () => {
          if (speakRunIdRef.current === runId) setIsSpeaking(true);
        };
        utter.onend = () => speakChunk(index + 1);
        utter.onerror = () => {
          if (speakRunIdRef.current === runId) setIsSpeaking(false);
        };
        window.speechSynthesis.speak(utter);
      };
      speakChunk(0);
    },
    [browserTts, lang, isEn]
  );

  const fetchSpeechUrl = useCallback(async (text: string, provider: VoiceProvider): Promise<string> => {
    const res = await axiosClient.post(
      "/ai/tts",
      { text, provider, lang: apiLang },
      { responseType: "blob", timeout: 40000 }
    );
    const url = URL.createObjectURL(res.data as Blob);
    objectUrlsRef.current.add(url);
    return url;
  }, [apiLang]);

  const playUrl = useCallback(
    (url: string, runId: number) =>
      new Promise<boolean>((resolve) => {
        if (speakRunIdRef.current !== runId) {
          releaseUrl(url);
          resolve(false);
          return;
        }
        const audio = new Audio(url);
        audioRef.current = audio;
        const finish = (ok: boolean) => {
          releaseUrl(url);
          if (audioRef.current === audio) audioRef.current = null;
          resolve(ok);
        };
        audio.onended = () => finish(true);
        audio.onerror = () => finish(false);
        audio.play().catch(() => finish(false));
      }),
    [releaseUrl]
  );

  // Đọc to: giọng "chị Google" (mặc định, rất nhanh) hoặc giọng Gemini AI (tự nhiên)
  const speak = useCallback(
    async (rawText: string, provider: VoiceProvider = "google") => {
      if (!ttsSupported) return;
      const text = capSpeech(toSpeakableText(rawText, isEn));
      if (!text) return;

      stopSpeaking();
      const runId = speakRunIdRef.current;
      setIsSpeaking(true);

      // Gemini đọc 1 lần cả đoạn để giữ nguyên chất giọng; Google chia đoạn để phát sớm
      const chunks = provider === "gemini" ? [text] : splitIntoChunks(text, 170);

      try {
        let nextPromise: Promise<string> = fetchSpeechUrl(chunks[0], provider);
        for (let i = 0; i < chunks.length; i++) {
          const url = await nextPromise;
          if (speakRunIdRef.current !== runId) {
            releaseUrl(url);
            return;
          }
          if (i + 1 < chunks.length) {
            nextPromise = fetchSpeechUrl(chunks[i + 1], provider);
            // tránh lỗi "unhandled rejection" khi người dùng ngắt giữa chừng
            nextPromise.catch(() => undefined);
          }
          const ok = await playUrl(url, runId);
          if (!ok && speakRunIdRef.current === runId) {
            // phát lỗi (ví dụ trình duyệt chặn tự phát) -> dùng giọng trình duyệt cho phần còn lại
            speakWithBrowser(chunks.slice(i).join(" "), runId);
            return;
          }
        }
        if (speakRunIdRef.current === runId) setIsSpeaking(false);
      } catch {
        if (speakRunIdRef.current === runId) speakWithBrowser(text, runId);
      }
    },
    [ttsSupported, isEn, stopSpeaking, fetchSpeechUrl, playUrl, releaseUrl, speakWithBrowser]
  );

  const stopListening = useCallback(() => {
    try {
      recognitionRef.current?.stop();
    } catch {
      // bỏ qua
    }
  }, []);

  const startListening = useCallback(() => {
    if (!recognitionSupported) {
      onErrorRef.current?.(tl("Trình duyệt chưa hỗ trợ nhận giọng nói. Bạn hãy dùng Chrome hoặc Edge nhé.", "Your browser does not support speech recognition. Please use Chrome or Edge."));
      return;
    }
    // Dừng đọc để micro không thu lại chính giọng của trợ lý
    stopSpeaking();

    try {
      recognitionRef.current?.abort();
    } catch {
      // bỏ qua
    }

    const recognition = new SpeechRecognitionCtor();
    recognition.lang = lang;
    recognition.interimResults = true;
    recognition.continuous = false;
    recognition.maxAlternatives = 1;
    finalTextRef.current = "";

    recognition.onstart = () => {
      setIsListening(true);
      setInterim("");
    };

    recognition.onresult = (event: any) => {
      let interimText = "";
      let finalText = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        const transcript: string = result[0]?.transcript || "";
        if (result.isFinal) finalText += transcript;
        else interimText += transcript;
      }
      if (finalText) finalTextRef.current += finalText;
      setInterim((finalTextRef.current + " " + interimText).trim());
    };

    recognition.onerror = (event: any) => {
      const code = event?.error;
      if (code === "not-allowed" || code === "service-not-allowed") {
        onErrorRef.current?.(tl("Bạn chưa cho phép dùng micro. Hãy bấm biểu tượng khóa trên thanh địa chỉ để cấp quyền.", "Microphone access is blocked. Click the lock icon in the address bar to allow it."));
      } else if (code === "audio-capture") {
        onErrorRef.current?.(tl("Không tìm thấy micro trên thiết bị của bạn.", "No microphone was found on your device."));
      } else if (code === "network") {
        onErrorRef.current?.(tl("Nhận giọng nói cần kết nối Internet. Bạn kiểm tra mạng rồi thử lại nhé.", "Speech recognition needs an Internet connection. Please check your network and try again."));
      } else if (code === "no-speech") {
        onErrorRef.current?.(tl("Mình chưa nghe thấy bạn nói gì, bạn thử lại nhé.", "I didn't hear anything. Please try again."));
      }
    };

    recognition.onend = () => {
      setIsListening(false);
      setInterim("");
      const text = finalTextRef.current.trim();
      finalTextRef.current = "";
      recognitionRef.current = null;
      if (text) onFinalRef.current(text);
    };

    recognitionRef.current = recognition;
    try {
      recognition.start();
    } catch {
      setIsListening(false);
    }
  }, [recognitionSupported, SpeechRecognitionCtor, lang, stopSpeaking]);

  // Nạp danh sách giọng của trình duyệt (chỉ dùng cho phương án dự phòng)
  useEffect(() => {
    if (!browserTts) return;
    const load = () => window.speechSynthesis.getVoices();
    load();
    window.speechSynthesis.addEventListener?.("voiceschanged", load);
    return () => window.speechSynthesis.removeEventListener?.("voiceschanged", load);
  }, [browserTts]);

  // Dọn dẹp khi gỡ component
  useEffect(() => {
    const urls = objectUrlsRef.current;
    return () => {
      try {
        recognitionRef.current?.abort();
      } catch {
        // bỏ qua
      }
      speakRunIdRef.current += 1;
      try {
        audioRef.current?.pause();
      } catch {
        // bỏ qua
      }
      urls.forEach((u) => URL.revokeObjectURL(u));
      urls.clear();
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  return {
    recognitionSupported,
    ttsSupported,
    isListening,
    interim,
    isSpeaking,
    startListening,
    stopListening,
    speak,
    stopSpeaking,
  };
}
