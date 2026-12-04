import { useState, useEffect } from "react";
import { Modal, Button, Spin, message, Radio } from "antd";
import {
  ScissorOutlined,
  CheckCircleFilled,
} from "@ant-design/icons";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { bookingService } from "../../../services/booking.service";
import { useBarbers } from "../../../hooks/useBarbers";
import type { IEmployee } from "../../../types/employee.type";
import { useLanguage } from "../../../contexts/LanguageContext";

interface ReassignBarberModalProps {
  open: boolean;
  onClose: () => void;
  booking: any;
  onSuccess?: () => void;
}

export default function ReassignBarberModal({
  open,
  onClose,
  booking,
  onSuccess,
}: ReassignBarberModalProps) {
  const { t } = useLanguage();
  const [selectedBarberId, setSelectedBarberId] = useState<number | undefined>(undefined);
  const queryClient = useQueryClient();

  const { data: barbers = [], isLoading: isLoadingBarbers } = useBarbers();

  useEffect(() => {
    if (open) {
      setSelectedBarberId(undefined);
    }
  }, [open, booking]);

  const currentBarberId = booking?.barberId || booking?.barber_id;

  // Kiểm tra tính khả dụng của TOÀN BỘ thợ
  const {
    data: checkResult,
    isFetching: isChecking,
  } = useQuery({
    queryKey: ["checkReassignBarber", booking?.id],
    queryFn: () => bookingService.checkReassignBarber(booking.id),
    enabled: !!booking?.id && open,
    retry: false,
  });

  const reassignMutation = useMutation({
    mutationFn: () => bookingService.assignBarber(booking.id, selectedBarberId!),
    onSuccess: () => {
      message.success(t("Đã tạo đề xuất đổi thợ thành công!", "Barber reassignment request created successfully!"));
      queryClient.invalidateQueries({ queryKey: ["admin-bookings"] });
      queryClient.invalidateQueries({ queryKey: ["booking-detail"] });
      if (onSuccess) onSuccess();
      onClose();
    },
    onError: (err: any) => {
      message.error(err?.response?.data?.message || t("Đổi thợ cắt tóc thất bại", "Failed to reassign barber"));
    },
  });

  const handleSubmit = () => {
    if (!selectedBarberId) return;
    reassignMutation.mutate();
  };

  const isSubmitDisabled =
    !selectedBarberId ||
    selectedBarberId === currentBarberId ||
    reassignMutation.isPending;

  return (
    <Modal
      title={
        <div className="flex items-center gap-2 text-lg font-bold text-gray-800 py-1">
          <ScissorOutlined className="text-amber-600 text-xl" />
          <span>{t("Đổi Barber Phụ Trách", "Reassign Barber")}</span>
        </div>
      }
      open={open}
      onCancel={onClose}
      footer={[
        <Button key="cancel" onClick={onClose} disabled={reassignMutation.isPending}>
          {t("Đóng", "Close")}
        </Button>,
        <Button
          key="submit"
          type="primary"
          className="bg-amber-600 hover:bg-amber-700 font-medium"
          disabled={isSubmitDisabled}
          loading={reassignMutation.isPending}
          onClick={handleSubmit}
        >
          {t("Xác nhận đổi Barber", "Confirm Barber Change")}
        </Button>,
      ]}
      destroyOnClose
      width={520}
    >
      <div className="py-2 space-y-5">
        <div className="space-y-3">
          <label className="block text-[16px] font-semibold text-gray-800 mb-2">
            {t("Chọn thợ cắt tóc thay thế:", "Select replacement barber:")}
          </label>
          
          {isLoadingBarbers || isChecking ? (
            <div className="py-8 text-center text-gray-500">
              <Spin size="large" />
              <div className="mt-3 font-medium">{t("Đang kiểm tra lịch làm việc của các thợ...", "Checking barbers' schedules...")}</div>
            </div>
          ) : (
            <div className="flex flex-col gap-2 max-h-[400px] overflow-y-auto pr-2">
              {(() => {
                const availableBarbers = barbers.filter((b: IEmployee) => {
                    const barberId = b.barberId ?? b.id;
                    const availability = checkResult?.barbersAvailability?.find((a: any) => a.barberId === barberId);
                    return availability?.isAvailable;
                });

                if (availableBarbers.length === 0) {
                    return (
                        <div className="py-6 text-center text-red-600 bg-red-50 rounded-xl border border-red-100">
                            {t("⚠️ Tất cả thợ đều đang bận hoặc không có ca làm việc vào khung giờ này, bạn vui lòng chuyển qua ngày khách hoặc chọn khung giờ khác.", "⚠️ All barbers are busy or off-duty during this time slot. Please choose another date or time slot.")}
                        </div>
                    );
                }

                return availableBarbers.map((b: IEmployee) => {
                  const barberId = b.barberId ?? b.id;
                  
                  return (
                    <div 
                      key={barberId}
                      onClick={() => setSelectedBarberId(barberId)}
                      className={`p-3 border rounded-xl flex flex-col transition-colors ${
                          selectedBarberId === barberId ? "bg-amber-50 border-amber-400 cursor-pointer shadow-sm" : "bg-white border-gray-200 hover:border-amber-300 cursor-pointer"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                              <Radio 
                                  checked={selectedBarberId === barberId} 
                                  className="pointer-events-none"
                              />
                              <span className="font-semibold text-gray-800 text-base">
                                  {b.fullName || b.full_name} {b.averageRating ? `(⭐ ${b.averageRating})` : ""}
                              </span>
                          </div>
                      </div>
                      <div className="mt-2.5 text-[13px] px-2.5 py-1.5 rounded-lg w-fit flex items-center gap-1.5 font-medium text-green-700 bg-green-100/70 border border-green-200/50">
                          <CheckCircleFilled />
                          <span>{t("Thợ có thể tiếp nhận lịch hẹn vào khung giờ này", "Available for this time slot")}</span>
                      </div>
                    </div>
                  );
                });
              })()}
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}
