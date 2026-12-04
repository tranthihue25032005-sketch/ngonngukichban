import { asyncHandler } from "../../lib/asyncHandler.js";
import { otpStore } from "../../lib/otpStore.js";
import {
  createBookingTransaction,
  findActiveServicesByIds,
  findConflictingBookingWithLock,
  findExistingBookingsByDate,
  getBarberRecentBookingCounts,
  calculateBookingDurations,
  findAvailableBarbersForSlot,
  countNoShowBookings,
  cancelBookingTransaction,
  checkInBookingTransaction,
  markNoShowTransaction,
  checkoutBookingTransaction,
  addServiceToBookingTransaction,
  updateBookingServicesTransaction,
  reassignBarberTransaction,
  rescheduleBookingTransaction,
  findAllBookings,
  findBookingDetailById,
  confirmBookingTransaction,
  startServiceBookingTransaction,
  completeServiceBookingTransaction,
  removeServiceFromBookingTransaction,
  updateBookingInfoTransaction,
  getBookingMetricsByDate,
  getSystemUserId,
  findAllActiveBarbers,
  findBarberScheduleByDate,
  getBarberIdByUserId,
} from "./booking.repository.js";
import { minutesToTime, timeToMinutes } from "../../lib/helper.js";
import { BOOKING_RULES, SLOT_UNAVAILABLE_REASON, formatStatusVN } from "./booking.constant.js";
import { sequelize } from "../../config/database.js";
import {
  validateBarberAndShift,
  getCurrentTimeInfo,
  calculateVoucherDiscount,
  validateCancellationRules,
  calculateCancellationRefund,
  validateCheckIn,
  validateNoShow,
  validateCheckout,
  validateReschedule,
  validateReassignBarber,
  validateAddService,
  validateRemoveService,
  validateUpdateBookingInfo,
  getStaffRecipientIds,
} from "./booking.helper.js";
import { sendBookingConfirmation, sendCancellationEmail, sendServiceCompletedEmailWithPDF, sendConfirmedEmail, sendRescheduleEmail, sendReassignBarberEmail } from "../mail/mail.service.js";
import { Booking, BookingService, Employee, Barber, Service, Voucher, Payment, BookingStatusLog, User, BarberSchedule, Wallet, WalletTransaction, Notification } from "../../../models/index.js";
import { Op } from "sequelize";
import {
  USER_ROLES,
  BOOKING_STATUS,
  BOOKING_PAYMENT_STATUS,
  PAYMENT_STATUS,
  PAYMENT_METHOD
} from "../../lib/constants.js";

// Lấy danh sách Booking
export const getBookings = asyncHandler(async (req, res) => {
  const {
    page = 1,
    limit = 10,
    search,
    barberId,
    status,
    paymentStatus,
    paymentMethod,
    dateFrom,
    dateTo,
    createdFrom,
    createdTo,
    sortBy = "createdAt",
    sortOrder = "DESC"
  } = req.query;

  // Tính toán phân trang
  const offset = (page - 1) * limit;

  const filters = { search, barberId, status, paymentStatus, paymentMethod, dateFrom, dateTo, createdFrom, createdTo };
  const sort = { sortBy, sortOrder: sortOrder.toUpperCase() };
  const result = await findAllBookings(filters, { offset, limit: parseInt(limit) }, sort);

  return res.status(200).json({
    success: true,
    message: "Lấy danh sách đơn đặt lịch thành công",
    data: result.rows,
    meta: {
      totalItems: result.count,
      currentPage: parseInt(page),
      totalPages: Math.ceil(result.count / limit),
      itemsPerPage: parseInt(limit)
    }
  });
});

// Lấy chi tiết Booking
export const getBookingDetail = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const booking = await findBookingDetailById(id);
  if (!booking) {
    return res.status(404).json({ success: false, message: "Không tìm thấy đơn đặt lịch" });
  }

  return res.status(200).json({
    success: true,
    message: "Lấy thông tin chi tiết đơn đặt lịch thành công",
    data: booking
  });
});

// Lấy danh sách khung giờ trống trong ngày
export const getAvailableSlots = asyncHandler(async (req, res) => {
  const { barberId, date, duration } = req.query;
  const serviceDuration = parseInt(duration, 10);
  const parsedBarberId = barberId ? parseInt(barberId, 10) : null;

  const { todayStr, currentMinutesOfDay } = getCurrentTimeInfo();
  let barbersToCheck = [];

  if (parsedBarberId) {
    barbersToCheck.push(parsedBarberId);
  } else {
    // Nếu Random Barber, lấy tất cả thợ đang active
    const activeBarbers = await Barber.findAll();
    barbersToCheck = activeBarbers.map((b) => b.id);
  }

  const allSlotsMap = new Map();

  for (const bId of barbersToCheck) {
    const shiftCheck = await validateBarberAndShift({
      barberId: bId,
      date,
      startTime: null,
      duration: serviceDuration,
      isBookingCreation: false
    });
    if (!shiftCheck.isValid) continue;

    const { schedule } = shiftCheck;
    const shiftStartMins = timeToMinutes(schedule.startTime);
    const shiftEndMins = timeToMinutes(schedule.endTime);
    const interval = BOOKING_RULES.SLOT_INTERVAL_MINUTES || 30;

    for (let slotStartMins = shiftStartMins; slotStartMins < shiftEndMins; slotStartMins += interval) {
      const slotEndMins = slotStartMins + serviceDuration;
      const startTimeStr = minutesToTime(slotStartMins).slice(0, 5);
      const endTimeStr = minutesToTime(slotEndMins).slice(0, 5);

      let isAvailable = true;

      // Disable past times
      if (date < todayStr) {
        isAvailable = false;
      } else if (date === todayStr) {
        const viewerRole = req.user ? req.user.role : "CUSTOMER";
        if (viewerRole === "CUSTOMER" && slotStartMins <= currentMinutesOfDay + BOOKING_RULES.MIN_ADVANCE_TIME_MINUTES) {
          isAvailable = false;
        } else if (viewerRole !== "CUSTOMER" && slotStartMins < currentMinutesOfDay) {
          isAvailable = false;
        }
      }

      if (!allSlotsMap.has(startTimeStr) || isAvailable) {
        allSlotsMap.set(startTimeStr, {
          startTime: startTimeStr,
          endTime: endTimeStr,
          isAvailable: isAvailable,
          reason: isAvailable ? null : SLOT_UNAVAILABLE_REASON.PAST_TIME,
        });
      }
    }
  }

  const slots = Array.from(allSlotsMap.values()).sort((a, b) => (a.startTime > b.startTime ? 1 : -1));

  return res.status(200).json({
    success: true,
    data: {
      barberId: parsedBarberId || null,
      date,
      duration: serviceDuration,
      availableSlots: slots,
      totalSlots: slots.length,
    },
    message: `Đã tìm thấy ${slots.length} khung giờ khả dụng`,
  });
});

// Lấy danh sách thợ rảnh trong khung giờ
// Hàm tìm kiếm slot thay thế khi không có thợ rảnh
async function findAlternativeSlots(targetDate, requestedStartTime, serviceDuration, reqUserRole) {
  const suggestions = [];
  const { todayStr, currentMinutesOfDay } = getCurrentTimeInfo();
  const requestedMins = timeToMinutes(requestedStartTime);
  const interval = BOOKING_RULES.SLOT_INTERVAL_MINUTES || 30;

  const checkDates = [targetDate];
  for (let i = 1; i <= 2; i++) {
    const d = new Date(targetDate);
    d.setDate(d.getDate() + i);
    checkDates.push(d.toISOString().split("T")[0]);
  }

  const activeBarbers = await Barber.findAll({
    include: [{ model: Employee, as: "employee", where: { status: "ACTIVE" } }]
  });
  
  if (activeBarbers.length === 0) return suggestions;

  for (const date of checkDates) {
    if (date < todayStr) continue;
    const availableSlotsForDate = [];
    const startOfDayMins = 8 * 60;
    const endOfDayMins = 22 * 60;
    
    const barberSchedules = {};
    const barberBookings = {};
    
    for (const barber of activeBarbers) {
      const shiftCheck = await validateBarberAndShift({
        barberId: barber.id,
        date,
        startTime: null,
        duration: serviceDuration,
        isBookingCreation: false,
      });
      if (shiftCheck.isValid) {
        barberSchedules[barber.id] = shiftCheck.schedule;
        barberBookings[barber.id] = await findExistingBookingsByDate(barber.id, date);
      }
    }

    for (let slotMins = startOfDayMins; slotMins <= endOfDayMins; slotMins += interval) {
      if (date === todayStr) {
        if (reqUserRole === "CUSTOMER" && slotMins <= currentMinutesOfDay + BOOKING_RULES.MIN_ADVANCE_TIME_MINUTES) {
          continue;
        } else if (reqUserRole !== "CUSTOMER" && slotMins < currentMinutesOfDay) {
          continue;
        }
      }

      const slotEndMins = slotMins + serviceDuration;
      let hasAvailableBarber = false;

      for (const barber of activeBarbers) {
        const schedule = barberSchedules[barber.id];
        if (!schedule) continue;

        const shiftStartMins = timeToMinutes(schedule.startTime);
        const shiftEndMins = timeToMinutes(schedule.endTime);

        if (slotMins < shiftStartMins || slotEndMins > shiftEndMins) continue;

        const existingBookings = barberBookings[barber.id];
        let isConflict = false;

        for (const booking of existingBookings) {
          const bookedStartMins = timeToMinutes(booking.startTime);
          const services = booking.bookingServices?.map(bs => bs.service).filter(Boolean) || [];
          const { barberDuration: existingBarberDuration } = calculateBookingDurations(services);
          const durationToUse = services.length > 0 ? existingBarberDuration : booking.totalDuration;
          const bookedBarberEndMins = bookedStartMins + durationToUse;
          
          if (slotMins < bookedBarberEndMins && slotEndMins > bookedStartMins) {
            isConflict = true;
            break;
          }
        }

        if (!isConflict) {
          hasAvailableBarber = true;
          break;
        }
      }

      if (hasAvailableBarber) {
        availableSlotsForDate.push({
          date,
          time: minutesToTime(slotMins).slice(0, 5),
          diff: Math.abs(slotMins - requestedMins),
        });
      }
    }

    if (availableSlotsForDate.length > 0) {
      if (date === targetDate) {
        availableSlotsForDate.sort((a, b) => a.diff - b.diff);
      } else {
        availableSlotsForDate.sort((a, b) => (a.time > b.time ? 1 : -1));
      }
      suggestions.push(...availableSlotsForDate.slice(0, 3));
      if (suggestions.length >= 3) break;
    }
  }

  return suggestions.slice(0, 5);
}

