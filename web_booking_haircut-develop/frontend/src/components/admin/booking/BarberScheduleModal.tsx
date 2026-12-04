import { useState, useEffect } from "react";
import {
  Modal,
  DatePicker,
  Select,
  Spin,
  message,
  Tooltip,
} from "antd";
import {
 CalendarOutlined,
  ClockCircleOutlined,
  CheckCircleFilled,
} from "@ant-design/icons";
import dayjs from "dayjs";
import { useBarbers } from "../../../hooks/useBarbers";
import { useAvailableSlots } from "../../../hooks/useBookingQueries";
import { useAssignBarber, useRescheduleBooking } from "../../../hooks/useBookings";
import type { IEmployee } from "../../../types/employee.type";
import { useLanguage } from "../../../contexts/LanguageContext";

interface BarberScheduleModalProps {
  open: boolean;
  onClose: () => void;
  booking: any;
  mode: "REASSIGN" | "RESCHEDULE";
  onSuccess?: () => void;
}

export default function BarberScheduleModal({
  open,
  onClose,
  booking,
  mode,
  onSuccess,
}: BarberScheduleModalProps) {
  const { t } = useLanguage();
  const [selectedBarberId, setSelectedBarberId] = useState<number | undefined>(undefined);
  const [selectedDate, setSelectedDate] = useState<string>("");
  const [selectedTime, setSelectedTime] = useState<string>("");

  const { data: barbers = [], isLoading: isLoadingBarbers } = useBarbers();
  const assignBarberMutation = useAssignBarber();
  const rescheduleMutation = useRescheduleBooking();

  // Khởi tạo state khi mở modal
  useEffect(() => {
    if (open && booking) {
      const initBarberId = mode === "REASSIGN" ? undefined : (booking.barberId || booking.barber_id);
      setSelectedBarberId(initBarberId);
      setSelectedDate(booking.bookingDate || dayjs().format("YYYY-MM-DD"));
      setSelectedTime(booking.startTime ? booking.startTime.slice(0, 5) : "");
    }
  }, [open, booking, mode]);

  const serviceIds =
    booking?.bookingServices?.map((s: any) => s.serviceId || s.service?.id || s.id) ||
    booking?.services?.map((s: any) => s.serviceId || s.id) ||
    booking?.service_ids ||
    booking?.serviceIds ||
    [];

  const { data: availableSlots = [], isFetching: isFetchingSlots } = useAvailableSlots({
    barberId: selectedBarberId,
    date: selectedDate,
    duration: booking?.totalDuration || 30,
    serviceIds,
    excludeBookingId: booking?.id,
  });

  const isPending = assignBarberMutation.isPending || rescheduleMutation.isPending;

  const handleSubmit = async () => {
    if (!booking) return;

    if (!selectedBarberId) {
      message.warning(t("Vui lòng chọn Barber phụ trách!", "Please select a barber!"));
      return;
    }

    const currentBarberId = booking.barberId || booking.barber_id;
    const currentDate = booking.bookingDate;
    const currentTime = booking.startTime ? booking.startTime.slice(0, 5) : "";

    const isBarberChanged = selectedBarberId !== currentBarberId;
    const isTimeChanged =
      (selectedDate && selectedDate !== currentDate) ||
      (selectedTime && selectedTime !== currentTime);

    if (!isBarberChanged && !isTimeChanged) {
      message.warning(t("Vui lòng chọn thay đổi mới (Barber hoặc thời gian hẹn)!", "Please select a new change (barber or appointment time)!"));
      return;
    }

    if (isTimeChanged) {
      if (!selectedDate || !selectedTime) {
        message.warning(t("Vui lòng chọn đầy đủ ngày và giờ hẹn mới!", "Please select both the new date and time!"));
        return;
      }
      rescheduleMutation.mutate(
        {
          id: booking.id,
          payload: {
            bookingDate: selectedDate,
            startTime: selectedTime,
            endTime: "",
            barberId: selectedBarberId,
          },
        },
        {
          onSuccess: () => {
            message.success(
              isBarberChanged
                ? t("Đổi Barber và dời lịch hẹn thành công!", "Barber reassigned and appointment rescheduled successfully!")
                : t("Dời lịch hẹn sang thời gian mới thành công!", "Appointment rescheduled successfully!")
            );
            onSuccess?.();
            onClose();
          },
          onError: (err: any) => {
            message.error(err?.response?.data?.message || err?.message || t("Cập nhật lịch hẹn thất bại!", "Failed to update appointment!"));
          },
        }
      );
    } else {
      assignBarberMutation.mutate(
        { id: booking.id, barberId: selectedBarberId },
        {
          onSuccess: () => {
            message.success(t("Đổi Barber phụ trách lịch hẹn thành công!", "Barber reassigned successfully!"));
            onSuccess?.();
            onClose();
          },
          onError: (err: any) => {
            message.error(err?.response?.data?.message || err?.message || t("Đổi Barber thất bại!", "Failed to reassign barber!"));
          },
        }
      );
    }
  };

  const titleText =
    mode === "REASSIGN"
      ? t("Đổi Barber phụ trách lịch hẹn", "Reassign Barber")
      : t("Dời lịch hẹn sang ngày/giờ khác", "Reschedule Appointment");

  return (
    <Modal
      open={open}
      onCancel={onClose}
      onOk={handleSubmit}
      confirmLoading={isPending}
      title={
        <div className="flex items-center gap-2 text-lg font-bold text-gray-800">
          {mode === "REASSIGN" ? "✂️ " : "📅 "}
          {titleText}
        </div>
      }
      width={600}
      destroyOnClose
      okText={t("Xác nhận thay đổi", "Confirm Changes")}
      cancelText={t("Hủy bỏ", "Cancel")}
      okButtonProps={{
        className: "bg-indigo-600 hover:bg-indigo-700 font-medium h-10 px-5 rounded-lg",
      }}
      cancelButtonProps={{
        className: "h-10 px-4 rounded-lg font-medium",
      }}
    >
      <div className="flex flex-col gap-5 py-3">
        {/* Thông tin lịch gốc */}
        <div className="bg-gray-50 border border-gray-200 rounded-xl p-3 flex items-center justify-between text-sm">
          <div>
            <span className="text-gray-500 block text-xs">{t("Lịch hẹn hiện tại", "Current Appointment")}</span>
            <span className="font-semibold text-gray-800">
              #{booking?.bookingCode || booking?.id} - {booking?.customerName}
            </span>
          </div>
          <div className="text-right">
            <span className="text-gray-500 block text-xs">{t("Thợ hiện tại & Thời gian", "Current Barber & Time")}</span>
            <span className="font-semibold text-indigo-600">
              {booking?.barberName} ({booking?.startTime?.slice(0, 5)} -{" "}
              {dayjs(booking?.bookingDate).format("DD/MM/YYYY")})
            </span>
          </div>
        </div>

        {/* Chọn Barber */}
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2">
            {t("Chọn Barber phụ trách:", "Select Barber:")}
          </label>
          {isLoadingBarbers ? (
            <Spin />
          ) : (
            <Select
              className="w-full h-11"
              placeholder={t("Chọn Barber", "Select Barber")}
              value={selectedBarberId}
              onChange={(val) => setSelectedBarberId(val)}
              showSearch
              optionFilterProp="label"
              options={barbers.map((b: IEmployee) => {
                const isCurrent =
                  (b.barberId ?? b.id) === (booking?.barberId || booking?.barber_id);
                return {
                  value: b.barberId ?? b.id,
                  label: `${b.fullName || b.full_name} ${
                    b.averageRating ? `(⭐ ${b.averageRating})` : ""
                  } ${isCurrent ? t("- (Thợ hiện tại)", "- (Current barber)") : ""}`,
                  disabled: mode === "REASSIGN" && isCurrent,
                };
              })}
            />
          )}
        </div>

        {/* Chọn ngày & giờ - hiển thị ở cả 2 chế độ (REASSIGN và RESCHEDULE) để kiểm tra lịch trống */}
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center gap-1.5">
            <CalendarOutlined className="text-blue-500" /> {t("Chọn ngày hẹn:", "Select Date:")}
          </label>
          <DatePicker
            className="w-full h-11 rounded-lg"
            value={selectedDate ? dayjs(selectedDate) : null}
            onChange={(date) => {
              const newDateStr = date ? date.format("YYYY-MM-DD") : "";
              setSelectedDate(newDateStr);
              setSelectedTime(""); // Reset giờ khi đổi ngày
            }}
            format="DD/MM/YYYY"
            disabledDate={(current) => {
              const today = dayjs().startOf("day");
              const maxDate = today.add(14, "day");
              return current && (current < today || current > maxDate);
            }}
          />
        </div>

        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center gap-1.5">
            <ClockCircleOutlined className="text-blue-500" /> {t("Chọn khung giờ:", "Select Time Slot:")}
          </label>

          {!selectedBarberId ? (
            <div className="p-4 bg-indigo-50 border border-indigo-200 rounded-lg text-indigo-700 text-sm text-center">
              {t("Vui lòng chọn Barber phía trên để xem các khung giờ rảnh khả dụng.", "Please select a barber above to view available time slots.")}
            </div>
          ) : isFetchingSlots ? (
            <div className="py-6 text-center text-gray-400">
              <Spin size="small" /> {t("Đang kiểm tra khung giờ rảnh...", "Checking available time slots...")}
            </div>
          ) : availableSlots.length === 0 ? (
            <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg text-amber-700 text-sm text-center">
              {t("Không có khung giờ khả dụng cho ngày được chọn. Vui lòng thử ngày hoặc thợ khác.", "No available time slots for the selected date. Please try another date or barber.")}
            </div>
          ) : (
            <div className="grid grid-cols-4 sm:grid-cols-5 gap-2 max-h-48 overflow-y-auto p-1 border border-gray-100 rounded-lg bg-gray-50/50">
              {availableSlots.map((slot: any) => {
                const cleanSlotTime = (slot.startTime || slot.time || "").slice(0, 5);
                const isSelected = selectedTime?.slice(0, 5) === cleanSlotTime;
                const isAvailable = slot.isAvailable ?? slot.is_available ?? true;
                return (
                  <Tooltip
                    key={cleanSlotTime}
                    title={
                      !isAvailable
                        ? slot.reason || t("Khung giờ đã có khách hoặc không hợp lệ", "Slot is already booked or unavailable")
                        : t("Chọn khung giờ này", "Select this time slot")
                    }
                  >
                    <button
                      type="button"
                      disabled={!isAvailable}
                      onClick={() => setSelectedTime(cleanSlotTime)}
                      style={
                        isSelected
                          ? {
                              backgroundColor: "#2563eb",
                              color: "#ffffff",
                              borderColor: "#1d4ed8",
                              fontWeight: 700,
                              boxShadow: "0 2px 6px rgba(37, 99, 235, 0.4)",
                            }
                          : !isAvailable
                          ? { backgroundColor: "#f3f4f6", color: "#d1d5db" }
                          : { backgroundColor: "#ffffff", color: "#374151" }
                      }
                      className={`h-9 rounded-lg font-medium text-xs flex items-center justify-center transition-all border ${
                        isSelected
                          ? "ring-2 ring-blue-400 font-bold"
                          : isAvailable
                          ? "border-gray-300 hover:border-blue-500 hover:bg-blue-50"
                          : "border-gray-200 cursor-not-allowed"
                      }`}
                    >
                      {isSelected && <CheckCircleFilled className="mr-1" />}
                      {cleanSlotTime}
                    </button>
                  </Tooltip>
                );
              })}
            </div>
          )}
        </div>

        <div className="text-xs text-gray-500 italic bg-blue-50/60 p-2.5 rounded-lg border border-blue-100">
          {t("* Hệ thống kiểm tra ca làm việc và lịch trống của Barber được chọn. Bạn có thể chọn giữ nguyên giờ gốc hoặc dời sang thời gian mới khả dụng.", "* The system checks the selected barber's work shift and availability. You can keep the original time or move to a new available slot.")}
        </div>
      </div>
    </Modal>
  );
}
