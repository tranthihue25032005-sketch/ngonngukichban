import { BOOKING_RULES, formatStatusVN } from "./booking.constant.js";
import {
  findActiveBarberById,
  findBarberScheduleByDate,
  findActiveServicesByIds,
  findActiveVoucherById,
  findExistingBookingsByDate,
} from "./booking.repository.js";
import { timeToMinutes } from "../../lib/helper.js";
import { User, Barber, Employee } from "../../../models/index.js";

// Hàm tiện ích lấy thông tin thời gian thực động 
// Đảm bảo không bị cache thời gian khi Server chạy lâu dài
export const getCurrentTimeInfo = () => {
  const now = new Date();
  return {
    now,
    todayStr: now.toISOString().split("T")[0],
    currentMinutesOfDay: now.getHours() * 60 + now.getMinutes(),
  };
};

export const validateAndCalculateVoucher = (voucher, subtotal) => {
  const now = new Date();

  // Kiểm tra trạng thái
  if (voucher.status !== "ACTIVE") {
    return { isValid: false, message: "Voucher không khả dụng" };
  }

  // Kiểm tra thời hạn
  if (voucher.startDate && new Date(voucher.startDate) > now) {
    return { isValid: false, message: "Voucher chưa đến thời gian áp dụng" };
  }
  if (voucher.endDate && new Date(voucher.endDate) < now) {
    return { isValid: false, message: "Voucher đã hết hạn" };
  }

  // Kiểm tra số lượng
  if (voucher.quantity !== null && voucher.usedCount >= voucher.quantity) {
    return { isValid: false, message: "Voucher đã hết lượt sử dụng" };
  }

  // Kiểm tra điều kiện đơn hàng tối thiểu
  if (subtotal < voucher.minOrderAmount) {
    return { isValid: false, message: `Voucher yêu cầu đơn hàng tối thiểu ${voucher.minOrderAmount.toLocaleString()}đ` };
  }

  // Tính toán số tiền giảm
  let discountAmount = 0;
  if (voucher.discountType === "FIXED") {
    discountAmount = voucher.discountValue;
  } else if (voucher.discountType === "PERCENT") {
    discountAmount = (subtotal * voucher.discountValue) / 100;
    if (voucher.maxDiscountAmount && discountAmount > voucher.maxDiscountAmount) {
      discountAmount = voucher.maxDiscountAmount;
    }
  }

  // Tiền giảm không được vượt quá tổng tiền
  if (discountAmount > subtotal) {
    discountAmount = subtotal;
  }

  const finalAmount = subtotal - discountAmount;

  return {
    isValid: true,
    discountAmount,
    finalAmount,
    subtotal,
  };
};

// Hàm kiểm tra và tính toán giảm giá từ Voucher
export const calculateVoucherDiscount = async (voucherId, totalServiceAmount) => {
  const voucher = await findActiveVoucherById(voucherId);
  if (!voucher) {
    return {
      isValid: false,
      message: "Mã giảm giá không tồn tại hoặc đã ngừng hoạt động",
    };
  }

  // Sử dụng chung logic core của Module Voucher
  const result = validateAndCalculateVoucher(voucher, totalServiceAmount);

  if (!result.isValid) {
    return { isValid: false, message: result.message };
  }

  return { isValid: true, discountAmount: result.discountAmount, voucher };
};

