import { useState, useEffect, useMemo } from "react";
import { Modal, Button, message, Select, Spin, Radio, DatePicker } from "antd";
import dayjs, { Dayjs } from "dayjs";
import "dayjs/locale/vi";
import "dayjs/locale/en";
import { useBarbers } from "../../../hooks/useBarbers";
import { barberService } from "../../../services/barber.service";
import { IBarberSchedule } from "../../../types/barber";
import { useLanguage } from "../../../contexts/LanguageContext";

interface Props {
  open: boolean;
  onCancel: () => void;
  onSuccess: () => void;
}

export default function ScheduleAssignmentModal({ open, onCancel, onSuccess }: Props) {
  const { lang, t } = useLanguage();
  const { data: barbers = [], isLoading: isLoadingBarbers } = useBarbers();
  const [schedules, setSchedules] = useState<IBarberSchedule[]>([]);
  const [isLoadingSchedules, setIsLoadingSchedules] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const [viewMode, setViewMode] = useState<'default' | 'week' | 'month'>('default');
  const [selectedDate, setSelectedDate] = useState<Dayjs>(dayjs());

  // Tính toán mảng ngày dựa trên chế độ xem
  const days = useMemo(() => {
    if (viewMode === 'default') {
      return Array.from({ length: 14 }).map((_, i) => dayjs().add(i, "day").format("YYYY-MM-DD"));
    }
    if (viewMode === 'week') {
      const startOfWeek = selectedDate.startOf('week');
      return Array.from({ length: 7 }).map((_, i) => startOfWeek.add(i, "day").format("YYYY-MM-DD"));
    }
    if (viewMode === 'month') {
      const startOfMonth = selectedDate.startOf('month');
      const daysInMonth = selectedDate.daysInMonth();
      return Array.from({ length: daysInMonth }).map((_, i) => startOfMonth.add(i, "day").format("YYYY-MM-DD"));
    }
    return [];
  }, [viewMode, selectedDate]);

  useEffect(() => {
    if (open && days.length > 0) {
      fetchSchedules();
    }
  }, [open, days[0], days.length]);

  const fetchSchedules = async () => {
    try {
      setIsLoadingSchedules(true);
      const res = await barberService.getSchedules({
        dateFrom: days[0],
        dateTo: days[days.length - 1],
        limit: 1000,
      });
      const schedulesData = (res.data as any)?.schedules || [];
      setSchedules(schedulesData);
    } catch (error) {
      message.error(t("Lỗi khi tải lịch làm việc", "Failed to load work schedule"));
    } finally {
      setIsLoadingSchedules(false);
    }
  };

  const handleStatusChange = (barberId: number, workDate: string, status: 'WORKING' | 'OFF' | 'HOLIDAY') => {
    setSchedules(prev => {
      const existingIndex = prev.findIndex(s => s.barberId === barberId && s.workDate === workDate);
      if (existingIndex > -1) {
        const newData = [...prev];
        newData[existingIndex] = { ...newData[existingIndex], status };
        return newData;
      }
      return [
        ...prev,
        {
          barberId,
          workDate,
          status,
          startTime: status === 'WORKING' ? '08:00' : null,
          endTime: status === 'WORKING' ? '20:00' : null,
        }
      ];
    });
  };

  const handleSave = async () => {
    try {
      setIsSaving(true);
      // Tạo mảng payload bao gồm tất cả các ô (nếu chưa có trong state thì mặc định là WORKING)
      const payload: IBarberSchedule[] = [];
      barbers.forEach((barber: any) => {
        days.forEach(day => {
          const existing = schedules.find(s => s.barberId === barber.id && s.workDate === day);
          if (existing) {
            payload.push({
              barberId: existing.barberId,
              workDate: existing.workDate,
              status: existing.status,
              startTime: existing.status === 'WORKING' ? (existing.startTime || '08:00') : null,
              endTime: existing.status === 'WORKING' ? (existing.endTime || '20:00') : null,
            });
          } else {
            payload.push({
              barberId: barber.id,
              workDate: day,
              status: 'WORKING',
              startTime: '08:00',
              endTime: '20:00',
            });
          }
        });
      });

      await barberService.bulkUpsertSchedules(payload);
      message.success(t("Phân công lịch làm việc thành công!", "Work schedule assigned successfully!"));
      onSuccess();
      onCancel();
    } catch (error) {
      message.error(t("Đã xảy ra lỗi khi lưu lịch làm việc", "An error occurred while saving the work schedule"));
    } finally {
      setIsSaving(false);
    }
  };

  const getStatus = (barberId: number, date: string) => {
    const s = schedules.find(s => s.barberId === barberId && s.workDate === date);
    
    if (s && !s.status && s.startTime) return 'WORKING';
    return s?.status || 'WORKING';
  };

  return (
    <Modal
      title={t("Phân công lịch làm việc hàng loạt", "Bulk Work Schedule Assignment")}
      open={open}
      onCancel={onCancel}
      width={1200}
      footer={[
        <Button key="cancel" onClick={onCancel}>{t("Hủy", "Cancel")}</Button>,
        <Button key="save" type="primary" loading={isSaving} onClick={handleSave}>
          {t("Lưu lịch", "Save Schedule")}
        </Button>
      ]}
    >
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4 gap-4">
        <Radio.Group 
          value={viewMode} 
          onChange={(e) => {
            setViewMode(e.target.value);
            if (e.target.value !== 'default') {
              setSelectedDate(dayjs());
            }
          }}
          optionType="button"
          buttonStyle="solid"
        >
          <Radio.Button value="default">{t("14 Ngày (Mặc định)", "14 Days (Default)")}</Radio.Button>
          <Radio.Button value="week">{t("Theo Tuần", "By Week")}</Radio.Button>
          <Radio.Button value="month">{t("Theo Tháng", "By Month")}</Radio.Button>
        </Radio.Group>

        {viewMode !== 'default' && (
          <DatePicker 
            picker={viewMode} 
            value={selectedDate}
            onChange={(date) => date && setSelectedDate(date)}
            format={viewMode === 'week' ? t("Tuần wo-YYYY", "[Week] wo-YYYY") : "MM-YYYY"}
            allowClear={false}
          />
        )}
      </div>

      {(isLoadingBarbers || isLoadingSchedules) ? (
        <div className="p-10 text-center"><Spin /></div>
      ) : (
        <div className="overflow-auto border border-gray-200 rounded-lg max-h-[60vh] mt-4">
          <table className="w-full min-w-max border-collapse">
            <thead className="bg-gray-50 sticky top-0 z-20 shadow-sm">
              <tr>
                <th className="p-3 border-b border-r border-gray-200 sticky left-0 z-30 bg-gray-50 min-w-[200px] text-left">
                  {t("Thợ cắt tóc", "Barber")}
                </th>
                {days.map(day => (
                  <th key={day} className="p-2 border-b border-gray-200 text-center text-sm font-semibold min-w-[120px]">
                    <div>{dayjs(day).format("DD/MM")}</div>
                    <div className="text-xs text-gray-500 font-normal">{dayjs(day).locale(lang).format("dddd")}</div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {barbers.map((barber: any) => (
                <tr key={barber.id} className="hover:bg-gray-50 transition-colors">
                  <td className="p-3 border-b border-r border-gray-200 sticky left-0 z-10 bg-white font-medium flex items-center gap-2">
                    <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-bold overflow-hidden flex-shrink-0">
                      {barber.avatar ? (
                        <img src={barber.avatar} alt={barber.full_name} className="w-full h-full object-cover" />
                      ) : (
                        (barber.full_name || barber.fullName || 'T')[0]
                      )}
                    </div>
                    <span className="truncate">{barber.full_name || barber.fullName}</span>
                  </td>
                  {days.map(day => {
                    const status = getStatus(barber.id, day);
                    const isPastDay = dayjs(day).startOf('day').isBefore(dayjs().startOf('day'));
                    let bgClass = "bg-white";
                    if (status === 'WORKING') bgClass = "bg-green-50";
                    if (status === 'OFF') bgClass = "bg-red-100";
                    if (status === 'HOLIDAY') bgClass = "bg-yellow-100";
                    
                    return (
                      <td key={day} className={`p-2 border-b border-gray-200 border-l border-dashed text-center ${bgClass}`}>
                        <Select
                          value={status}
                          onChange={(val) => handleStatusChange(barber.id, day, val)}
                          className="w-full text-xs"
                          popupMatchSelectWidth={false}
                          disabled={isPastDay}
                          options={[
                            { value: 'WORKING', label: <span className="text-green-600 font-medium">{t("Làm việc", "Working")}</span> },
                            { value: 'OFF', label: <span className="text-gray-500 font-medium">{t("Nghỉ", "Off")}</span> },
                            { value: 'HOLIDAY', label: <span className="text-red-500 font-medium">{t("Nghỉ lễ", "Holiday")}</span> }
                          ]}
                          style={{ minWidth: 100 }}
                        />
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Modal>
  );
}