export const getAvailableBarbersForSlot = asyncHandler(async (req, res) => {
  const { date, startTime, duration } = req.query;
  const serviceDuration = parseInt(duration, 10);

  if (!date || !startTime || !serviceDuration) {
    return res.status(400).json({ success: false, message: "Thiếu thông tin date, startTime, duration" });
  }

  const { todayStr, currentMinutesOfDay } = getCurrentTimeInfo();

  if (date < todayStr) {
    return res.status(200).json({ success: true, data: [] });
  }
  const startMins = timeToMinutes(startTime);
  if (date === todayStr) {
    const viewerRole = req.user ? req.user.role : "CUSTOMER";
    if (viewerRole === "CUSTOMER" && startMins <= currentMinutesOfDay + BOOKING_RULES.MIN_ADVANCE_TIME_MINUTES) {
      return res.status(200).json({ success: true, data: [] });
    }
  }

  const endMins = startMins + serviceDuration;

  const activeBarbers = await Barber.findAll({
    include: [
      {
        model: Employee,
        as: "employee",
        where: { status: "ACTIVE" },
        include: [
          {
            model: User,
            as: "user",
            where: { status: "ACTIVE" },
            attributes: ["id", "fullName", "email", "phone", "avatarUrl"],
          },
        ],
      },
    ],
  });

  const availableBarbers = [];
  const barberIds = activeBarbers.map(b => b.id);
  const recentBookingCounts = await getBarberRecentBookingCounts(barberIds, date);

  for (const barber of activeBarbers) {
    const bId = barber.id;
    const shiftCheck = await validateBarberAndShift({
      barberId: bId,
      date,
      startTime: null,
      duration: serviceDuration,
      isBookingCreation: false,
    });
    
    if (!shiftCheck.isValid) continue;

    const existingBookings = await findExistingBookingsByDate(bId, date);
    let isConflict = false;

    for (const booking of existingBookings) {
      const bookedStartMins = timeToMinutes(booking.startTime);
      const services = booking.bookingServices?.map(bs => bs.service).filter(Boolean) || [];
      const { barberDuration: existingBarberDuration } = calculateBookingDurations(services);
      const durationToUse = services.length > 0 ? existingBarberDuration : booking.totalDuration;
      const bookedBarberEndMins = bookedStartMins + durationToUse;
      
      if (startMins < bookedBarberEndMins && endMins > bookedStartMins) {
        isConflict = true;
        break;
      }
    }

    if (!isConflict) {
      const u = barber.employee?.user;
      if (u) {
        availableBarbers.push({
          ...barber.toJSON(),
          userId: u.id,
          fullName: u.fullName,
          email: u.email,
          phone: u.phone,
          avatar: u.avatarUrl,
          bookingCountToday: existingBookings.length, // Đã sửa key để phân biệt
          recentBookingCount: recentBookingCounts[barber.id] || 0,
          salary: barber.employee?.salary || 0,
        });
      }
    }
  }

  let suggestions = [];
  if (availableBarbers.length === 0) {
    const viewerRole = req.user ? req.user.role : "CUSTOMER";
    suggestions = await findAlternativeSlots(date, startTime, serviceDuration, viewerRole);
  }

  return res.status(200).json({
    success: true,
    data: availableBarbers,
    suggestions,
    message: availableBarbers.length > 0 
      ? `Đã tìm thấy ${availableBarbers.length} thợ rảnh` 
      : "Không có thợ rảnh, gợi ý các khung giờ khác",
  });
});

