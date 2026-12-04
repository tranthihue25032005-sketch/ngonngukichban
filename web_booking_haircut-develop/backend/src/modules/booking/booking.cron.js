import cron from "node-cron";
import { 
  findAndCancelTimeoutBookings, 
  autoCancelUnconfirmedBookings,
  findAndSendReviewReminders
} from "./booking.repository.js";
import { BOOKING_RULES } from "./booking.constant.js";

let isRunning = false;

export const startBookingCronJobs = () => {
  // Chạy mỗi 30 giây
  cron.schedule("*/30 * * * * *", async () => {
    if (isRunning) {
      console.log("[Booking Cron] Bỏ qua vòng lặp do tác vụ trước chưa chạy xong");
      return;
    }

    isRunning = true;
    try {
      // Quét các đơn đặt cọc quá hạn 10 phút 
      const timeoutCount = await findAndCancelTimeoutBookings(BOOKING_RULES.PAYMENT_TIMEOUT_MINUTES || 10);
      if (timeoutCount > 0) {
        console.log(`[Booking Cron] Đã tự động hủy ${timeoutCount} đơn hàng do quá hạn thanh toán cọc.`);
      }

      // Quét các đơn quá hạn xác nhận của Lễ tân 
      const { cancelled, refunded } = await autoCancelUnconfirmedBookings();
      if (cancelled > 0) {
        console.log(`[Booking Cron] Lễ tân quên xác nhận -> Đã Auto-Cancel ${cancelled} đơn (Chờ hoàn cọc ${refunded} đơn).`);
      }

    } catch (error) {
      console.error("[Booking Cron] Lỗi hệ thống Cronjob:", error.message);
    } finally {
      isRunning = false;
    }
  });

  console.log("Booking Cron Jobs đã được khởi động (Quét đơn quá hạn mỗi 30 giây)");

  // Chạy vào 09:00 sáng mỗi ngày
  cron.schedule("0 9 * * *", async () => {
    console.log("[Booking Cron] Bắt đầu quét và gửi Email nhắc nhở đánh giá dịch vụ...");
    try {
      // DISABLED: Bắn email lúc checkout thay vì chạy cron
      // const sentCount = await findAndSendReviewReminders();
      // console.log(`[Booking Cron] Đã gửi thành công ${sentCount} Email nhắc nhở đánh giá cho các đơn hoàn thành 2 ngày trước.`);
    } catch (error) {
      console.error("[Booking Cron] Lỗi khi gửi Email nhắc nhở đánh giá:", error.message);
    }
  });
  console.log("Review Reminder Cron Job đã được khởi động (Chạy lúc 09:00 sáng hàng ngày)");
};
