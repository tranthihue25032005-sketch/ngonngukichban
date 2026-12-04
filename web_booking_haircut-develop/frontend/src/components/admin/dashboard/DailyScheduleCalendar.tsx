import { useMemo, useState, useEffect } from "react";
import { Tooltip } from "antd";
import dayjs from "dayjs";
import { useNavigate } from "react-router-dom";
import { useBarbers, useBarberSchedules } from "../../../hooks/useBarbers";
import { useBookings } from "../../../hooks/useBookings";
import { BOOKING_STATUS_LABEL } from "../../../lib/constants";
import type { BookingStatus } from "../../../types/booking";
import { useLanguage } from "../../../contexts/LanguageContext";

// Cấu hình khung giờ hiển thị (Ví dụ tiệm mở từ 08:00 đến 20:00)
const START_HOUR = 8;
const END_HOUR = 20;
// Tỷ lệ giãn: 1 phút = 2.5 pixel để chữ hiển thị ngang không bị chèn ép
const PIXELS_PER_MINUTE = 2.5;

// Hàm map trạng thái ra màu Tailwind
const getStatusColor = (status: BookingStatus) => {
    switch (status) {
        case "PENDING_CONFIRMATION": return "bg-amber-100 border-amber-300 text-amber-700";
        case "CONFIRMED": return "bg-blue-100 border-blue-300 text-blue-700";
        case "CHECKED_IN": return "bg-cyan-100 border-cyan-300 text-cyan-700";
        case "IN_PROGRESS": return "bg-purple-100 border-purple-300 text-purple-700";
        case "COMPLETED": return "bg-green-100 border-green-300 text-green-700";
        default: return "bg-gray-100 border-gray-300 text-gray-700";
    }
}