export const createBooking = asyncHandler(async (req, res) => {
  const { serviceIds, barberId, bookingDate, startTime, paymentMethod, voucherId, customerName, customerPhone, note, walletOtp } = req.body;

  // lấy id khách hàng từ token đăng nhập
  const customerId = req.body.customerId || (req.user ? req.user.id : null);
  const fallbackName = req.user ? req.user.fullName : "Khách hàng";
  const fallbackPhone = req.user ? req.user.phone : "";

  // DEBUG: Xem req.body nhận được gì
  console.log('[CreateBooking] paymentMethod:', paymentMethod, '| walletOtp:', walletOtp, '| keys:', Object.keys(req.body));

  // Xác thực OTP sẽ được kiểm tra SAU khi tính depositAmount

  // kiểm tra toàn bộ ds dịch vụ có tồn tại không
  const services = await findActiveServicesByIds(serviceIds);
  if (services.length !== serviceIds.length) {
    return res.status(400).json({
      success: false,
      message: "Một hoặc nhiều dịch vụ bạn chọn không tồn tại hoặc không hoạt động",
    });
  }

  // Tính tổng thời lượng và tổng tiền lấy từ db (Tách riêng Spa & Barber)
  const { totalDuration, barberDuration, totalAmount: totalServiceAmount } = calculateBookingDurations(services);

  const startMins = timeToMinutes(startTime);
  const endMins = startMins + totalDuration;
  const barberEndMins = startMins + barberDuration;
  
  const endTimeStr = minutesToTime(endMins);
  const barberEndTimeStr = minutesToTime(barberEndMins);

  // Xử lý Random Barber nếu khách không chọn thợ
  let assignedBarberId = barberId;
  if (!assignedBarberId) {
    const randomBarber = await findAvailableBarbersForSlot(bookingDate, startTime, barberEndTimeStr, endTimeStr);
    if (!randomBarber) {
      return res.status(400).json({
        success: false,
        message: "Hiện không có thợ nào rảnh vào khung giờ này, vui lòng chọn giờ khác.",
      });
    }
    assignedBarberId = randomBarber.id;
  }

  // Lấy vai trò người thao tác
  const actorRole = req.user ? req.user.role : "CUSTOMER";

  // Gọi helper kiểm tra thợ, ca làm việc, thời gian trong ca, và quy tắc đặt trước 30 phút
  const shiftCheck = await validateBarberAndShift({
    barberId: assignedBarberId,
    date: bookingDate,
    startTime,
    duration: totalDuration,
    isBookingCreation: true,
    actorRole
  });
  if (!shiftCheck.isValid) {
    return res.status(shiftCheck.errorResponse.status).json(shiftCheck.errorResponse.payload);
  }

  const { barber } = shiftCheck;

  // Gọi helper kiểm tra và tính tiền giảm giá từ Voucher
  let discountAmount = 0;
  if (voucherId) {
    const voucherCheck = await calculateVoucherDiscount(voucherId, totalServiceAmount);
    if (!voucherCheck.isValid) {
      return res.status(400).json({
        success: false,
        message: voucherCheck.message,
      });
    }
    discountAmount = voucherCheck.discountAmount;
  }

  // Tổng hóa đơn phải thanh toán sau giảm giá
  const totalAmount = Math.max(totalServiceAmount - discountAmount, 0);

  // Tính toán tiền đặt cọc
  let depositAmount = 0;
  
  // Đếm số lần No-Show trực tiếp từ CSDL thay vì đọc biến tĩnh
  const noShowCount = await countNoShowBookings(customerId || 1);

  const isCustomer = req.user && req.user.role === "CUSTOMER";

  if (isCustomer && (totalServiceAmount >= (BOOKING_RULES.DEPOSIT_THRESHOLD_AMOUNT || 200000) || noShowCount >= 1)) {
    depositAmount = totalServiceAmount * (BOOKING_RULES.DEPOSIT_PERCENTAGE || 0.3);
  }

  // Kiểm tra OTP khi thanh toán bằng Ví và có cọc
  if (paymentMethod === "WALLET" && depositAmount > 0) {
    if (!walletOtp) {
      return res.status(400).json({ success: false, message: "Vui lòng xác thực OTP trước khi thanh toán bằng Ví" });
    }
    const otpKey = String(customerId);
    console.log('[createBooking OTP] checking key:', otpKey, '| received walletOtp:', walletOtp, '| store size:', otpStore.size, '| keys:', [...otpStore.keys()]);
    const storedOtp = otpStore.get(otpKey);
    if (!storedOtp) {
      return res.status(400).json({ success: false, message: "Mã OTP chưa được gửi hoặc đã hết hạn. Vui lòng yêu cầu OTP mới" });
    }
    if (storedOtp.code !== String(walletOtp)) {
      return res.status(400).json({ success: false, message: "Mã OTP không chính xác" });
    }
    if (Date.now() > storedOtp.expiresAt) {
      otpStore.delete(otpKey);
      return res.status(400).json({ success: false, message: "Mã OTP đã hết hạn, vui lòng yêu cầu mã mới" });
    }
    // OTP hợp lệ → xóa khỏi store
    otpStore.delete(otpKey);
  }

  // Mở transaction và khóa chống trùng lịch
  const transaction = await sequelize.transaction();

  try {
    // Kiểm tra xung đột lịch với Lock, dựa trên thời gian thực tế Barber bị chiếm
    const conflictingBooking = await findConflictingBookingWithLock(assignedBarberId, bookingDate, startTime, barberEndTimeStr, transaction);

    if (conflictingBooking) {
      await transaction.rollback(); 
      return res.status(409).json({
        success: false,
        message: "Khung giờ này vừa có khách hàng khác đặt thành công, vui lòng chọn mốc giờ khác",
      });
    }

    // Sinh mã booking code theo định dạng VFB-DDMMYYYY-random
    const [year, month, day] = bookingDate.split("-");
    const datePart = (day && month && year) ? `${day}${month}${year}` : Date.now().toString().slice(-8);
    const randomDigits = Math.floor(1000 + Math.random() * 9000);
    const bookingCode = `${BOOKING_RULES.BOOKING_CODE_PREFIX || "VFB"}-${datePart}-${randomDigits}`;

    // Chuẩn bị dữ liệu cho bảng bookings
    const bookingData = {
      bookingCode,
      customerId: customerId || 1, // Fallback ID khách (hoặc từ JWT)
      barberId: assignedBarberId,
      voucherId: voucherId || null,
      customerName: customerName || fallbackName,
      customerPhone: customerPhone || fallbackPhone,
      bookingDate,
      startTime,
      endTime: endTimeStr,
      totalDuration,
      totalAmount,
      depositAmount,
      note: note || "",
      status: (req.user && req.user.role !== "CUSTOMER") ? BOOKING_STATUS.CONFIRMED : (paymentMethod === PAYMENT_METHOD.WALLET ? BOOKING_STATUS.CONFIRMED : BOOKING_STATUS.PENDING_CONFIRMATION),
      paymentStatus: paymentMethod === PAYMENT_METHOD.WALLET 
        ? (depositAmount > 0 ? BOOKING_PAYMENT_STATUS.DEPOSITED : BOOKING_PAYMENT_STATUS.PAID)
        : (depositAmount > 0 ? BOOKING_PAYMENT_STATUS.WAITING_DEPOSIT : BOOKING_PAYMENT_STATUS.UNPAID),
    };

    // Chuẩn bị dữ liệu cho booking_service
    const bookingServicesData = services.map((service) => ({
      serviceId: service.id,
      employeeId: barber.employeeId,
      servicePrice: service.price,
      durationMinutes: service.duration_minutes,
      status: "PENDING",
    }));

    const paymentAmount = depositAmount > 0 ? depositAmount : totalAmount;

    // Trừ tiền từ Ví nếu khách chọn thanh toán bằng Ví
    if (paymentMethod === PAYMENT_METHOD.WALLET) {
      if (!customerId) {
        await transaction.rollback();
        return res.status(401).json({ success: false, message: "Vui lòng đăng nhập để sử dụng Ví" });
      }
      const wallet = await Wallet.findOne({ where: { customerId }, transaction });
      if (!wallet || wallet.balance < paymentAmount) {
        await transaction.rollback();
        return res.status(400).json({ success: false, message: "Số dư Ví không đủ để thanh toán" });
      }
      wallet.balance = Number(wallet.balance) - Number(paymentAmount);
      await wallet.save({ transaction });

      // Lưu lịch sử giao dịch
      await WalletTransaction.create({
        walletId: wallet.id,
        amount: paymentAmount,
        type: "PAYMENT",
        status: "COMPLETED",
        description: `Thanh toán ${depositAmount > 0 ? "đặt cọc" : "toàn bộ"} cho đơn đặt lịch #${bookingCode}`
      }, { transaction });
    }

    // Chuẩn bị dữ liệu cho bảng payments
    const paymentData = {
      paymentMethod,
      amount: paymentAmount,
      paymentStatus: paymentMethod === PAYMENT_METHOD.WALLET ? PAYMENT_STATUS.SUCCESS : PAYMENT_STATUS.PENDING,
    };

    // Chuẩn bị dữ liệu cho nhật ký booking_status_logs
    const statusLogData = {
      changedBy: (req.user ? req.user.id : null) || (await getSystemUserId(transaction)),
      oldStatus: null,
      newStatus: bookingData.status,
      changeReason: `Tạo đơn đặt lịch mới gồm ${services.length} dịch vụ`,
    };

    // Lấy danh sách ID tài khoản (userId) của Admin, Lễ tân và Thợ được phân công từ CSDL (động 100%)
    const staffIds = await getStaffRecipientIds(assignedBarberId, transaction);

    let customerNotifMsg = `Đơn đặt lịch #${bookingCode} đã được tạo thành công lúc ${startTime} ngày ${bookingDate}.`;
    if (bookingData.status === BOOKING_STATUS.CONFIRMED) {
      customerNotifMsg += ' Lịch hẹn của bạn đã được xác nhận.';
    } else if (depositAmount > 0) {
      customerNotifMsg += ' Lịch hẹn sẽ tự động được xác nhận sau khi bạn hoàn tất thanh toán cọc.';
    } else {
      customerNotifMsg += ' Vui lòng chờ salon xác nhận.';
    }

    // Chuẩn bị thông báo
    const notificationData = [
      {
        userId: customerId || (await getSystemUserId(transaction)),
        title: "Đặt lịch thành công",
        content: customerNotifMsg,
        notificationType: "BOOKING"
      },
      ...staffIds.map((id) => ({
        userId: id,
        title: "Có lịch hẹn mới",
        content: `Khách hàng vừa tạo đơn đặt lịch #${bookingCode} lúc ${startTime} ngày ${bookingDate}.`,
        notificationType: "BOOKING"
      })),
    ];

    // Ghi đồng thời tất cả vào Transaction
    const newBooking = await createBookingTransaction(
      bookingData, 
      bookingServicesData, 
      paymentData, 
      statusLogData, 
      notificationData, 
      voucherId, 
      transaction
    );

    await transaction.commit();

    // Bắn ngầm email Xác nhận đặt lịch 
    try {
      if (customerId) {
        const customer = await User.findByPk(customerId);
        if (customer && customer.email) {
          const barber = await Barber.findByPk(assignedBarberId, {
            include: [
              {
                model: Employee,
                as: 'employee',
                include: [
                  {
                    model: User,
                    as: 'user',
                    attributes: ['fullName']
                  }
                ]
              }
            ]
          });
          const barberName = barber?.employee?.user?.fullName || "Thợ cắt tóc";
          
          sendBookingConfirmation(customer.email, {
            bookingId: newBooking.id,
            booking_code: newBooking.bookingCode,
            customerName: newBooking.customerName,
            time: newBooking.startTime.slice(0, 5),
            date: newBooking.bookingDate,
            barberName: barberName,
            services: services.map(s => s.name).join(", "),
            originalAmount: totalServiceAmount,
            discountAmount: discountAmount,
            totalAmount: newBooking.totalAmount,
            depositAmount: newBooking.depositAmount || 0
          });
          
          if (paymentMethod === PAYMENT_METHOD.WALLET && newBooking.depositAmount > 0) {
            const { sendDepositReceiptEmail } = await import('../mail/mail.service.js');
            sendDepositReceiptEmail(customer.email, {
              bookingId: newBooking.id,
              booking_code: newBooking.bookingCode,
              customerName: newBooking.customerName,
              time: newBooking.startTime.slice(0, 5),
              date: newBooking.bookingDate,
              barberName: barberName,
              services: services.map(s => s.name).join(", "),
              totalAmount: newBooking.totalAmount,
              depositAmount: newBooking.depositAmount
            });
          }
        }
      }
    } catch (mailErr) {
      console.error("Error dispatching booking confirmation email:", mailErr);
    }
    
    return res.status(201).json({
      success: true,
      message: "Đặt lịch thành công",
      data: {
        bookingId: newBooking.id,
        bookingCode: newBooking.bookingCode,
        customerName: newBooking.customerName,
        customerPhone: newBooking.customerPhone,
        barberId: newBooking.barberId,
        bookingDate: newBooking.bookingDate,
        startTime: newBooking.startTime.slice(0, 5),
        endTime: newBooking.endTime.slice(0, 5),
        totalDuration: newBooking.totalDuration,
        totalServiceAmount,
        discountAmount,
        totalAmount: newBooking.totalAmount,
        depositAmount: newBooking.depositAmount,
        status: newBooking.status,
        paymentStatus: newBooking.paymentStatus,
        services: services.map((s) => ({
          id: s.id,
          name: s.name,
          price: s.price,
          durationMinutes: s.duration_minutes,
        })),
      },
    });
  } catch (error) {
    if (transaction && !transaction.finished) {
      await transaction.rollback();
    }
    console.error("Transaction Error in createBooking:", error);
    return res.status(500).json({
      success: false,
      message: "Lỗi hệ thống khi tạo đơn đặt lịch, toàn bộ dữ liệu đã được hoàn tác an toàn",
      error: error.message,
    });
  }
});

// Xem trước kết quả thanh toán Checkout (Tính toán Voucher từ phía Backend)
export const getCheckoutPreview = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { voucherId } = req.query; // Có thể null hoặc undefined

  const booking = await Booking.findByPk(id, {
    include: [{ model: BookingService, as: "bookingServices", where: { status: { [Op.ne]: "CANCELLED" } }, required: false }]
  });

  if (!booking) {
    return res.status(404).json({ success: false, message: "Không tìm thấy đơn đặt lịch" });
  }

  // Logic tính tổng tiền dịch vụ (subtotal) giống trong checkoutBooking
  let totalServiceAmount = 0;
  if (booking.bookingServices && booking.bookingServices.length > 0) {
    for (const svc of booking.bookingServices) {
      if (svc.status !== "CANCELLED") {
        totalServiceAmount += parseFloat(svc.servicePrice);
      }
    }
  } else {
    totalServiceAmount = parseFloat(booking.totalAmount);
  }

  let discountAmount = 0;
  let voucherInfo = null;

  if (voucherId && voucherId !== 'null' && voucherId !== 'undefined') {
    const voucherData = await calculateVoucherDiscount(voucherId, totalServiceAmount);
    voucherInfo = voucherData; // voucherData có { isValid, message, discountAmount, voucher }
    if (voucherData.isValid) {
      discountAmount = voucherData.discountAmount;
    }
  }

  const finalAmount = Math.max(totalServiceAmount - discountAmount, 0);

  return res.status(200).json({
    success: true,
    data: {
      subtotal: totalServiceAmount,
      discountAmount,
      finalAmount,
      voucher: voucherInfo ? {
        isValid: voucherInfo.isValid,
        message: voucherInfo.message,
        code: voucherInfo.voucher?.code,
        name: voucherInfo.voucher?.name,
        discountValue: voucherInfo.voucher?.discountValue,
        discountType: voucherInfo.voucher?.discountType,
        minOrderAmount: voucherInfo.voucher?.minOrderAmount
      } : null
    }
  });
});