// Hàm kiểm tra dùng chung cho `getAvailableSlots` và `createBooking`
// Kiểm tra tính hợp lệ của thợ, ca làm việc trong ngày và quy tắc đặt trước 30 phút
export const validateBarberAndShift = async ({
  barberId,
  date,
  startTime = null,
  duration = 0,
  isBookingCreation = false,
  actorRole = "CUSTOMER"
}) => {
  // Kiểm tra thợ cắt tóc có hợp lệ không
  const barber = await findActiveBarberById(barberId);
  if (!barber) {
    return {
      isValid: false,
      errorResponse: {
        status: 404,
        payload: {
          success: false,
          message: "Thợ cắt tóc không tồn tại hoặc đang nghỉ làm",
        },
      },
    };
  }

  // Tra cứu ca làm việc trong ngày
  const schedule = await findBarberScheduleByDate(barberId, date);
  if (!schedule || schedule.status !== 'WORKING') {
    // Nếu là xem lịch GET -> Trả về 200 mảng rỗng []
    // Nếu là tạo đơn POST -> Trả về 400 lỗi BARBER_OFF
    return {
      isValid: false,
      errorResponse: {
        status: isBookingCreation ? 400 : 200,
        payload: isBookingCreation
          ? {
              success: false,
              message: "Thợ cắt tóc không có lịch làm việc trong ngày này",
            }
          : {
              success: true,
              data: {
                barberId,
                date,
                duration,
                totalSlots: 0,
                availableSlots: [],
              },
              message: "Thợ cắt tóc không có ca làm việc vào hôm nay",
            },
      },
    };
  }

  // Lấy thông tin thời gian hiện tại từ helper động
  const { todayStr, currentMinutesOfDay } = getCurrentTimeInfo();

  if (date < todayStr) {
    return {
      isValid: false,
      errorResponse: {
        status: 400,
        payload: {
          success: false,
          message: "Không thể đặt lịch cho ngày trong quá khứ",
        },
      },
    };
  }

  // Các kiểm tra chuyên sâu CHỈ DÀNH CHO LÚC TẠO ĐƠN BOOKING
  if (isBookingCreation && startTime) {
    const startMins = timeToMinutes(startTime);
    const endMins = startMins + duration;
    // Bỏ qua kiểm tra vượt ca làm việc theo yêu cầu (khách vẫn chọn được dù thợ nghỉ sớm)

    // Kiểm tra đặt trước tối thiểu 30 phút trong ngày hôm nay (chỉ áp dụng cho CUSTOMER)
    if (date === todayStr) {
      if (
        actorRole === "CUSTOMER" &&
        startMins <= currentMinutesOfDay + BOOKING_RULES.MIN_ADVANCE_TIME_MINUTES
      ) {
        return {
          isValid: false,
          errorResponse: {
            status: 400,
            payload: {
              success: false,
              message: `Vui lòng đặt lịch trước thời điểm hiện tại tối thiểu ${BOOKING_RULES.MIN_ADVANCE_TIME_MINUTES} phút`,
            },
          },
        };
      } else if (actorRole !== "CUSTOMER" && startMins < currentMinutesOfDay) {
        return {
          isValid: false,
          errorResponse: {
            status: 400,
            payload: {
              success: false,
              message: "Không thể đặt lịch hẹn vào thời gian trong quá khứ",
            },
          },
        };
      }
    }
  }

  // Nếu vượt qua toàn bộ kiểm tra -> Trả về isValid: true kèm dữ liệu thợ và ca làm việc
  return {
    isValid: true,
    barber,
    schedule,
  };
};

// Kiểm tra quyền và trạng thái có được phép hủy hay không
export const validateCancellationRules = (booking, user) => {
  const isAdmin = ["ADMIN", "RECEPTIONIST"].includes(user.role);

  // Trạng thái không thể vãn hồi
  if (["COMPLETED", "CANCELLED", "NO_SHOW"].includes(booking.status)) {
    return {
      isValid: false,
      message: `Không thể hủy đơn đặt lịch đang ở trạng thái: ${formatStatusVN(booking.status)}`
    };
  }

  // Khách hàng tự hủy nhưng đã ở tiệm thì bị cấm
  if (!isAdmin && ["CHECKED_IN", "IN_PROGRESS"].includes(booking.status)) {
    return {
      isValid: false,
      message: `Khách hàng không thể tự hủy đơn khi đã ở trạng thái: ${formatStatusVN(booking.status)}. Vui lòng liên hệ lễ tân.`
    };
  }

  return { isValid: true };
};

