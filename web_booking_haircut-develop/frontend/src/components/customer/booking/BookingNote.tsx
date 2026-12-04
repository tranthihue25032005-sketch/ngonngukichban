import { useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { useBooking } from "../../../contexts/useBooking";
import { useLanguage } from "../../../contexts/LanguageContext";

interface BookingNoteProps {
  title?: string;
}

const NOTE_MAX = 250;

export default function BookingNote({ title }: BookingNoteProps) {
  const { t } = useLanguage();
  const resolvedTitle = title ?? t("Ghi chú", "Notes");
  const { note, setNote } = useBooking();
  const [searchParams] = useSearchParams();

  useEffect(() => {
    const rawNote = searchParams.get("note");
    if (!note && rawNote) {
      setNote(rawNote);
    }
  }, [searchParams, note, setNote]);

  const atLimit = note.length >= NOTE_MAX;

  return (
    <>
      <div className="bn-card">
        <div className="bn-header">
          <span className="bn-bar" />
          <h2 className="bn-title">{resolvedTitle}</h2>
        </div>

        <textarea
          rows={4}
          maxLength={NOTE_MAX}
          placeholder={t("Nhập ghi chú cho barber...", "Leave a note for your barber...")}
          className="bn-textarea"
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />

        <div className="bn-meta">
          <p className="bn-hint">
            {t("Ghi chú sẽ được gửi đến barber để phục vụ bạn tốt hơn.", "Your note will be sent to your barber so they can serve you better.")}
          </p>
          <span className={`bn-counter${atLimit ? " is-at-limit" : ""}`}>
            {note.length}/{NOTE_MAX}
          </span>
        </div>
      </div>
    </>
  );
}