// Vận hành (Lễ tân/Admin): Xác nhận đơn đặt lịch
export const confirmBooking = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const adminId = req.user.id;

  const transaction = await sequelize.transaction();
  try {
    const booking = await Booking.findByPk(id, { transaction });
    if (!booking) {
      await transaction.rollback();
      return res.status(404).json({ success: false, message: "Không tìm thấy đơn đặt lịch" });
    }

    if (booking.status !== BOOKING_STATUS.PENDING_CONFIRMATION) {
      await transaction.rollback();
      return res.status(400).json({ 
        success: false, 
        message: "Đơn đặt lịch không ở trạng thái chờ xác nhận" 
      });
    }

    
      if (booking.paymentStatus === "WAITING_DEPOSIT") {
        await transaction.rollback();
        return res.status(400).json({ 
          success: false, 
          message: "Không thể xác nhận do đơn đang chờ đặt cọc. Vui lòng thanh toán cọc trước." 
        });
      }

      const updatedBooking = await confirmBookingTransaction(id, adminId, transaction);

    // Gửi thông báo
    await Notification.create({
      userId: booking.customerId,
      title: "Đơn đặt lịch đã được xác nhận",
      content: `Đơn đặt lịch #${booking.bookingCode} của bạn đã được salon xác nhận. Hẹn gặp bạn tại salon vào lúc ${booking.startTime.slice(0, 5)} ngày ${booking.bookingDate}!`,
      notificationType: "BOOKING",
      referenceId: booking.id,
    }, { transaction });

    await transaction.commit();

    // Gửi email xác nhận
    findBookingDetailById(id).then(detail => {
      if (detail && detail.customer && detail.customer.email) {
        const barberName = detail.barber?.employee?.user?.fullName || "Thợ cắt tóc";
        const servicesStr = detail.bookingServices ? detail.bookingServices.map(s => s.service?.name).join(', ') : "";
        sendConfirmedEmail(detail.customer.email, {
          bookingId: detail.id,
          booking_code: detail.bookingCode,
          customerName: detail.customerName || detail.customer.fullName,
          time: detail.startTime.slice(0, 5),
          date: detail.bookingDate,
          barberName: barberName,
          services: servicesStr,
          originalAmount: detail.totalAmount,
          discountAmount: detail.discountAmount || 0,
          totalAmount: detail.totalAmount,
          depositAmount: detail.depositAmount || 0,
          totalDuration: detail.totalDuration
        });
      }
    }).catch(err => console.error("Error fetching detail for confirmation email:", err));
    return res.status(200).json({
      success: true,
      message: "Xác nhận đơn đặt lịch thành công",
      data: updatedBooking
    });
  } catch (error) {
    await transaction.rollback();
    return res.status(500).json({ success: false, message: error.message });
  }
});

// Hủy đơn đặt lịch
export const cancelBooking = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { reason } = req.body;
  const user = req.user;

  // Khởi tạo Transaction tại Controller
  const transaction = await sequelize.transaction();
  try {
    // Fetch dữ liệu cần thiết
    const booking = await Booking.findByPk(id, { transaction });
    if (!booking) {
      await transaction.rollback();
      return res.status(404).json({ success: false, message: "Không tìm thấy đơn đặt lịch" });
    }

    // Bổ sung Security Check: Khách hàng không được hủy đơn người khác
    if (user.role === "CUSTOMER" && booking.customerId !== user.id) {
      await transaction.rollback();
      return res.status(403).json({ success: false, message: "Bạn không có quyền thao tác trên đơn này" });
    }

    // Lấy giao dịch thanh toán thành công của đơn này (Để hoàn tiền)
    const payment = await Payment.findOne({
      where: { bookingId: id, paymentStatus: "SUCCESS" },
      transaction
    });

    const validation = validateCancellationRules(booking, user);
    if (!validation.isValid) {
      await transaction.rollback();
      return res.status(400).json({ success: false, message: validation.message });
    }

    const defaultReason = user.role === "CUSTOMER" ? "[Khách hủy] Khách hàng tự hủy trên App" : "[Quản trị viên / Lễ tân hủy] Admin/Lễ tân thao tác hủy";
    const cancelReasonText = reason || defaultReason;

    if (cancelReasonText.includes("[Khách vắng mặt]")) {
      const noShowValidation = validateNoShow(booking);
      if (!noShowValidation.isValid) {
        await transaction.rollback();
        return res.status(400).json({ success: false, message: noShowValidation.message });
      }
    }

    const refundData = calculateCancellationRefund(booking, payment, cancelReasonText, user);

    // Gọi Repository để thực thi Query
    const resultBooking = await cancelBookingTransaction(
      id, 
      cancelReasonText, 
      user.id, 
      refundData, 
      transaction
    );

    await transaction.commit();

    try {
      // Lấy danh sách ID tài khoản (userId) của Admin, Lễ tân và Thợ được phân công từ CSDL (động 100%)
      const staffIds = await getStaffRecipientIds(booking.barberId);

      // Tạo Notification In-app động cho khách hàng và nhân sự
      const startTimeStr = String(booking.startTime || "00:00:00").slice(0, 5);
      const notificationsToCreate = [
        {
          userId: booking.customerId,
          title: "Hủy lịch hẹn thành công",
          content: `Đơn đặt lịch #${booking.bookingCode} vào lúc ${startTimeStr} ngày ${booking.bookingDate} đã bị hủy. ${refundData.shouldRefund ? 'Tiền cọc đang được xử lý hoàn lại.' : ''}`,
          notificationType: "BOOKING",
          referenceId: booking.id,
        }
      ];

      if (Array.isArray(staffIds)) {
        staffIds.forEach(id => {
          if (id) {
            notificationsToCreate.push({
              userId: id,
              title: "Lịch hẹn đã bị hủy",
              content: `Đơn đặt lịch #${booking.bookingCode} lúc ${startTimeStr} ngày ${booking.bookingDate} đã bị hủy. Lý do: ${cancelReasonText}`,
              notificationType: "BOOKING",
              referenceId: booking.id,
            });
          }
        });
      }

      await Notification.bulkCreate(notificationsToCreate);

      // Gửi Email thông báo
      findBookingDetailById(id).then(detail => {
        if (detail && detail.customer && detail.customer.email) {
          const cancelMessage = user.role === "CUSTOMER" 
              ? "Lịch hẹn của bạn đã được hủy thành công theo yêu cầu."
              : `Chúng tôi vô cùng xin lỗi vì phải hủy lịch hẹn của bạn. Lý do: ${cancelReasonText}. Mong bạn thông cảm và đặt lại lịch mới!`;

          const barberName = detail.barber?.employee?.user?.fullName || "Thợ cắt tóc";
          const servicesStr = detail.bookingServices ? detail.bookingServices.map(s => s.service?.name).join(', ') : "";

          sendCancellationEmail(detail.customer.email, {
            bookingId: detail.id,
            booking_code: detail.bookingCode,
            customerName: detail.customerName || detail.customer.fullName,
            time: detail.startTime.slice(0, 5),
            date: detail.bookingDate,
            barberName: barberName,
            services: servicesStr,
            totalAmount: detail.totalAmount,
            refundAmount: refundData.refundAmount || 0,
            message: cancelMessage
          }).catch(err => console.error("Error sending cancellation email:", err));
        }
      }).catch(err => console.error("Error fetching detail for cancellation email:", err));
    } catch (notifyError) {
      console.error("[Cancel Booking] Lỗi khi gửi Notification/Email:", notifyError);
    }

    return res.status(200).json({
      success: true,
      message: refundData.shouldRefund ? "Hủy đơn thành công. Hệ thống đang tiến hành hoàn cọc." : "Hủy đơn thành công.",
      data: resultBooking
    });
  } catch (error) {
    await transaction.rollback();
    return res.status(400).json({
      success: false,
      message: error.message
    });
  }
});

export const getMyJobs = asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const barberId = await getBarberIdByUserId(userId);

  if (!barberId) {
    return res.status(403).json({
      success: false,
      message: "Tài khoản của bạn không được liên kết với thợ cắt tóc nào.",
    });
  }

  const {
    page = 1,
    limit = 10,
    search,
    status,
    paymentStatus,
    paymentMethod,
    dateFrom,
    dateTo,
    createdFrom,
    createdTo,
    sortBy = "bookingDate",
    sortOrder = "DESC",
  } = req.query;

  const filters = { search, barberId, status, paymentStatus, paymentMethod, dateFrom, dateTo, createdFrom, createdTo };

  const pagination = {
    offset: (parseInt(page) - 1) * parseInt(limit),
    limit: parseInt(limit),
  };

  const sort = { sortBy, sortOrder };

  const result = await findAllBookings(filters, pagination, sort);

  return res.status(200).json({
    success: true,
    message: "Lấy danh sách công việc cá nhân thành công",
    data: {
      ...result,
      currentPage: parseInt(page),
      totalPages: Math.ceil(result.totalItems / parseInt(limit)),
    },
  });
});

// Check-in
export const checkInBooking = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const adminId = req.user.id;

  const transaction = await sequelize.transaction();
  try {
    const booking = await Booking.findByPk(id, { transaction });
    if (!booking) {
      await transaction.rollback();
      return res.status(404).json({ success: false, message: "Không tìm thấy đơn đặt lịch" });
    }

    const validation = validateCheckIn(booking);
    if (!validation.isValid) {
      await transaction.rollback();
      return res.status(400).json({ success: false, message: validation.message });
    }

    const resultBooking = await checkInBookingTransaction(id, adminId, validation.diffMinutes, validation.checkInStatus, transaction);

    try {
      const staffIds = await getStaffRecipientIds(booking.barberId, transaction);
      await Notification.bulkCreate([
        {
          userId: booking.customerId,
          title: "Check-in thành công",
          content: `Bạn đã Check-in thành công. Vui lòng ngồi chờ trong giây lát.`,
          notificationType: "BOOKING",
          referenceId: booking.id,
        },
        ...staffIds.map((staffId) => ({
          userId: staffId,
          title: "Khách hàng đã Check-in",
          content: `Khách hàng của đơn #${booking.bookingCode} đã có mặt tại cửa hàng.`,
          notificationType: "BOOKING",
          referenceId: booking.id,
        }))
      ], { transaction });
    } catch (notifyError) {
      console.error("[Check-In Booking] Lỗi khi gửi Notification:", notifyError.message);
    }

    await transaction.commit();
    return res.status(200).json({
      success: true,
      message: "Check-in thành công",
      data: resultBooking
    });
  } catch (error) {
    await transaction.rollback();
    return res.status(400).json({ success: false, message: error.message });
  }
});