// Tính toán chính sách hoàn tiền (Đồng bộ với UI FE: >= 24h hoàn 100%, < 24h không hoàn, Khách vắng mặt không hoàn, Lễ tân/Salon hủy hoàn 100%)
export const calculateCancellationRefund = (booking, payment, reason = "", user = null) => {
  // Nếu chưa thanh toán hoặc chưa có giao dịch SUCCESS -> Không có gì để hoàn
  if (!payment || payment.paymentStatus !== "SUCCESS" || !payment.amount) {
    return {
      shouldRefund: false,
      refundAmount: 0,
      newPaymentStatus: "UNPAID" // Cập nhật Booking paymentStatus thành UNPAID
    };
  }

  const { now } = getCurrentTimeInfo();
  // Nối chuỗi để lấy thời điểm hẹn chính xác
  const bookingTime = new Date(`${booking.bookingDate}T${booking.startTime}`);
  
  // Khoảng cách từ giờ phút hiện tại đến giờ cắt (Tính bằng Giờ)
  const hoursDiff = (bookingTime - now) / (1000 * 60 * 60);

  let shouldRefund = false;
  let refundAmount = 0;
  let newPaymentStatus = "PAID";

  if (payment) {
    const paidAmount = Number(payment.amount);
    const reasonStr = String(reason || "");

    const isNoShow = reasonStr.includes("[Khách vắng mặt]");
    const isReceptionistCancel =
      reasonStr.includes("[Quản trị viên / Lễ tân hủy]") ||
      reasonStr.includes("[Lễ tân / Salon hủy]") ||
      reasonStr.includes("[Salon / Lễ tân hủy]") ||
      reasonStr.includes("[Salon hủy]") ||
      (user && ["ADMIN", "RECEPTIONIST"].includes(user.role) && !reasonStr.includes("[Khách hủy]") && !reasonStr.includes("[Khách vắng mặt]"));

    if (isNoShow) {
      // 1. Khách hàng vắng mặt không báo trước -> Không hoàn cọc theo quy định
      shouldRefund = false;
      refundAmount = 0;
      newPaymentStatus = "PAID";
    } else if (isReceptionistCancel) {
      // 2. Lễ tân / Salon hủy lịch -> Hoàn 100% tiền cọc cho khách hàng bất kể thời gian
      shouldRefund = true;
      refundAmount = paidAmount;
      newPaymentStatus = "REFUNDED";
    } else {
      // 3. Khách hàng yêu cầu hủy (hoặc khách tự hủy trên app):
      // • Hủy trước >= 24 giờ (>= 1 ngày): Được hoàn 100% cọc.
      // • Hủy trong vòng < 24 giờ: Không hoàn cọc theo quy định.
      if (hoursDiff >= 24) {
        shouldRefund = true;
        refundAmount = paidAmount; // Hoàn 100%
        newPaymentStatus = "REFUNDED";
      } else {
        shouldRefund = false;
        refundAmount = 0; // Không hoàn cọc theo quy định
        newPaymentStatus = "PAID";
      }
    }
  }

  return { shouldRefund, refundAmount, newPaymentStatus };
};

export const validateCheckIn = (booking) => {
  if (booking.status !== "CONFIRMED") {
    return { isValid: false, message: `Chỉ có thể Check-in cho đơn đã được xác nhận (Trạng thái hiện tại: ${formatStatusVN(booking.status)})` };
  }

    if (booking.paymentStatus === "WAITING_DEPOSIT") {
    return { isValid: false, message: "Không thể Check-in do đơn đang chờ đặt cọc. Vui lòng thanh toán cọc trước." };
  }
  
  const [year, month, day] = booking.bookingDate.split("-");
  const [hours, minutes] = booking.startTime.split(":");
  const bookingTime = new Date(year, month - 1, day, hours, minutes, 0);
  const now = new Date();
  
  const diffMinutes = Math.round((now - bookingTime) / 60000); 

  let checkInStatus = "Đúng giờ";
  if (diffMinutes < -15) checkInStatus = "Sớm";
  else if (diffMinutes > 20) checkInStatus = "Muộn";

  return { isValid: true, diffMinutes, checkInStatus };
};

export const validateNoShow = (booking) => {
  if (!["CONFIRMED", "PENDING_CONFIRMATION"].includes(booking.status)) {
    return { isValid: false, message: `Không thể đánh dấu No-Show cho đơn ở trạng thái: ${formatStatusVN(booking.status)}` };
  }

  const [year, month, day] = booking.bookingDate.split("-");
  const [hours, minutes] = booking.startTime.split(":");
  const bookingTime = new Date(year, month - 1, day, hours, minutes, 0);
  const now = new Date();
  
  const diffMinutes = Math.round((now - bookingTime) / 60000);
  if (diffMinutes < 30) {
    return { isValid: false, message: `Chưa quá thời gian hẹn 30 phút, không thể đánh dấu Khách hàng vắng mặt (hiện tại mới trễ ${Math.max(0, diffMinutes)} phút, cần tối thiểu 30 phút sau giờ hẹn)!` };
  }

  return { isValid: true };
};

export const validateCheckout = (booking) => {
  if (!["CHECKED_IN", "IN_PROGRESS", "COMPLETED"].includes(booking.status)) {
    return { isValid: false, message: `Chỉ có thể Checkout cho đơn đang phục vụ (Trạng thái: ${formatStatusVN(booking.status)})` };
  }
  return { isValid: true };
};

