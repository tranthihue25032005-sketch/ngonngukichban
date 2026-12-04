import type { ReactElement } from "react";
import { useLanguage, type Lang } from "../../contexts/LanguageContext";
import "../../assets/language-switcher.css";

// Cờ vẽ bằng SVG (emoji cờ không hiển thị trên Windows)
const FlagVN = () => (
  <svg viewBox="0 0 30 20" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="30" height="20" fill="#da251d" />
    <polygon
      fill="#ffff00"
      points="15,4 16.76,9.12 22.18,9.2 17.84,12.44 19.44,17.6 15,14.5 10.56,17.6 12.16,12.44 7.82,9.2 13.24,9.12"
    />
  </svg>
);

const FlagUK = () => (
  <svg viewBox="0 0 60 40" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="60" height="40" fill="#012169" />
    <path d="M0,0 L60,40 M60,0 L0,40" stroke="#fff" strokeWidth="8" />
    <path d="M0,0 L60,40 M60,0 L0,40" stroke="#c8102e" strokeWidth="3" />
    <path d="M30,0 V40 M0,20 H60" stroke="#fff" strokeWidth="13" />
    <path d="M30,0 V40 M0,20 H60" stroke="#c8102e" strokeWidth="7.5" />
  </svg>
);

const OPTIONS: { code: Lang; label: string; Flag: () => ReactElement }[] = [
  { code: "vi", label: "Tiếng Việt", Flag: FlagVN },
  { code: "en", label: "English", Flag: FlagUK },
];

export default function LanguageSwitcher({ variant = "dark" }: { variant?: "dark" | "light" }) {
  const { lang, setLang } = useLanguage();

  return (
    <div className={`vf-lang-switch${variant === "light" ? " is-light" : ""}`} role="group" aria-label="Language">
      {OPTIONS.map(({ code, label, Flag }) => (
        <button
          key={code}
          type="button"
          className={`vf-lang-btn${lang === code ? " is-active" : ""}`}
          onClick={() => setLang(code)}
          title={label}
          aria-label={label}
          aria-pressed={lang === code}
        >
          <Flag />
        </button>
      ))}
    </div>
  );
}