// Bắt đầu dịch vụ
export const startServiceBooking = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const adminId = req.user.id;

  const transaction = await sequelize.transaction();
  try {
    const booking = await Booking.findByPk(id, { transaction });
    if (!booking) {
      await transaction.rollback();
      return res.status(404).json({ success: false, message: "Không tìm thấy đơn đặt lịch" });
    }

    if (!["CHECKED_IN", "CONFIRMED"].includes(booking.status)) {
      await transaction.rollback();
      return res.status(400).json({ success: false, message: `Không thể bắt đầu dịch vụ cho đơn đang ở trạng thái: ${formatStatusVN(booking.status)}` });
    }

    
      if (booking.paymentStatus === "WAITING_DEPOSIT") {
        await transaction.rollback();
        return res.status(400).json({ 
          success: false, 
          message: "Không thể bắt đầu làm dịch vụ do đơn đang chờ đặt cọc. Vui lòng thanh toán cọc trước." 
        });
      }

      const resultBooking = await startServiceBookingTransaction(id, adminId, transaction);

    try {
      await Notification.create({
        userId: booking.customerId,
        title: "Bắt đầu phục vụ",
        content: `Thợ cắt tóc đã bắt đầu phục vụ bạn cho đơn #${booking.bookingCode}.`,
        notificationType: "BOOKING",
        referenceId: booking.id,
      }, { transaction });
    } catch (notifyError) {}

    await transaction.commit();
    return res.status(200).json({
      success: true,
      message: "Đã bắt đầu phục vụ",
      data: resultBooking
    });
  } catch (error) {
    await transaction.rollback();
    return res.status(400).json({ success: false, message: error.message });
  }
});

// Đánh dấu No-Show
// Hoàn thành dịch vụ (Sinh Hóa Đơn)
export const completeServiceBooking = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const adminId = req.user.id;

  const transaction = await sequelize.transaction();
  try {
    const booking = await Booking.findByPk(id, { 
      include: [{ model: BookingService, as: "bookingServices" }],
      transaction 
    });
    if (!booking) {
      await transaction.rollback();
      return res.status(404).json({ success: false, message: "Không tìm thấy đơn đặt lịch" });
    }

    if (booking.status !== "IN_PROGRESS") {
      await transaction.rollback();
      return res.status(400).json({ success: false, message: `Không thể hoàn thành dịch vụ cho đơn đang ở trạng thái: ${formatStatusVN(booking.status)}` });
    }

    // Logic tính tổng tiền
    let totalServiceAmount = 0;
    if (booking.bookingServices && booking.bookingServices.length > 0) {
      for (const svc of booking.bookingServices) {
        if (svc.status !== "CANCELLED") {
          totalServiceAmount += parseFloat(svc.servicePrice);
        }
      }
    } else {
      totalServiceAmount = parseFloat(booking.totalAmount);
    }

    let discountAmount = 0;
    if (booking.voucherId) {
      const voucherData = await calculateVoucherDiscount(booking.voucherId, totalServiceAmount);
      if (voucherData.isValid) {
        discountAmount = voucherData.discountAmount;
      }
    }

    let finalAmount = Math.max(totalServiceAmount - discountAmount, 0);

    const resultBooking = await completeServiceBookingTransaction(id, adminId, {
      finalAmount,
      subtotal: totalServiceAmount,
      discountAmount
    }, transaction);

    try {
      await Notification.create({
        userId: booking.customerId,
        title: "Hoàn thành dịch vụ",
        content: `Dịch vụ cho lịch hẹn #${booking.bookingCode} đã hoàn thành. Vui lòng tiến hành thanh toán tại quầy.`,
        notificationType: "BOOKING",
        referenceId: booking.id,
      }, { transaction });
    } catch (notifyError) {}

    await transaction.commit();
    return res.status(200).json({
      success: true,
      message: "Đã hoàn thành dịch vụ và sinh Hóa đơn",
      data: resultBooking
    });
  } catch (error) {
    console.error("[completeServiceBooking] Error:", error.name, error.message);
    if (error.errors) console.error("[completeServiceBooking] Validation errors:", JSON.stringify(error.errors, null, 2));
    console.error("[completeServiceBooking] Stack:", error.stack);
    await transaction.rollback();
    return res.status(400).json({ success: false, message: error.message });
  }
});

export const markNoShow = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const adminId = req.user.id;

  const transaction = await sequelize.transaction();
  try {
    const booking = await Booking.findByPk(id, { transaction });
    if (!booking) {
      await transaction.rollback();
      return res.status(404).json({ success: false, message: "Không tìm thấy đơn đặt lịch" });
    }

    const validation = validateNoShow(booking);
    if (!validation.isValid) {
      await transaction.rollback();
      return res.status(400).json({ success: false, message: validation.message });
    }

    const resultBooking = await markNoShowTransaction(id, adminId, transaction);

    try {
      await Notification.create({
        userId: booking.customerId,
        title: "Bạn đã vắng mặt",
        content: `Rất tiếc, bạn đã không đến tiệm cho lịch hẹn #${booking.bookingCode}. Đơn này đã bị hủy.`,
        notificationType: "BOOKING",
        referenceId: booking.id,
      }, { transaction });
    } catch (notifyError) {}

    await transaction.commit();
    return res.status(200).json({
      success: true,
      message: "Đã đánh dấu khách hàng không đến (No-show)",
      data: resultBooking
    });
  } catch (error) {
    await transaction.rollback();
    return res.status(400).json({ success: false, message: error.message });
  }
});

// Hoàn thành đơn & Checkout
export const checkoutBooking = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { paymentMethod, voucherId, note, paymentStatusAction, payments, walletOtp } = req.body;
  const adminId = req.user.id;

  const transaction = await sequelize.transaction();
  try {
    const booking = await Booking.findByPk(id, { 
      include: [{ model: BookingService, as: "bookingServices" }],
      transaction 
    });
    if (!booking) {
      await transaction.rollback();
      return res.status(404).json({ success: false, message: "Không tìm thấy đơn đặt lịch" });
    }

    const hasWalletPayment = payments && payments.some(p => p.method === 'WALLET');
    if (hasWalletPayment) {
      if (!walletOtp) {
        await transaction.rollback();
        return res.status(400).json({ success: false, message: "Vui lòng nhập mã OTP để thanh toán bằng Ví" });
      }
      const otpKey = String(booking.customerId);
      const storedOtp = otpStore.get(otpKey);
      if (!storedOtp) {
        await transaction.rollback();
        return res.status(400).json({ success: false, message: "Mã OTP chưa được gửi hoặc đã hết hạn" });
      }
      if (storedOtp.code !== String(walletOtp)) {
        await transaction.rollback();
        return res.status(400).json({ success: false, message: "Mã OTP không chính xác" });
      }
      if (Date.now() > storedOtp.expiresAt) {
        otpStore.delete(otpKey);
        await transaction.rollback();
        return res.status(400).json({ success: false, message: "Mã OTP đã hết hạn" });
      }
      otpStore.delete(otpKey);
    }

    const validation = validateCheckout(booking);
    if (!validation.isValid) {
      await transaction.rollback();
      return res.status(400).json({ success: false, message: validation.message });
    }

          const oldVoucherId = booking.voucherId;
      const parsedNewVoucherId = voucherId === undefined ? oldVoucherId : (voucherId === null ? null : parseInt(voucherId));

      if (parsedNewVoucherId !== undefined && parsedNewVoucherId !== oldVoucherId) {
        if (oldVoucherId) {
          await import('../voucher/voucher.repository.js').then(m => m.default || m);
          const { default: Voucher } = await import('../../../models/voucher.model.js');
          await Voucher.decrement('usedCount', { by: 1, where: { id: oldVoucherId }, transaction });
        }
        if (parsedNewVoucherId) {
          const { default: Voucher } = await import('../../../models/voucher.model.js');
          await Voucher.increment('usedCount', { by: 1, where: { id: parsedNewVoucherId }, transaction });
        }
        booking.voucherId = parsedNewVoucherId;
        await booking.save({ transaction });
      }

      let totalServiceAmount = 0;
      if (booking.bookingServices && booking.bookingServices.length > 0) {
        for (const svc of booking.bookingServices) {
          if (svc.status !== 'CANCELLED') {
            totalServiceAmount += parseFloat(svc.servicePrice);
          }
        }
      } else {
        totalServiceAmount = parseFloat(booking.totalAmount);
      }

      let discountAmount = 0;
      if (booking.voucherId) {
        const voucherData = await calculateVoucherDiscount(booking.voucherId, totalServiceAmount);
        if (!voucherData.isValid) {
          await transaction.rollback();
          return res.status(400).json({ success: false, message: `Voucher không hợp lệ: ${voucherData.message}` });
        }
        discountAmount = voucherData.discountAmount;
      }

      let finalAmount = Math.max(totalServiceAmount - discountAmount, 0);

    const result = await checkoutBookingTransaction(id, adminId, {
      finalAmount,
      subtotal: totalServiceAmount,
      discountAmount,
      paymentMethod,
      note,
      paymentStatusAction,
      payments
    }, transaction);

    try {
      await Notification.create({
        userId: result.booking.customerId,
        title: "Thanh toán thành công",
        content: `Cảm ơn bạn đã sử dụng dịch vụ. Hóa đơn của đơn #${result.booking.bookingCode} đã được thanh toán.`,
        notificationType: "BOOKING",
        referenceId: result.booking.id,
      }, { transaction });
    } catch (notifyError) {}

    await transaction.commit();

    // Bắn ngầm email hóa đơn
    try {
      const customer = await User.findByPk(result.booking.customerId);
      if (customer && (customer.email || process.env.TEST_EMAIL_ONLY)) {
        const adminUser = await User.findByPk(adminId);
        const receptionistName = adminUser?.fullName || "System Admin";

        const fullBooking = await Booking.findByPk(result.booking.id, {
          include: [
            { model: Barber, as: "barber", include: [{ model: Employee, as: 'employee', include: [{ model: User, as: 'user' }] }] },
            { model: BookingService, as: "bookingServices", where: { status: { [Op.ne]: "CANCELLED" } }, required: false, include: [{ model: Service, as: "service" }] }
          ]
        });

        const barberName = fullBooking?.barber?.employee?.user?.fullName || "Thợ cắt tóc";

        const servicesList = (fullBooking?.bookingServices || []).filter(bs => bs.status !== 'CANCELLED').map(bs => ({
          name: bs.service?.name || "Dịch vụ",
          qty: 1,
          price: bs.servicePrice
        }));

        const summaryRows = [
          { label: 'Tổng tiền dịch vụ', value: totalServiceAmount }
        ];
        if (discountAmount > 0) {
          summaryRows.push({ label: 'Giảm giá Voucher', value: discountAmount, isNegative: true });
        }
        const depositAmount = Number(fullBooking?.depositAmount) || 0;
        if (depositAmount > 0) {
          summaryRows.push({ label: 'Tiền cọc', value: depositAmount, isNegative: true });
        }
        
        let pmText = paymentMethod;
        if (pmText === 'CASH') pmText = 'Tiền mặt';
        else if (pmText === 'VNPAY' || pmText === 'BANK_TRANSFER' || pmText === 'TRANSFER') pmText = 'VNPAY';
        else if (pmText === 'ZALOPAY') pmText = 'ZaloPay';

        const finalAmountToPay = Math.max(result.finalAmount - depositAmount, 0);

        await sendServiceCompletedEmailWithPDF(customer.email, {
          invoiceCode: result.invoice ? result.invoice.invoiceCode : `#${result.booking.id}`,
          bookingCode: result.booking.bookingCode,
          bookingId: result.booking.id,
          customerName: customer.fullName,
          customerPhone: customer.phone || '',
          paymentMethod: pmText,
          receptionistName,
          barberName,
          servicesList,
          summaryRows,
          totalAmount: finalAmountToPay
        });
      }
    } catch (mailErr) {
      console.error("Error dispatching invoice email:", mailErr);
    }
    
    return res.status(200).json({
      success: true,
      message: "Checkout thành công",
      data: {
        finalAmount: result.finalAmount,
        booking: result.booking,
        invoice: result.invoice,
      }
    });
  } catch (error) {
    await transaction.rollback();
    return res.status(400).json({ success: false, message: error.message });
  }
});