export const validateReschedule = async (booking, newDate, newStartTime, newDuration, newBarberId = null) => {
  if (["COMPLETED", "CANCELLED", "NO_SHOW"].includes(booking.status)) {
    return { isValid: false, message: `Không thể đổi giờ cho đơn đang ở trạng thái: ${formatStatusVN(booking.status)}` };
  }

  // Khách hàng không thể đổi giờ nếu đã ở tiệm
  if (["CHECKED_IN", "IN_PROGRESS"].includes(booking.status)) {
     return { isValid: false, message: `Khách hàng đang ở tiệm, không thể đổi lịch sang ngày/giờ khác.` };
  }
  
  const targetBarberId = newBarberId ? Number(newBarberId) : booking.barberId;
  const shiftCheck = await validateBarberAndShift({
    barberId: targetBarberId,
    date: newDate,
    startTime: newStartTime,
    duration: newDuration,
    isBookingCreation: true
  });
  if (!shiftCheck.isValid) {
    return { isValid: false, message: shiftCheck.errorResponse.payload.message };
  }
  
  return { isValid: true };
};

export const validateReassignBarber = async (booking, newBarberId) => {
  if (["COMPLETED", "CANCELLED", "NO_SHOW"].includes(booking.status)) {
    return { isValid: false, message: `Không thể đổi thợ cho đơn đang ở trạng thái: ${formatStatusVN(booking.status)}` };
  }

  if (booking.barberId === newBarberId) {
    return { isValid: false, message: "Thợ mới được chọn trùng với thợ hiện tại." };
  }

  return { isValid: true };
};

export const validateAddService = (booking) => {
  if (!["CHECKED_IN", "IN_PROGRESS", "COMPLETED"].includes(booking.status)) {
    return { isValid: false, message: `Chỉ có thể cập nhật dịch vụ cho đơn đang ở trạng thái hợp lệ (Trạng thái: ${formatStatusVN(booking.status)})` };
  }
  if (["PAID", "PARTIAL", "CUSTOMER_NOT_PAID"].includes(booking.paymentStatus)) {
    return { isValid: false, message: "Không thể cập nhật dịch vụ khi đã thanh toán (một phần, toàn bộ hoặc ghi nợ)." };
  }
  return { isValid: true };
};

export const validateRemoveService = (booking, bookingServices, serviceIdToRemove) => {
  if (!["CHECKED_IN", "IN_PROGRESS", "COMPLETED"].includes(booking.status)) {
    return { isValid: false, message: `Chỉ có thể xóa dịch vụ cho đơn đang ở trạng thái hợp lệ (Trạng thái: ${formatStatusVN(booking.status)})` };
  }
  if (["PAID", "PARTIAL", "CUSTOMER_NOT_PAID"].includes(booking.paymentStatus)) {
    return { isValid: false, message: "Không thể xóa dịch vụ khi đã thanh toán (một phần, toàn bộ hoặc ghi nợ)." };
  }

  const activeServices = bookingServices.filter(s => s.status !== "CANCELLED");
  if (activeServices.length <= 1) {
    return { isValid: false, message: "Không thể xóa dịch vụ cuối cùng của đơn đặt lịch. Hãy thực hiện Hủy lịch (Cancel Booking) thay thế." };
  }

  const serviceToRemove = activeServices.find(s => s.service_id === serviceIdToRemove);
  if (!serviceToRemove) {
    return { isValid: false, message: "Dịch vụ không tồn tại trong đơn đặt lịch này." };
  }

  if (["COMPLETED", "IN_PROGRESS"].includes(serviceToRemove.status)) {
    return { isValid: false, message: `Không thể xóa dịch vụ đang ở trạng thái: ${formatStatusVN(serviceToRemove.status)}` };
  }

  return { isValid: true, serviceToRemove };
};

export const validateUpdateBookingInfo = (booking) => {
  if (["COMPLETED", "CANCELLED", "NO_SHOW"].includes(booking.status)) {
    return { isValid: false, message: `Không thể cập nhật thông tin cho đơn đặt lịch đã ở trạng thái: ${formatStatusVN(booking.status)}` };
  }
  return { isValid: true };
};

