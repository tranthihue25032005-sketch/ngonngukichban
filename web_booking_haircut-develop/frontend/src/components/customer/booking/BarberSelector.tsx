import { useState } from "react";
import { CheckCircleFilled } from "@ant-design/icons";
import { useBooking } from "../../../contexts/useBooking";
import { useAvailableBarbers } from "../../../hooks/useBookingQueries";
import BarberCard from "./BarberCard";
import { message } from "antd";
import { useLanguage } from "../../../contexts/LanguageContext";

interface BarberSelectorProps {
  title?: string;
}

export default function BarberSelector({
  title: titleProp,
}: BarberSelectorProps) {
  const { t } = useLanguage();
  const title = titleProp ?? t("Chọn Barber", "Choose a Barber");
  const { selectedBarber, selectBarber, clearBarber, selectedDate, selectedTime, barberDuration, isRandomBarber, setIsRandomBarber, setSelectedDate, setSelectedTime } = useBooking();
  const [showSpecificBarbers, setShowSpecificBarbers] = useState(false);
  
  const { data = { barbers: [], suggestions: [] }, isLoading } = useAvailableBarbers({
    date: selectedDate,
    time: selectedTime,
    duration: barberDuration
  });
  
  const barbers = data.barbers || [];
  const suggestions = data.suggestions || [];

  return (
    <>

      <div className="bs-card">
        <div className="bs-header">
          <div className="bs-header-left">
            <span className="bs-bar" />
            <h2 className="bs-title">{title}</h2>
          </div>
          <span className="bs-count">{t(`${barbers.length} barber`, `${barbers.length} ${barbers.length === 1 ? "barber" : "barbers"}`)}</span>
        </div>

        {!selectedDate || !selectedTime ? (
          <div className="bs-empty">{t("Vui lòng chọn Ngày và Khung giờ trước để xem danh sách thợ rảnh.", "Please choose a date and time slot first to see available barbers.")}</div>
        ) : isLoading ? (
          <div className="bs-empty">{t("Đang tải danh sách barber...", "Loading barbers...")}</div>
        ) : barbers.length === 0 ? (
          <div className="bs-empty" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <p style={{ margin: 0 }}>{t("Hiện không có thợ nào rảnh vào khung giờ này. Vui lòng chọn khung giờ khác.", "No barbers are available at this time. Please choose another time slot.")}</p>
            {suggestions.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginTop: '8px' }}>
                <span style={{ fontWeight: 600, fontSize: '15px', color: '#111827' }}>{t("Gợi ý khung giờ gần nhất:", "Nearest available time slots:")}</span>
                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                  {suggestions.map((sug, idx) => {
                    const isToday = sug.date === new Date().toISOString().split('T')[0];
                    const dateText = isToday ? t('Hôm nay', 'Today') : sug.date.split('-').reverse().join('/');
                    return (
                      <button
                        key={idx}
                        onClick={() => {
                          setSelectedDate(sug.date);
                          setSelectedTime(sug.time);
                        }}
                        style={{
                          padding: '8px 16px',
                          borderRadius: '8px',
                          border: '1px solid #e5e7eb',
                          background: '#f9fafb',
                          cursor: 'pointer',
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          gap: '4px',
                          transition: 'all 0.2s',
                        }}
                        onMouseOver={(e) => {
                          e.currentTarget.style.borderColor = '#c8a97e';
                          e.currentTarget.style.background = '#fdfbf7';
                        }}
                        onMouseOut={(e) => {
                          e.currentTarget.style.borderColor = '#e5e7eb';
                          e.currentTarget.style.background = '#f9fafb';
                        }}
                      >
                        <span style={{ fontWeight: 600, color: '#111827' }}>{sug.time}</span>
                        <span style={{ fontSize: '13px', color: '#6b7280' }}>{dateText}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        ) : (isRandomBarber && selectedBarber) ? (
          <div className="bs-selected-view" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div className="flex flex-col items-center justify-center py-8 w-full">
              <div className="w-20 h-20 rounded-full flex items-center justify-center bg-gray-50 mb-5" style={{ color: '#c8a97e' }}>
                <CheckCircleFilled style={{ fontSize: '40px' }} />
              </div>
              <div className="text-2xl font-bold text-gray-900 mb-3 text-center font-sans">{t("Đã Chọn Thợ Ngẫu Nhiên", "Random Barber Selected")}</div>
              <p className="text-center text-gray-500 text-base m-0 px-4 max-w-md mx-auto leading-relaxed">
                {t("Hệ thống sẽ tự động chỉ định một thợ cắt tóc phù hợp nhất để phục vụ bạn vào khung giờ này.", "We will automatically assign the best-suited barber to take care of you at this time.")}<br/>
                <span className="font-semibold" style={{ color: '#ef4444' }}>{t("Barber sẽ được hiển thị sau khi đặt lịch thành công.", "Your barber will be revealed after the booking is successful.")}</span>
              </p>
            </div>
            <button
              type="button"
              className="mt-2 w-full max-w-[220px] mx-auto py-2.5 px-4 rounded-xl border border-gray-200 bg-white text-gray-700 font-medium text-sm transition-all duration-300 hover:border-gray-900 hover:bg-gray-900 hover:text-white shadow-sm hover:shadow-md focus:outline-none focus:ring-2 focus:ring-gray-900 focus:ring-offset-2 flex items-center justify-center gap-2 group cursor-pointer"
              onClick={() => {
                setIsRandomBarber(false);
                setShowSpecificBarbers(false);
                clearBarber();
              }}
            >
              <svg className="w-4 h-4 transition-transform duration-300 group-hover:-rotate-180" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              {t("Thay đổi Barber", "Change Barber")}
            </button>
          </div>
        ) : !showSpecificBarbers ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <button
              type="button"
              className="bc-root group"
              onClick={() => {
                if (barbers.length > 0) {
                  // Sắp xếp theo số lượng booking 3 ngày gần nhất (ít nhất lên trước)
                  // Nếu bằng nhau thì ưu tiên người có lương thấp hơn
                  const sortedBarbers = [...barbers].sort((a, b) => {
                    const countA = a.recentBookingCount || 0;
                    const countB = b.recentBookingCount || 0;
                    if (countA !== countB) return countA - countB;
                    
                    const salaryA = parseFloat(a.salary) || 0;
                    const salaryB = parseFloat(b.salary) || 0;
                    return salaryA - salaryB;
                  });

                  // Deterministic: Pick the top one after sorting
                  setIsRandomBarber(true);
                  selectBarber(sortedBarbers[0]);
                } else {
                  message.error(t("Hiện không có thợ nào rảnh vào khung giờ này.", "No barbers are available at this time."));
                }
              }}
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                padding: "30px 20px",
                border: "2px dashed #d1d5db",
                backgroundColor: "#fafafa",
                transition: "all 0.3s ease",
                cursor: "pointer",
                borderRadius: "12px",
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = "#111827";
                e.currentTarget.style.backgroundColor = "#f3f4f6";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = "#d1d5db";
                e.currentTarget.style.backgroundColor = "#fafafa";
              }}
            >
              <div className="transition-transform duration-300 group-hover:scale-110" style={{ fontSize: "40px", marginBottom: "12px" }}>🎲</div>
              <h3 className="bc-name text-gray-900 group-hover:text-black transition-colors" style={{ textAlign: "center", fontSize: "16px", fontWeight: 600 }}>{t("Chọn ngẫu nhiên", "Random pick")}</h3>
              <p className="text-sm text-gray-500 mt-2 text-center group-hover:text-gray-700 transition-colors">{t("Hệ thống sẽ sắp xếp thợ rảnh phù hợp nhất", "We'll match you with the best available barber")}</p>
            </button>

            <button
              type="button"
              className="bc-root group"
              onClick={() => setShowSpecificBarbers(true)}
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                padding: "30px 20px",
                border: "2px solid #e5e7eb",
                backgroundColor: "#ffffff",
                transition: "all 0.3s ease",
                cursor: "pointer",
                borderRadius: "12px",
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = "#111827";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = "#e5e7eb";
              }}
            >
              <div className="transition-transform duration-300 group-hover:scale-110" style={{ fontSize: "40px", marginBottom: "12px" }}>👤</div>
              <h3 className="bc-name text-gray-900 group-hover:text-black transition-colors" style={{ textAlign: "center", fontSize: "16px", fontWeight: 600 }}>{t("Chọn barber chỉ định", "Choose a specific barber")}</h3>
              <p className="text-sm text-gray-500 mt-2 text-center group-hover:text-gray-700 transition-colors">{t("Tự do lựa chọn thợ cắt tóc theo ý muốn", "Pick the barber you prefer")}</p>
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            <button 
              type="button" 
              onClick={() => {
                setShowSpecificBarbers(false);
                clearBarber();
              }}
              className="flex items-center gap-2 text-gray-500 hover:text-gray-900 transition-colors w-fit text-sm font-medium px-2 py-1 -ml-2 rounded-lg hover:bg-gray-100"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 19l-7-7m0 0l7-7m-7 7h18"></path></svg>
              {t("Quay lại tùy chọn", "Back to options")}
            </button>
            <div className="bs-grid">
              {barbers.map((barber) => (
                <BarberCard
                  key={barber.id}
                  barber={barber}
                  isSelected={selectedBarber?.id === barber.id}
                  onSelect={() => {
                    setIsRandomBarber(false);
                    if (selectedBarber?.id === barber.id) {
                      clearBarber();
                    } else {
                      selectBarber(barber);
                    }
                  }}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </>
  );
}