// Thêm dịch vụ lúc đang cắt
export const addServiceToBooking = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { serviceIds } = req.body;
  const adminId = req.user.id;

  if (!Array.isArray(serviceIds) || serviceIds.length === 0) {
    return res.status(400).json({ success: false, message: "Danh sách dịch vụ không hợp lệ" });
  }

  const transaction = await sequelize.transaction();
  try {
    const booking = await Booking.findByPk(id, { transaction });
    if (!booking) {
      await transaction.rollback();
      return res.status(404).json({ success: false, message: "Không tìm thấy đơn đặt lịch" });
    }

    const validation = validateAddService(booking);
    if (!validation.isValid) {
      await transaction.rollback();
      return res.status(400).json({ success: false, message: validation.message });
    }

    const updatedBooking = await addServiceToBookingTransaction(id, serviceIds, adminId, transaction);

    await transaction.commit();
    return res.status(200).json({
      success: true,
      message: "Thêm dịch vụ thành công",
      data: updatedBooking
    });
  } catch (error) {
    await transaction.rollback();
    return res.status(400).json({ success: false, message: error.message });
  }
});

// Cập nhật đồng bộ danh sách dịch vụ của lịch hẹn (thêm/xóa theo danh sách được chọn)
export const updateBookingServices = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { serviceIds } = req.body;
  const adminId = req.user.id;

  if (!Array.isArray(serviceIds) || serviceIds.length === 0) {
    return res.status(400).json({ success: false, message: "Danh sách dịch vụ không hợp lệ" });
  }

  const transaction = await sequelize.transaction();
  try {
    const booking = await Booking.findByPk(id, { transaction });
    if (!booking) {
      await transaction.rollback();
      return res.status(404).json({ success: false, message: "Không tìm thấy đơn đặt lịch" });
    }

    const validation = validateAddService(booking);
    if (!validation.isValid) {
      await transaction.rollback();
      return res.status(400).json({ success: false, message: validation.message });
    }

    const updatedBooking = await updateBookingServicesTransaction(id, serviceIds, adminId, transaction);

    await transaction.commit();
    return res.status(200).json({
      success: true,
      message: "Cập nhật danh sách dịch vụ thành công",
      data: updatedBooking
    });
  } catch (error) {
    await transaction.rollback();
    return res.status(400).json({ success: false, message: error.message });
  }
});

// Xóa dịch vụ lúc đang cắt
export const removeServiceFromBooking = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { serviceId } = req.body;
  const adminId = req.user.id;

  if (!serviceId) {
    return res.status(400).json({ success: false, message: "Vui lòng chọn dịch vụ cần xóa" });
  }

  const transaction = await sequelize.transaction();
  try {
    const booking = await Booking.findByPk(id, { transaction });
    if (!booking) {
      await transaction.rollback();
      return res.status(404).json({ success: false, message: "Không tìm thấy đơn đặt lịch" });
    }

    const bookingServices = await BookingService.findAll({
      where: { bookingId: id },
      transaction
    });

    const validation = validateRemoveService(booking, bookingServices, serviceId);
    if (!validation.isValid) {
      await transaction.rollback();
      return res.status(400).json({ success: false, message: validation.message });
    }

    const updatedBooking = await removeServiceFromBookingTransaction(id, validation.serviceToRemove, adminId, transaction);

    await transaction.commit();
    return res.status(200).json({
      success: true,
      message: "Xóa dịch vụ thành công",
      data: updatedBooking
    });
  } catch (error) {
    await transaction.rollback();
    return res.status(400).json({ success: false, message: error.message });
  }
});

// Cập nhật thông tin Booking
export const updateBookingInfo = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { customerName, customerPhone, note, voucherId } = req.body;
  const adminId = req.user.id;

  const transaction = await sequelize.transaction();
  try {
    const booking = await Booking.findByPk(id, { transaction });
    if (!booking) {
      await transaction.rollback();
      return res.status(404).json({ success: false, message: "Không tìm thấy đơn đặt lịch" });
    }

    const validation = validateUpdateBookingInfo(booking);
    if (!validation.isValid) {
      await transaction.rollback();
      return res.status(400).json({ success: false, message: validation.message });
    }

    const updateData = { customerName, customerPhone, note };
    if (voucherId !== undefined) updateData.voucherId = voucherId;
    const updatedBooking = await updateBookingInfoTransaction(id, updateData, adminId, transaction);

    await transaction.commit();
    return res.status(200).json({
      success: true,
      message: "Cập nhật thông tin thành công",
      data: updatedBooking
    });
  } catch (error) {
    await transaction.rollback();
    return res.status(400).json({ success: false, message: error.message });
  }
});

// Kiểm tra tính khả dụng của các thợ khi đổi Barber (REASSIGN)
export const checkBarberAvailabilityForReassign = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { barberId } = req.query;

  const booking = await Booking.findByPk(id);
  if (!booking) {
    return res.status(404).json({ success: false, message: "Không tìm thấy đơn đặt lịch" });
  }

  const duration = booking.totalDuration || 30;
  const startMins = timeToMinutes(booking.startTime);
  const endMins = startMins + duration;

  const allBarbers = await findAllActiveBarbers();
  const barbersAvailability = [];
  let availableOtherBarbersCount = 0;

  for (const b of allBarbers) {
    const isCurrent = b.id === Number(booking.barberId);
    if (isCurrent) {
      barbersAvailability.push({
        barberId: b.id,
        isCurrent: true,
        isAvailable: false,
        status: "CURRENT_BARBER",
        message: "Thợ phụ trách hiện tại",
      });
      continue;
    }

    // Tra cứu ca làm việc
    const schedule = await findBarberScheduleByDate(b.id, booking.bookingDate);
    const endTimeStr = minutesToTime(endMins).slice(0, 5);
    const startTimeStr = booking.startTime.slice(0, 5);

    if (!schedule || schedule.status !== 'WORKING') {
      barbersAvailability.push({
        barberId: b.id,
        isCurrent: false,
        isAvailable: false,
        status: "UNAVAILABLE_SCHEDULE",
        message: "Thợ cắt tóc không có lịch làm việc vào khung giờ này",
      });
      continue;
    }

    // Tra cứu các đơn trùng lịch
    const existingBookings = await findExistingBookingsByDate(b.id, booking.bookingDate);
    let isBusy = false;
    for (const ex of existingBookings) {
      if (Number(ex.id) === Number(booking.id)) continue;
      const exStartMins = timeToMinutes(ex.startTime);
      const exEndMins = timeToMinutes(ex.endTime);
      if (startMins < exEndMins && endMins > exStartMins) {
        isBusy = true;
        break;
      }
    }

    if (isBusy) {
      barbersAvailability.push({
        barberId: b.id,
        isCurrent: false,
        isAvailable: false,
        status: "UNAVAILABLE_BUSY",
        message: "Thợ cắt tóc đang có lịch với khách hàng khác",
      });
    } else {
      barbersAvailability.push({
        barberId: b.id,
        isCurrent: false,
        isAvailable: true,
        status: "AVAILABLE",
        message: "Thợ có thể tiếp nhận lịch hẹn vào khung giờ này",
      });
      availableOtherBarbersCount++;
    }
  }

  let selectedResult = null;
  if (barberId) {
    selectedResult = barbersAvailability.find((item) => item.barberId === Number(barberId)) || {
      barberId: Number(barberId),
      isAvailable: false,
      status: "UNAVAILABLE_SCHEDULE",
      message: "Thợ cắt tóc không có lịch làm việc vào khung giờ này",
    };
  }

  const allBarbersBusy = availableOtherBarbersCount === 0;

  return res.status(200).json({
    success: true,
    data: {
      barberId: barberId ? Number(barberId) : null,
      isAvailable: selectedResult ? selectedResult.isAvailable : false,
      status: selectedResult ? selectedResult.status : null,
      message: selectedResult ? selectedResult.message : null,
      allBarbersBusy,
      allBarbersBusyMessage: allBarbersBusy
        ? "Tất cả thợ đều đang bận, đề xuất dời giờ khác nếu muốn đổi barber"
        : null,
      barbersAvailability,
    },
  });
});