// validation barber schedule
export const validateScheduleCreation = async (barberId, workDate, startTime, endTime) => {
  const { todayStr } = getCurrentTimeInfo();

  // Barber phải tồn tại và đang ACTIVE
  const barber = await findActiveBarberById(barberId);
  if (!barber) {
    return {
      isValid: false,
      message: "Thợ cắt tóc không tồn tại hoặc đã ngừng hoạt động.",
    };
  }

  // Không cho phép tạo lịch trong quá khứ
  if (workDate < todayStr) {
    return {
      isValid: false,
      message: "Không thể tạo lịch làm việc cho ngày trong quá khứ.",
    };
  }

  // startTime phải nhỏ hơn endTime
  const startMins = timeToMinutes(startTime);
  const endMins = timeToMinutes(endTime);
  if (startMins >= endMins) {
    return {
      isValid: false,
      message: "Giờ bắt đầu phải nhỏ hơn giờ kết thúc.",
    };
  }

  // Mỗi Barber chỉ có 1 lịch trong ngày
  const existingSchedule = await findBarberScheduleByDate(barberId, workDate);
  if (existingSchedule) {
    return {
      isValid: false,
      message: `Thợ cắt tóc đã có lịch làm việc trong ngày ${workDate}.`,
    };
  }

  return { isValid: true };
};

export const validateScheduleUpdate = async (schedule, newStartTime, newEndTime) => {
  const { todayStr } = getCurrentTimeInfo();

  // Không cho phép sửa lịch trong quá khứ
  if (schedule.workDate < todayStr) {
    return {
      isValid: false,
      message: "Không thể cập nhật lịch làm việc của ngày trong quá khứ.",
    };
  }

  // startTime phải nhỏ hơn endTime
  const startMins = timeToMinutes(newStartTime);
  const endMins = timeToMinutes(newEndTime);
  if (startMins >= endMins) {
    return {
      isValid: false,
      message: "Giờ bắt đầu phải nhỏ hơn giờ kết thúc.",
    };
  }

  // Kiểm tra xem có Booking đang Active trong ngày không
  const existingBookings = await findExistingBookingsByDate(schedule.barberId, schedule.workDate);
  const activeStatuses = ["PENDING_CONFIRMATION", "CONFIRMED", "CHECKED_IN", "IN_PROGRESS"];
  
  const hasActiveBooking = existingBookings.some((b) => activeStatuses.includes(b.status));

  if (hasActiveBooking) {
    return {
      isValid: false,
      message: "Lịch làm việc này đang có đơn đặt lịch chờ xử lý hoặc đang thực hiện. Vui lòng chuyển các đơn đặt lịch này sang thợ khác hoặc ngày khác trước khi cập nhật lịch làm việc.",
    };
  }

  return { isValid: true };
};

export const validateScheduleDeletion = async (schedule) => {
  const { todayStr } = getCurrentTimeInfo();

  // Không cho phép xóa lịch trong quá khứ
  if (schedule.workDate < todayStr) {
    return {
      isValid: false,
      message: "Không thể xóa lịch làm việc của ngày trong quá khứ.",
    };
  }

  // Kiểm tra xem có Booking đang Active trong ngày không
  const existingBookings = await findExistingBookingsByDate(schedule.barberId, schedule.workDate);
  const activeStatuses = ["PENDING_CONFIRMATION", "CONFIRMED", "CHECKED_IN", "IN_PROGRESS"];
  
  const hasActiveBooking = existingBookings.some((b) => activeStatuses.includes(b.status));

  if (hasActiveBooking) {
    return {
      isValid: false,
      message: "Lịch làm việc này đang có đơn đặt lịch chờ xử lý hoặc đang thực hiện. Vui lòng chuyển các đơn đặt lịch này sang thợ khác hoặc ngày khác trước khi xóa lịch làm việc.",
    };
  }

  return { isValid: true };
};

// Lấy danh sách ID tài khoản (userId) của tất cả Admin, Lễ tân và Thợ cắt tóc được phân công (động theo DB)
export const getStaffRecipientIds = async (assignedBarberId = null, transaction = null) => {
  try {
    const staffUsers = await User.findAll({
      where: { role: ["ADMIN", "RECEPTIONIST"] },
      attributes: ["id"],
      transaction,
    });
    const userIds = staffUsers.map((u) => u.id);

    if (assignedBarberId) {
      const barber = await Barber.findByPk(assignedBarberId, {
        include: [{ model: Employee, as: "employee", attributes: ["userId"] }],
        transaction,
      });
      if (barber?.employee?.userId && !userIds.includes(barber.employee.userId)) {
        userIds.push(barber.employee.userId);
      }
    }
    return userIds;
  } catch (err) {
    console.error("Error in getStaffRecipientIds:", err.message);
    return [];
  }
};
