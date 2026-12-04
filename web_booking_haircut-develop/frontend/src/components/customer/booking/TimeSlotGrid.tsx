import { useEffect } from "react";
import { useBooking } from "../../../contexts/useBooking";
import { useLanguage } from "../../../contexts/LanguageContext";
import { useAvailableSlots } from "../../../hooks/useBookingQueries";
import {
  SLOT_STATE_LABELS,
  allSlotsLocked,
  isEmptySchedule,
} from "../../../lib/helper";

interface TimeSlotGridProps {
  title?: string;
}

// Hiển thị lưới khung giờ trống của barber trong ngày đã chọn
export default function TimeSlotGrid({
  title: titleProp,
}: TimeSlotGridProps) {
  const { t } = useLanguage();
  const title = titleProp ?? t("Chọn khung giờ", "Choose a time slot");
  const slotLabelsEn: Record<string, string> = {
    booked: "Already booked",
    past: "Outside working hours",
    too_close_to_end: "Not enough time for the service",
  };
  const {
    selectedBarber,
    selectedDate,
    selectedTime,
    setSelectedTime,
    totalDuration,
    barberDuration,
    selectedServiceIds,
  } = useBooking();

  const { data: slots = [], isLoading, isFetching } = useAvailableSlots({
    barberId: selectedBarber?.id,
    date: selectedDate,
    duration: barberDuration,
    serviceIds: selectedServiceIds,
  });

  // Nếu slot đã chọn không còn khả dụng (ví dụ: đổi dịch vụ làm tăng thời gian), tự động reset
  useEffect(() => {
    if (selectedTime) {
      if (slots.length === 0) {
        setSelectedTime("");
      } else {
        const currentSlot = slots.find(s => s.startTime === selectedTime);
        if (!currentSlot || !currentSlot.isAvailable) {
          setSelectedTime("");
        }
      }
    }
  }, [slots, selectedTime, setSelectedTime]);

  // Empty state khi thiếu điều kiện kích hoạt hook
  if (!selectedDate) {
    return (
      <SlotCard title={title}>
        <EmptyHint>{t("Chọn ngày để xem khung giờ trống.", "Choose a date to see available time slots.")}</EmptyHint>
      </SlotCard>
    );
  }
  if (totalDuration <= 0) {
    return (
      <SlotCard title={title}>
        <EmptyHint>{t("Chọn ít nhất 1 dịch vụ để xem khung giờ.", "Select at least 1 service to see time slots.")}</EmptyHint>
      </SlotCard>
    );
  }
  if (isLoading) {
    return (
      <SlotCard title={title}>
        <EmptyHint>{t("Đang tải khung giờ...", "Loading time slots...")}</EmptyHint>
      </SlotCard>
    );
  }
  if (isEmptySchedule(slots)) {
    return (
      <SlotCard title={title}>
        <EmptyHint>{selectedBarber ? t(`${selectedBarber.employee?.user?.fullName || 'Barber'} không có lịch làm việc ngày này.`, `${selectedBarber.employee?.user?.fullName || 'Barber'} has no working schedule on this day.`) : t("Không có thợ nào có lịch làm việc trong ngày này.", "No barbers are scheduled to work on this day.")}</EmptyHint>
      </SlotCard>
    );
  }
  if (allSlotsLocked(slots)) {
    // Nếu tất cả các khung giờ đều bị khóa, đặc biệt là do thời lượng quá dài (quá giờ làm việc hoặc kẹt lịch)
    const hasTimeIssue = slots.some(s => s.reason === "too_close_to_end" || s.reason === "booked");
    return (
      <SlotCard title={title}>
        <EmptyHint>
          {hasTimeIssue ? (
            <>
              <strong style={{ color: "#ef4444" }}>{t("Lỗi: Thời gian không phù hợp.", "Error: Time not suitable.")}</strong>
              <br />
              {t(`Gói dịch vụ bạn chọn cần ${totalDuration} phút, nhưng không có khung giờ nào trống đủ liên tục để thực hiện trong ngày này. Vui lòng giảm bớt dịch vụ hoặc đổi ngày khác.`, `The services you selected need ${totalDuration} minutes, but there is no continuous open time slot long enough on this day. Please reduce your services or choose another day.`)}
            </>
          ) : (
            t("Đã hết khung giờ trống phù hợp trong ngày.", "No suitable time slots left today.")
          )}
        </EmptyHint>
      </SlotCard>
    );
  }

  return (
    <SlotCard title={title}>
      <div className="tg-grid">
        {slots.map((slot) => {
          const isSelected = selectedTime === slot.startTime;
          const isLocked = !slot.isAvailable;
          const label = slot.reason ? t(SLOT_STATE_LABELS[slot.reason as keyof typeof SLOT_STATE_LABELS], slotLabelsEn[slot.reason] ?? SLOT_STATE_LABELS[slot.reason as keyof typeof SLOT_STATE_LABELS]) : undefined;
          return (
            <button
              key={slot.startTime}
              type="button"
              className={`tg-slot${isSelected ? " is-selected" : ""}${
                isLocked ? " is-locked" : ""
              }`}
              disabled={isLocked}
              onClick={() => !isLocked && setSelectedTime(slot.startTime)}
              title={label}
              aria-pressed={isSelected}
            >
              {slot.startTime}
            </button>
          );
        })}
      </div>
      <Legend />
    </SlotCard>
  );
}

function SlotCard({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  const { t } = useLanguage();
  return (
    <>

      <div className="tg-card">
        <div className="tg-header">
          <div className="tg-header-left">
            <span className="tg-bar" />
            <h2 className="tg-title">{title}</h2>
          </div>
          <span className="tg-sub">{t("Buổi sáng & chiều", "Morning & afternoon")}</span>
        </div>
        {children}
      </div>
    </>
  );
}

function EmptyHint({ children }: { children: React.ReactNode }) {
  return <div className="tg-empty">{children}</div>;
}

function Legend() {
  const { t } = useLanguage();
  return (
    <div className="tg-legend">
      <div className="tg-legend-item">
        <span className="tg-legend-swatch" />
        <span className="tg-legend-label">{t("Còn trống", "Available")}</span>
      </div>
      <div className="tg-legend-item">
        <span className="tg-legend-swatch is-selected" />
        <span className="tg-legend-label">{t("Đang chọn", "Selected")}</span>
      </div>
      <div className="tg-legend-item">
        <span className="tg-legend-swatch is-locked" />
        <span className="tg-legend-label">{t("Không khả dụng", "Unavailable")}</span>
      </div>
    </div>
  );
}