// Đổi Barber (tạo đề xuất)
export const reassignBarber = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { barberId, reason } = req.body;
  const adminId = req.user.id;

  if (!barberId) {
    return res.status(400).json({ success: false, message: "Vui lòng chọn thợ mới" });
  }

  const transaction = await sequelize.transaction();
  try {
    const booking = await Booking.findByPk(id, { transaction });
    if (!booking) {
      await transaction.rollback();
      return res.status(404).json({ success: false, message: "Không tìm thấy đơn đặt lịch" });
    }

    const validation = await validateReassignBarber(booking, Number(barberId));
    if (!validation.isValid) {
      await transaction.rollback();
      return res.status(400).json({ success: false, message: validation.message });
    }

    const startMins = timeToMinutes(booking.startTime);
    const endMins = startMins + (booking.totalDuration || 30);
    const startTimeStr = booking.startTime.slice(0, 5);
    const endTimeStr = minutesToTime(endMins).slice(0, 5);

    const schedule = await findBarberScheduleByDate(Number(barberId), booking.bookingDate);
    if (!schedule || schedule.status !== 'WORKING') {
      await transaction.rollback();
      return res.status(400).json({ success: false, message: "Thợ cắt tóc không có lịch làm việc vào khung giờ này" });
    }

    const existingBookings = await findExistingBookingsByDate(Number(barberId), booking.bookingDate);
    for (const ex of existingBookings) {
      if (Number(ex.id) === Number(booking.id)) continue;
      const exStartMins = timeToMinutes(ex.startTime);
      const exEndMins = timeToMinutes(ex.endTime);
      if (startMins < exEndMins && endMins > exStartMins) {
        await transaction.rollback();
        return res.status(400).json({ success: false, message: "Thợ cắt tóc đang có lịch với khách hàng khác" });
      }
    }

    const newBarber = await Barber.findByPk(Number(barberId), {
      include: [{ model: Employee, as: "employee", include: [{ model: User, as: "user" }] }],
      transaction
    });
    const barberName = newBarber?.employee?.user?.fullName || newBarber?.employee?.fullName || `Thợ ID ${barberId}`;

    await booking.update({
      proposalStatus: "PENDING_CONFIRMATION",
      proposalType: "BARBER",
      proposalData: {
        pending_barber_id: Number(barberId),
        pending_barber_name: barberName,
        reason: reason || "Salon đề xuất đổi thợ cắt tóc"
      }
    }, { transaction });

    // Gửi thông báo
    try {
      await Notification.create({
        userId: booking.customerId,
        title: "Yêu cầu xác nhận đổi thợ cắt tóc",
        content: `Salon đề xuất đổi thợ phụ trách lịch hẹn #${booking.bookingCode} sang ${barberName}. Vui lòng xác nhận đồng ý hoặc từ chối.`,
        notificationType: "BOOKING",
        referenceId: booking.id,
      }, { transaction });
    } catch (notifyError) {
      console.error("[Reassign Barber] Lỗi khi gửi Notification:", notifyError.message);
    }

    try {
      await BookingStatusLog.create({
        bookingId: booking.id,
        changedBy: adminId,
        oldStatus: booking.status,
        newStatus: booking.status,
        changeReason: `Đề xuất đổi thợ cắt tóc sang: "${barberName}" (Chờ xác nhận)`
      }, { transaction });
    } catch (err) {}

    await transaction.commit();
    const detail = await findBookingDetailById(id, null);
    
    // Gửi email đổi thợ
    if (detail && detail.customer && detail.customer.email) {
      const servicesStr = detail.bookingServices ? detail.bookingServices.map(s => s.service?.name).join(', ') : "";
      sendReassignBarberEmail(detail.customer.email, {
        bookingId: detail.id,
        booking_code: detail.bookingCode,
        customerName: detail.customerName || detail.customer.fullName,
        time: detail.startTime.slice(0, 5),
        date: detail.bookingDate,
        barberName: barberName,
        services: servicesStr,
        totalAmount: detail.totalAmount,
        totalDuration: detail.totalDuration
      }).catch(err => console.error("Error sending reassign email:", err));
    }

    return res.status(200).json({
      success: true,
      message: "Đã tạo đề xuất đổi Barber (Đang chờ khách hàng xác nhận hoặc xác nhận tại quầy)!",
      data: detail
    });
  } catch (error) {
    await transaction.rollback();
    return res.status(400).json({ success: false, message: error.message });
  }
});

// Đổi lịch (tạo đề xuất)
export const rescheduleBooking = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { newDate, newStartTime, barberId } = req.body;
  const adminId = req.user.id;

  const transaction = await sequelize.transaction();
  try {
    const booking = await Booking.findByPk(id, { transaction });
    if (!booking) {
      await transaction.rollback();
      return res.status(404).json({ success: false, message: "Không tìm thấy đơn đặt lịch" });
    }

    const validation = await validateReschedule(booking, newDate, newStartTime, booking.totalDuration, barberId);
    if (!validation.isValid) {
      await transaction.rollback();
      return res.status(400).json({ success: false, message: validation.message });
    }

    let pendingBarberName = null;
    const targetBarberId = barberId ? Number(barberId) : booking.barberId;
    const newBarber = await Barber.findByPk(targetBarberId, {
      include: [{ model: Employee, as: "employee", include: [{ model: User, as: "user" }] }],
      transaction
    });
    pendingBarberName = newBarber?.employee?.user?.fullName || newBarber?.employee?.fullName || null;

    await booking.update({
      proposalStatus: "PENDING_CONFIRMATION",
      proposalType: "RESCHEDULE",
      proposalData: {
        pending_date: newDate,
        pending_start_time: newStartTime,
        pending_barber_id: targetBarberId,
        pending_barber_name: pendingBarberName,
        reason: "Salon đề xuất dời lịch hẹn"
      }
    }, { transaction });

    // Gửi thông báo
    try {
      await Notification.create({
        userId: booking.customerId,
        title: "Yêu cầu xác nhận dời lịch hẹn",
        content: `Salon đề xuất dời lịch hẹn #${booking.bookingCode} sang ${newStartTime.slice(0, 5)} ngày ${newDate}. Vui lòng xác nhận đồng ý hoặc từ chối.`,
        notificationType: "BOOKING",
        referenceId: booking.id,
      }, { transaction });
    } catch (notifyError) {
      console.error("[Reschedule Booking] Lỗi khi gửi Notification:", notifyError.message);
    }

    try {
      await BookingStatusLog.create({
        bookingId: booking.id,
        changedBy: adminId,
        oldStatus: booking.status,
        newStatus: booking.status,
        changeReason: `Đề xuất dời lịch sang: ${newStartTime.slice(0, 5)} ngày ${newDate} (Chờ xác nhận)`
      }, { transaction });
    } catch (err) {}

    await transaction.commit();
    const detail = await findBookingDetailById(id, null);

    // Gửi email dời lịch
    if (detail && detail.customer && detail.customer.email) {
      const barberNameObj = detail.barber?.employee?.user?.fullName || "Thợ cắt tóc";
      const servicesStr = detail.bookingServices ? detail.bookingServices.map(s => s.service?.name).join(', ') : "";
      sendRescheduleEmail(detail.customer.email, {
        bookingId: detail.id,
        booking_code: detail.bookingCode,
        customerName: detail.customerName || detail.customer.fullName,
        time: newStartTime.slice(0, 5),
        date: newDate,
        barberName: barberNameObj,
        services: servicesStr,
        totalAmount: detail.totalAmount,
        depositAmount: detail.depositAmount || 0,
        totalDuration: detail.totalDuration
      }).catch(err => console.error("Error sending reschedule email:", err));
    }

    return res.status(200).json({
      success: true,
      message: "Đã tạo đề xuất dời lịch hẹn (Đang chờ khách hàng xác nhận hoặc xác nhận tại quầy)!",
      data: detail
    });
  } catch (error) {
    await transaction.rollback();
    return res.status(400).json({ success: false, message: error.message });
  }
});

// Xác nhận đề xuất thay đổi
export const confirmProposal = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const userId = req.user.id;

  const transaction = await sequelize.transaction();
  try {
    const booking = await Booking.findByPk(id, { transaction });
    if (!booking) {
      await transaction.rollback();
      return res.status(404).json({ success: false, message: "Không tìm thấy đơn đặt lịch" });
    }

    if (!booking.proposalStatus || booking.proposalStatus !== "PENDING_CONFIRMATION") {
      await transaction.rollback();
      return res.status(400).json({ success: false, message: "Không có đề xuất nào đang chờ xác nhận" });
    }

    const pType = booking.proposalType;
    const pData = booking.proposalData || {};

    if (pType === "BARBER") {
      const newBarberId = pData.pending_barber_id;
      if (!newBarberId) {
        await transaction.rollback();
        return res.status(400).json({ success: false, message: "Dữ liệu đề xuất thợ không hợp lệ" });
      }
      const customLogReason = "Đã xác nhận thay đổi theo đề xuất (Đổi thợ cắt tóc)";
      await reassignBarberTransaction(id, newBarberId, pData.reason, userId, transaction, customLogReason);
      await booking.update({ proposalStatus: "CONFIRMED", proposalType: null, proposalData: null }, { transaction });
    } else if (pType === "RESCHEDULE") {
      const { pending_date, pending_start_time, pending_barber_id } = pData;
      if (!pending_date || !pending_start_time) {
        await transaction.rollback();
        return res.status(400).json({ success: false, message: "Dữ liệu đề xuất dời lịch không hợp lệ" });
      }
      const parts = pending_date ? String(pending_date).split("-") : [];
      const formattedDate = parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0]}` : pending_date;
      const customLogReason = `Đã xác nhận thay đổi theo đề xuất (Dời lịch sang ${pending_start_time} ngày ${formattedDate})`;
      await rescheduleBookingTransaction(id, pending_date, pending_start_time, userId, transaction, pending_barber_id || null, customLogReason);
      await booking.update({ proposalStatus: "CONFIRMED", proposalType: null, proposalData: null }, { transaction });
    } else {
      await booking.update({ proposalStatus: "CONFIRMED", proposalType: null, proposalData: null }, { transaction });
      try {
        await BookingStatusLog.create({
          bookingId: booking.id,
          changedBy: userId,
          oldStatus: booking.status,
          newStatus: booking.status,
          changeReason: "Đã xác nhận thay đổi theo đề xuất"
        }, { transaction });
      } catch (err) {}
    }

    // Gửi thông báo cho khách và thợ
    try {
      const staffIds = await getStaffRecipientIds(booking.barberId, transaction);
      await Notification.bulkCreate([
        {
          userId: booking.customerId,
          title: "Thay đổi lịch hẹn thành công",
          content: `Lịch hẹn #${booking.bookingCode} đã được cập nhật thành công.`,
          notificationType: "BOOKING",
          referenceId: booking.id,
        },
        ...staffIds.map((staffId) => ({
          userId: staffId,
          title: "Khách hàng xác nhận đổi lịch",
          content: `Khách hàng đã đồng ý với đề xuất thay đổi lịch hẹn #${booking.bookingCode}.`,
          notificationType: "BOOKING",
          referenceId: booking.id,
        }))
      ], { transaction });
    } catch (notifyError) {
      console.error("[Confirm Proposal] Lỗi khi gửi Notification:", notifyError.message);
    }

    await transaction.commit();
    const detail = await findBookingDetailById(id, null);
    return res.status(200).json({
      success: true,
      message: "Xác nhận thay đổi thành công",
      data: detail
    });
  } catch (error) {
    await transaction.rollback();
    return res.status(400).json({ success: false, message: error.message });
  }
});

