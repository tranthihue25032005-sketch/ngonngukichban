type IconKind = "user" | "calendar" | "clock";

interface SummaryIconProps {
  kind: IconKind;
}

const PATHS: Record<IconKind, string> = {
  user: "M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z",
  calendar:
    "M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z",
  clock: "M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z",
};

const ICON_STYLE: React.CSSProperties = {
  width: 20,
  height: 20,
  color: "#C8A97E",
  flexShrink: 0,
};

export default function SummaryIcon({ kind }: SummaryIconProps) {
  return (
    <svg
      style={ICON_STYLE}
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={2}
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d={PATHS[kind]}
      />
    </svg>
  );
}
