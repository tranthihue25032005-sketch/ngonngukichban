import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

import { translateText } from "../lib/translations";

export type Lang = "vi" | "en";

interface LanguageContextValue {
  lang: Lang;
  setLang: (lang: Lang) => void;
  // t("Tiếng Việt", "English") -> trả về chuỗi theo ngôn ngữ đang chọn
  t: (vi: string, en: string) => string;
  // tr("chuỗi tiếng Việt") -> tra từ điển dịch cho dữ liệu dạng danh sách
  tr: (vi: string) => string;
}

const STORAGE_KEY = "vf_lang";

const LanguageContext = createContext<LanguageContextValue>({
  lang: "vi",
  setLang: () => {},
  t: (vi) => vi,
  tr: (vi) => vi,
});

const readStoredLang = (): Lang => {
  try {
    return localStorage.getItem(STORAGE_KEY) === "en" ? "en" : "vi";
  } catch {
    return "vi";
  }
};

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(readStoredLang);

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      /* bỏ qua */
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const value = useMemo<LanguageContextValue>(
    () => ({ lang, setLang, t: (vi, en) => (lang === "en" ? en : vi), tr: (vi) => translateText(vi, lang) }),
    [lang, setLang]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

// Dùng ngoài component (hook, service, callback): đọc ngôn ngữ hiện tại tại thời điểm gọi
// eslint-disable-next-line react-refresh/only-export-components
export const getLang = (): Lang => readStoredLang();

// eslint-disable-next-line react-refresh/only-export-components
export const tl = (vi: string, en: string): string => (readStoredLang() === "en" ? en : vi);

// eslint-disable-next-line react-refresh/only-export-components
export const useLanguage = () => useContext(LanguageContext);