export default function DailyScheduleCalendar() {
    const { t } = useLanguage();
    const navigate = useNavigate();
    const { data: barbers = [], isLoading: isLoadingBarbers } = useBarbers();
    const { data: bookings = [], isLoading: isLoadingBookings } = useBookings();
    const { data: schedulesResponse } = useBarberSchedules();
    const schedules = (schedulesResponse as any)?.data?.schedules || (schedulesResponse as any)?.schedules || [];

    // 1. Chỉ lấy lịch hẹn trong ngày hôm nay, bỏ qua các lịch đã HỦY
    const todayBookings = useMemo(() => {
        const todayStr = dayjs().format("YYYY-MM-DD");
        return bookings.filter(
            (b) => b.bookingDate === todayStr && b.status !== "CANCELLED"
        );
    }, [bookings]);

    // 2. Mảng chứa các mốc giờ 08:00, 09:00... để vẽ lưới
    const timeLabels = useMemo(() => {
        const labels = [];
        for (let h = START_HOUR; h <= END_HOUR; h++) {
            labels.push(`${h.toString().padStart(2, "0")}:00`);
        }
        return labels;
    }, []);

    const [currentTime, setCurrentTime] = useState(dayjs());
    useEffect(() => {
        // Cập nhật giờ liên tục mỗi 1 phút để thanh màu đỏ tự động chạy
        const interval = setInterval(() => {
            setCurrentTime(dayjs());
        }, 60000);
        return () => clearInterval(interval);
    }, []);

    const currentHour = currentTime.hour();
    const currentMinute = currentTime.minute();
    // Chỉ hiển thị thanh đỏ nếu giờ hiện tại nằm trong khung giờ làm việc
    const showCurrentTimeLine = currentHour >= START_HOUR && currentHour <= END_HOUR;
    const currentTimeOffset = ((currentHour - START_HOUR) * 60 + currentMinute) * PIXELS_PER_MINUTE;

    if (isLoadingBarbers || isLoadingBookings) {
        return <div className="p-10 text-center text-gray-500 animate-pulse">{t("Đang tải lịch trình làm việc...", "Loading work schedule...")}</div>;
    }

    const gridWidth = (END_HOUR - START_HOUR + 1) * 60 * PIXELS_PER_MINUTE;

    return (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden flex flex-col h-[650px] relative isolate">
            {/* HEADER: Trục thời gian ngang (X-axis) */}
            <div className="flex border-b border-gray-200 bg-gray-50 z-20 shadow-sm relative">
                {/* Cột tĩnh tên Barber */}
                <div className="w-48 flex-shrink-0 border-r border-gray-200 bg-gray-50 sticky left-0 z-30 flex items-center justify-center font-bold text-gray-600 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.1)]">
                    {t("THỢ CẮT TÓC", "BARBERS")}
                </div>

                {/* Lưới giờ ngang */}
                <div className="flex-1 overflow-x-auto overflow-y-hidden custom-scrollbar-hide" id="calendar-header-scroll">
                    <div className="relative h-12" style={{ width: gridWidth }}>
                        {timeLabels.map((time, index) => (
                            <div
                                key={time}
                                className="absolute text-sm text-gray-500 font-semibold border-l border-gray-300 h-full flex items-center justify-center"
                                style={{ left: index * 60 * PIXELS_PER_MINUTE, width: 60 * PIXELS_PER_MINUTE }}
                            >
                                {time}
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* BODY: Trục dọc (Y-axis) là Barber và Booking nằm ngang */}
            <div
                className="flex-1 overflow-auto relative custom-scrollbar"
                onScroll={(e) => {
                    // Đồng bộ cuộn ngang giữa Body và Header
                    const header = document.getElementById('calendar-header-scroll');
                    if (header) {
                        header.scrollLeft = (e.target as HTMLDivElement).scrollLeft;
                    }
                }}
            >
                <div className="flex flex-col min-w-max" style={{ width: 192 + gridWidth }}>

                    {/* Các đường gióng thời gian dọc (Grid lines) */}
                    <div className="absolute inset-y-0 right-0 pointer-events-none" style={{ left: 192, width: gridWidth }}>
                        {timeLabels.map((_, index) => (
                            <div
                                key={index}
                                className="absolute inset-y-0 border-l border-gray-100"
                                style={{ left: index * 60 * PIXELS_PER_MINUTE }}
                            />
                        ))}
                    </div>

                    {/* Dòng lịch làm việc của từng Barber */}
                    {barbers.map((barber: any) => {
                        // Lấy booking thuộc về Barber này
                        const myBookings = todayBookings.filter(b => b.barberId === barber.id || (b as any).barber_id === barber.id);

                        return (
                            <div key={barber.id} className="flex border-b border-gray-100 relative h-24 hover:bg-gray-50 transition-colors">
                                {/* Cột Tên Barber cố định bên trái */}
                                <div className="w-48 flex-shrink-0 border-r border-gray-200 bg-white sticky left-0 z-30 p-3 font-semibold text-gray-700 flex items-center shadow-[2px_0_5px_-2px_rgba(0,0,0,0.05)]">
                                    <div className="flex items-center gap-3 w-full">
                                        <div className="w-10 h-10 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-bold text-lg flex-shrink-0 overflow-hidden">
                                            {barber.avatar ? (
                                                <img src={barber.avatar} alt={barber.full_name || barber.fullName} className="w-full h-full object-cover" />
                                            ) : (
                                                (barber.full_name || barber.fullName || 'T')[0]
                                            )}
                                        </div>
                                        <span className="truncate flex-1 text-sm">{barber.full_name || barber.fullName}</span>
                                    </div>
                                </div>

                                {/* Khu vực vẽ Booking ngang */}
                                <div className="flex-1 relative" style={{ width: gridWidth }}>
                                    {(() => {
                                        const scheduleToday = schedules.find((s: any) => s.barberId === barber.id && s.workDate === dayjs().format("YYYY-MM-DD"));
                                        const isOff = scheduleToday && (scheduleToday.status === 'OFF' || scheduleToday.status === 'HOLIDAY');

                                        if (isOff) {
                                            return (
                                                <div 
                                                    className="absolute inset-y-2 inset-x-2 flex items-center justify-start z-10 rounded-lg border border-red-200 overflow-hidden"
                                                    style={{
                                                        background: 'repeating-linear-gradient(45deg, rgba(239, 68, 68, 0.1), rgba(239, 68, 68, 0.1) 10px, rgba(255, 255, 255, 0.8) 10px, rgba(255, 255, 255, 0.8) 20px)'
                                                    }}
                                                >
                                                    <span className="text-red-600 font-bold tracking-wider sticky left-6 bg-white/90 px-3 py-1 rounded shadow-sm">
                                                        {scheduleToday.status === 'OFF' ? t('NGHỈ LÀM VIỆC', 'DAY OFF') : t('NGHỈ LỄ', 'HOLIDAY')}
                                                    </span>
                                                </div>
                                            );
                                        }
                                        return null;
                                    })()}
                                    {myBookings.map((booking: any) => {
                                        // Thuật toán tính Vị trí (Left) và Chiều rộng (Width)
                                        const [h, m] = (booking.startTime || "00:00").split(":").map(Number);
                                        const minutesFromStart = (h - START_HOUR) * 60 + m;

                                        const left = minutesFromStart * PIXELS_PER_MINUTE;
                                        const width = (booking.totalDuration || 30) * PIXELS_PER_MINUTE;
                                        const colorClass = getStatusColor(booking.status as BookingStatus);

                                        return (
                                            <Tooltip
                                                key={booking.id}
                                                title={
                                                    <div className="text-sm text-white">
                                                        <div>{t("Khách:", "Customer:")} <b className="text-white">{booking.customerName}</b></div>
                                                        <div>{t("Giờ:", "Time:")} <b className="text-white">{booking.startTime?.slice(0, 5)} - {booking.endTime?.slice(0, 5)}</b></div>
                                                        <div>{t("Dịch vụ:", "Services:")} <b className="text-white">{booking.bookingServices?.map((bs: any) => bs.service?.name).join(", ")}</b></div>
                                                        <div>{t("Trạng thái:", "Status:")} <b className="text-white">{BOOKING_STATUS_LABEL[booking.status as BookingStatus]}</b></div>
                                                    </div>
                                                }
                                            >
                                                <div
                                                    onClick={() => navigate(`/admin/bookings/${booking.id}`)}
                                                    className={`absolute top-2 bottom-2 rounded-lg px-3 py-2 overflow-hidden cursor-pointer shadow-sm border hover:shadow-md transition-all z-10 flex flex-col justify-center ${colorClass}`}
                                                    style={{ left, width }}
                                                >
                                                    <div className="text-xs font-bold truncate leading-tight mb-1">{booking.customerName}</div>
                                                    <div className="text-[11px] truncate leading-tight opacity-90 font-medium">
                                                        {booking.startTime?.slice(0, 5)} - {booking.endTime?.slice(0, 5)}
                                                    </div>
                                                    <div className="text-[10px] truncate leading-tight opacity-80 mt-0.5">
                                                        {booking.bookingServices?.map((bs: any) => bs.service?.name).join(", ") || t("Không có dịch vụ", "No services")}
                                                    </div>
                                                    <div className="text-[10px] font-semibold truncate leading-tight mt-0.5 uppercase opacity-90">
                                                        {BOOKING_STATUS_LABEL[booking.status as BookingStatus] || booking.status}
                                                    </div>
                                                </div>
                                            </Tooltip>
                                        );
                                    })}
                                </div>
                            </div>
                        );
                    })}
                    
                    {/* Đường kẻ ngang màu đỏ hiện tại (Render cuối cùng để đè lên trên tất cả) */}
                    {showCurrentTimeLine && (
                        <div className="absolute inset-y-0 right-0 pointer-events-none" style={{ left: 192, width: gridWidth }}>
                            <div
                                className="absolute inset-y-0 z-50 pointer-events-none flex flex-col items-center"
                                style={{ left: currentTimeOffset }}
                            >
                                <div className="w-2.5 h-2.5 bg-red-500 rounded-full -ml-[5px] shadow-sm"></div>
                                <div className="w-[2px] flex-1 bg-red-500 opacity-80 shadow-sm -ml-[1px]"></div>
                            </div>
                        </div>
                    )}
                </div>
            </div>
            <style>{`
                .custom-scrollbar-hide::-webkit-scrollbar {
                    display: none;
                }
                .custom-scrollbar::-webkit-scrollbar {
                    width: 8px;
                    height: 8px;
                }
                .custom-scrollbar::-webkit-scrollbar-track {
                    background: #f1f1f1; 
                }
                .custom-scrollbar::-webkit-scrollbar-thumb {
                    background: #c1c1c1; 
                    border-radius: 4px;
                }
                .custom-scrollbar::-webkit-scrollbar-thumb:hover {
                    background: #a8a8a8; 
                }
            `}</style>
        </div>
    );
}
