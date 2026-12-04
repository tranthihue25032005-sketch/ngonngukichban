import { useMemo } from "react";
import { useBooking } from "../../../contexts/useBooking";
import { useLanguage } from "../../../contexts/LanguageContext";
import {
  formatDate,
  getToday,
  getVietnameseDayIndex,
  addDays,
  isSameDay,
} from "../../../lib/helper";
import {
  BOOKING_WINDOW_DAYS,
  VISIBLE_DAY_COUNT,
  WEEK_DAY_LABELS,
} from "../../../lib/constants";

interface BookingDateProps {
  title?: string;
}

const WEEK_DAY_LABELS_EN = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

// Thành phần chọn ngày cắt tóc (hỗ trợ date picker và 7 ngày gần nhất)
export default function BookingDate({ title }: BookingDateProps) {
  const { t } = useLanguage();
  const resolvedTitle = title ?? t("Chọn ngày", "Choose a date");
  const { selectedDate, setSelectedDate } = useBooking();

  const today = useMemo(() => getToday(), []);
  const minDate = useMemo(() => formatDate(today), [today]);
  const maxDate = useMemo(
    () => formatDate(addDays(today, BOOKING_WINDOW_DAYS)),
    [today],
  );

  const visibleDays = useMemo(
    () =>
      Array.from({ length: VISIBLE_DAY_COUNT }, (_, i) => addDays(today, i)),
    [today],
  );

  return (
    <>
      <div className="bd-card">
        <div className="bd-header">
          <span className="bd-bar" />
          <h2 className="bd-title">{resolvedTitle}</h2>
        </div>

        <div className="bd-input-wrap">
          <label className="bd-label" htmlFor="booking-date">
            {t("Ngày đặt lịch", "Appointment date")}
          </label>
          <input
            id="booking-date"
            type="date"
            className="bd-input"
            value={selectedDate}
            min={minDate}
            max={maxDate}
            onChange={(e) => setSelectedDate(e.target.value)}
          />
          <p className="bd-hint">
            {t(`Có thể đặt trước tối đa ${BOOKING_WINDOW_DAYS} ngày.`, `You can book up to ${BOOKING_WINDOW_DAYS} days in advance.`)}
          </p>
        </div>

        <div className="bd-week">
          {visibleDays.map((d) => {
            const key = formatDate(d);
            const isSelected = selectedDate === key;
            return (
              <button
                key={key}
                type="button"
                className={`bd-day${isSelected ? " is-selected" : ""}`}
                onClick={() => setSelectedDate(key)}
                aria-pressed={isSelected}
              >
                <span className="bd-day-label">
                  {t(WEEK_DAY_LABELS[getVietnameseDayIndex(d)], WEEK_DAY_LABELS_EN[getVietnameseDayIndex(d)])}
                </span>
                <span className="bd-day-number">
                  {isSameDay(d, today) ? t("H.nay", "Today") : d.getDate()}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </>
  );
}