// Từ chối / Hủy đề xuất thay đổi
export const rejectProposal = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { reason } = req.body;
  const userId = req.user.id;

  const transaction = await sequelize.transaction();
  try {
    const booking = await Booking.findByPk(id, { transaction });
    if (!booking) {
      await transaction.rollback();
      return res.status(404).json({ success: false, message: "Không tìm thấy đơn đặt lịch" });
    }

    if (!booking.proposalStatus || booking.proposalStatus !== "PENDING_CONFIRMATION") {
      await transaction.rollback();
      return res.status(400).json({ success: false, message: "Không có đề xuất nào đang chờ xử lý" });
    }

    const proposalType = booking.proposalType;
    await booking.update({ proposalStatus: "REJECTED", proposalType: null, proposalData: null }, { transaction });

    let reasonText = `Đề xuất thay đổi đã bị từ chối / hủy (${reason || "Không đồng ý"})`;
    if (proposalType === "BARBER") {
      reasonText = "Đề xuất thay đổi thợ cắt tóc đã bị khách hàng từ chối";
    } else if (proposalType === "RESCHEDULE") {
      reasonText = "Đề xuất dời giờ đã bị khách hàng từ chối";
    } else if (proposalType === "CANCEL") {
      reasonText = "Đề xuất hủy lịch đã bị khách hàng từ chối";
    }

    try {
      await BookingStatusLog.create({
        bookingId: booking.id,
        changedBy: userId,
        oldStatus: booking.status,
        newStatus: booking.status,
        changeReason: reasonText
      }, { transaction });

      // Lấy danh sách ID tài khoản (userId) của Admin, Lễ tân và Thợ được phân công từ CSDL
      const staffIds = await getStaffRecipientIds(booking.barberId);
      if (staffIds && staffIds.length > 0) {
        await Notification.bulkCreate(
          staffIds.map((id) => ({
            userId: id,
            title: "Khách hàng từ chối đề xuất",
            content: `Khách hàng đã từ chối đề xuất đối với lịch hẹn #${booking.bookingCode}. Lý do: ${reasonText}`,
            notificationType: "BOOKING",
            referenceId: booking.id,
          })),
          { transaction }
        );
      }
    } catch (err) {
      console.error("[rejectProposal] Lỗi khi tạo log/thông báo:", err);
    }

    await transaction.commit();
    const detail = await findBookingDetailById(id, null);
    return res.status(200).json({
      success: true,
      message: "Đã từ chối đề xuất thay đổi",
      data: detail
    });
  } catch (error) {
    await transaction.rollback();
    return res.status(400).json({ success: false, message: error.message });
  }
});

//Lấy danh sách Booking cho customer
export const getMyBookings = asyncHandler(async (req, res) => {
  const {
    page = 1,
    limit = 10,
    status,
    paymentStatus,
    dateFrom,
    dateTo,
    sortBy = "createdAt",
    sortOrder = "DESC"
  } = req.query;

  // Bắt buộc lấy ID của khách hàng đang đăng nhập
  const customerId = req.user.id;

  // Map status tabs to real DB statuses
  let mappedStatus;
  if (status === 'upcoming') {
    mappedStatus = ['PENDING', 'PENDING_CONFIRMATION', 'CONFIRMED', 'CHECKED_IN', 'IN_PROGRESS'];
  } else if (status === 'completed') {
    mappedStatus = 'COMPLETED';
  } else if (status === 'cancelled') {
    mappedStatus = 'CANCELLED';
  } else if (status === 'all') {
    mappedStatus = undefined;
  } else if (status) {
    mappedStatus = status;
  }

  const filters = { customerId, status: mappedStatus, paymentStatus, dateFrom, dateTo };
  const pagination = {
    offset: (parseInt(page) - 1) * parseInt(limit),
    limit: parseInt(limit)
  };
  const sort = { sortBy, sortOrder };

  const bookings = await findAllBookings(filters, pagination, sort);

  return res.status(200).json({
    success: true,
    data: bookings.rows,
    pagination: {
      total: bookings.count,
      page: parseInt(page),
      limit: parseInt(limit),
      totalPages: Math.ceil(bookings.count / limit)
    }
  });
});

// Lấy chi tiết Booking của KH
export const getMyBookingDetail = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const customerId = req.user.id;

  const booking = await findBookingDetailById(id, customerId);

  if (!booking) {
    return res.status(404).json({ success: false, message: "Không tìm thấy thông tin đơn đặt lịch" });
  }

  return res.status(200).json({
    success: true,
    data: booking
  });
});

export const getBookingMetrics = asyncHandler(async (req, res) => {
  const { date } = req.query; // Có thể null
  
  // Nếu không truyền date, tính toàn bộ các booking
  const targetDate = date || null;
  
  const rawMetrics = await getBookingMetricsByDate(targetDate);
  
  // Mẫu Response chuẩn cho Dashboard
  const metrics = {
    PENDING_CONFIRMATION: 0,
    CONFIRMED: 0,
    CHECKED_IN: 0,
    IN_PROGRESS: 0,
    COMPLETED: 0,
    CANCELLED: 0,
    NO_SHOW: 0
  };

  rawMetrics.forEach(item => {
    if (metrics.hasOwnProperty(item.status)) {
      metrics[item.status] = parseInt(item.count, 10);
    }
  });

  return res.status(200).json({
    success: true,
    message: "Lấy thống kê trạng thái lịch hẹn thành công",
    data: {
      date: targetDate,
      metrics
    }
  });
});

// Thanh toán cọc bằng Ví cho lịch hẹn đang chờ cọc
export const payBookingDepositWithWallet = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { otp } = req.body;
  const customerId = req.user.id;

  if (!otp) {
    return res.status(400).json({ success: false, message: "Vui lòng nhập mã OTP" });
  }

  const storedOtp = otpStore.get(customerId);
  if (!storedOtp) {
    return res.status(400).json({ success: false, message: "Mã OTP chưa được gửi hoặc đã hết hạn" });
  }

  if (storedOtp.code !== otp) {
    return res.status(400).json({ success: false, message: "Mã OTP không chính xác" });
  }

  if (Date.now() > storedOtp.expiresAt) {
    otpStore.delete(customerId);
    return res.status(400).json({ success: false, message: "Mã OTP đã hết hạn" });
  }

  const transaction = await sequelize.transaction();

  try {
    // OTP hợp lệ, tiến hành thanh toán
    otpStore.delete(customerId);

    const { Booking, Wallet, WalletTransaction, Payment } = await import('../../../models/index.js');
    
    const booking = await Booking.findOne({
      where: { id, customerId },
      transaction
    });

    if (!booking) {
      await transaction.rollback();
      return res.status(404).json({ success: false, message: "Không tìm thấy lịch hẹn" });
    }

    if (booking.paymentStatus !== "WAITING_DEPOSIT") {
      await transaction.rollback();
      return res.status(400).json({ success: false, message: "Lịch hẹn không ở trạng thái chờ thanh toán cọc" });
    }

    const paymentAmount = booking.depositAmount;
    if (!paymentAmount || paymentAmount <= 0) {
      await transaction.rollback();
      return res.status(400).json({ success: false, message: "Số tiền cọc không hợp lệ" });
    }

    const wallet = await Wallet.findOne({ where: { customerId }, transaction });
    
    if (!wallet || wallet.balance < paymentAmount) {
      await transaction.rollback();
      return res.status(400).json({ success: false, message: "Số dư Ví không đủ để thanh toán cọc" });
    }

    // Trừ tiền
    wallet.balance = Number(wallet.balance) - Number(paymentAmount);
    await wallet.save({ transaction });

    // Lưu giao dịch
    await WalletTransaction.create({
      walletId: wallet.id,
      amount: paymentAmount,
      type: "PAYMENT",
      status: "COMPLETED",
      description: `Thanh toán đặt cọc cho đơn đặt lịch #${booking.bookingCode}`
    }, { transaction });

    // Cập nhật booking
    booking.paymentStatus = "DEPOSITED";
    booking.status = "CONFIRMED";
    await booking.save({ transaction });

    // Lưu Payment
    await Payment.create({
      bookingId: booking.id,
      paymentMethod: "WALLET",
      amount: paymentAmount,
      paymentStatus: "SUCCESS",
    }, { transaction });

    await transaction.commit();

    try {
      const { findBookingDetailById } = await import('./booking.repository.js');
      const { sendDepositReceiptEmail } = await import('../mail/mail.service.js');
      const detail = await findBookingDetailById(booking.id, null);
      
      if (detail && detail.customer && detail.customer.email) {
          const servicesStr = detail.bookingServices ? detail.bookingServices.map(bs => bs.service?.name).join(", ") : "";
          sendDepositReceiptEmail(detail.customer.email, {
              bookingId: detail.id,
              booking_code: detail.bookingCode,
              customerName: detail.customerName || detail.customer.fullName,
              time: detail.startTime?.slice(0, 5),
              date: detail.bookingDate,
              barberName: detail.barber?.employee?.user?.fullName || detail.barberName,
              services: servicesStr,
              totalAmount: detail.totalAmount,
              depositAmount: detail.depositAmount
          });
      }
    } catch (mailErr) {
      console.error('Lỗi khi gửi email xác nhận thanh toán cọc bằng Ví:', mailErr);
    }

    return res.status(200).json({
      success: true,
      message: "Thanh toán cọc bằng Ví thành công",
      data: booking
    });
  } catch (error) {
    await transaction.rollback();
    throw error;
  }
});

// trigger nodemon
