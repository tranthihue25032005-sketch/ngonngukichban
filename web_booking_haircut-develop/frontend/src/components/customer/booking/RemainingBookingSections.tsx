import { useBooking } from "../../../contexts/useBooking";
import BarberSelector from "./BarberSelector";
import BookingDate from "./BookingDate";
import TimeSlotGrid from "./TimeSlotGrid";
import VoucherCard from "./VoucherCard";
import BookingNote from "./BookingNote";

// Hiển thị các bước tiếp theo (Barber, Ngày, Giờ...) sau khi đã chọn dịch vụ
export default function RemainingBookingSections() {
  const { selectedServiceIds } = useBooking();
  const hasServices = selectedServiceIds.length > 0;

  if (!hasServices) return null;

  return (
    <div className="rb-reveal" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div id="booking-step-date">
        <BookingDate />
      </div>
      <div id="booking-step-time">
        <TimeSlotGrid />
      </div>
      <div id="booking-step-barber">
        <BarberSelector />
      </div>
      <VoucherCard />
      <BookingNote />
    </div>
  );
}