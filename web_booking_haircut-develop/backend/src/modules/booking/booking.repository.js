import { Op } from "sequelize";
import { sequelize } from "../../config/database.js";
import { timeToMinutes, minutesToTime } from "../../lib/helper.js";
import {
  Barber,
  BarberSchedule,
  Booking,
  BookingService,
  BookingStatusLog,
  Employee,
  Payment,
  Service,
  User,
  Voucher,
  Invoice,
  InvoiceDetail,
  Notification,
  Wallet,
  WalletTransaction,
  Review,
  ServiceReview
} from "../../../models/index.js";

// Lấy Barber ID từ User ID (thông qua bảng Employee)
export const getBarberIdByUserId = async (userId) => {
  const employee = await Employee.findOne({ where: { userId } });
  if (!employee) return null;
  
  const barber = await Barber.findOne({ where: { employeeId: employee.id } });
  return barber ? barber.id : null;
};

// Lấy ID tài khoản hợp lệ trong DB (ưu tiên ADMIN) để ghi log hệ thống tự động (Cronjob)
export const getSystemUserId = async (transaction = null) => {
  const admin = await User.findOne({
    where: { role: "ADMIN" },
    attributes: ["id"],
    transaction
  });
  if (admin) return admin.id;
  const anyUser = await User.findOne({ attributes: ["id"], transaction });
  return anyUser ? anyUser.id : 29; // Fallback an toàn
};

// Tìm thông tin thợ cắt tóc theo ID và kiểm tra thợ có đang làm việc hay không
export const findActiveBarberById = async (barberId) => {
  return await Barber.findOne({
    where: { id: barberId },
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
            attributes: ["id", "fullName", "phone", "avatarUrl"],
          },
        ],
      },
    ],
  });
};

// Lấy danh sách toàn bộ thợ cắt tóc đang hoạt động
export const findAllActiveBarbers = async () => {
  return await Barber.findAll({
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
            attributes: ["id", "fullName", "phone", "avatarUrl"],
          },
        ],
      },
    ],
  });
};

// Tìm danh sách các dịch vụ đang hoạt động theo mảng ID
// Kèm theo ServiceCategory để phân biệt dịch vụ Spa vs Barber 
export const findActiveServicesByIds = async (serviceIds) => {
  return await Service.findAll({
    where: {
      id: { [Op.in]: serviceIds },
      status: "ACTIVE",
    },
    include: [
      {
        association: "category", 
        attributes: ["id", "name"],
        required: false,
      }
    ]
  });
};

export const calculateBookingDurations = (services) => {
  let totalDuration = 0;
  let barberDuration = 0;
  let totalAmount = 0;

  services.forEach((svc) => {
    totalDuration += svc.duration_minutes;
    totalAmount += parseFloat(svc.price);

    // Tính thời gian Barber bị chiếm (Bỏ qua các dịch vụ Spa/Gội đầu) bằng cờ is_spa
    // LƯU Ý: Một số Combo có thể vô tình bị set is_spa=true trong CSDL, nhưng bản chất Combo luôn có cắt tóc nên phải tính 50 phút.
    if (svc.category_id === 6 || (svc.name && svc.name.toLowerCase().includes("combo"))) {
      barberDuration += 50;
    } else if (!svc.is_spa) {
      barberDuration += svc.duration_minutes;
    }
  });

  return { totalDuration, barberDuration, totalAmount };
};

// Tìm kiểm tra mã giảm giá theo ID
export const findActiveVoucherById = async (voucherId) => {
  return await Voucher.findOne({
    where: {
      id: voucherId,
      status: "ACTIVE",
    },
  });
};

// Tìm ca làm việc của thợ cắt tóc trong một ngày cụ thể
export const findBarberScheduleByDate = async (barberId, workDate) => {
  return await BarberSchedule.findOne({
    where: {
      barberId: barberId,
      workDate: workDate,
    },
  });
};

export const getBarberRecentBookingCounts = async (barberIds, bookingDate) => {
  if (!barberIds || barberIds.length === 0) return {};
  
  const targetDate = new Date(bookingDate);
  const threeDaysAgo = new Date(targetDate);
  threeDaysAgo.setDate(threeDaysAgo.getDate() - 3);

  const recentBookings = await Booking.findAll({
    where: {
      barberId: { [Op.in]: barberIds },
      bookingDate: {
        [Op.gte]: threeDaysAgo.toISOString().split("T")[0],
        [Op.lte]: bookingDate
      },
      status: { [Op.notIn]: ["CANCELLED", "NO_SHOW"] }
    },
    attributes: ['barberId', [sequelize.fn('COUNT', sequelize.col('id')), 'bookingCount']],
    group: ['barberId']
  });

  const countMap = {};
  recentBookings.forEach(rb => {
    countMap[rb.barberId] = parseInt(rb.getDataValue('bookingCount'), 10);
  });
  return countMap;
};

// Lấy danh sách các đơn đặt lịch đã tồn tại của thợ trong 1 ngày
export const findExistingBookingsByDate = async (barberId, bookingDate) => {
  return await Booking.findAll({
    where: {
      barberId: barberId,
      bookingDate: bookingDate,
      status: { [Op.notIn]: ["CANCELLED", "NO_SHOW", "COMPLETED"] },
      paymentStatus: { [Op.ne]: "REFUNDED" },
    },
    attributes: ["id", "startTime", "endTime", "totalDuration", "status"],
    include: [{
      model: BookingService,
      as: "bookingServices",
      include: [{ model: Service, as: "service" }]
    }],
    order: [["startTime", "ASC"]],
  });
};

// Kiểm tra thời gian còn trống và ca làm việc 
export const isSlotAvailable = (schedule, existingBookings, newStartTime, newBarberEndTime, newTotalEndTime) => {
  if (!schedule || schedule.status !== 'WORKING') return false;

  // Kiểm tra lọt lòng ca làm việc - So sánh bằng chuỗi HH:mm hoặc Date
  // Đảm bảo format time so sánh khớp nhau
  if (newStartTime < schedule.startTime || newTotalEndTime > schedule.endTime) {
    return false;
  }

  // Kiểm tra Overlap với các đơn đã có - Chỉ tính thời gian Barber bị chiếm
  for (const booking of existingBookings) {
    if (newStartTime < booking.endTime && newBarberEndTime > booking.startTime) {
      return false;
    }
  }

  return true;
};

// TÌM RANDOM BARBER RẢNH VÀ CÂN BẰNG WORKLOAD
export const findAvailableBarbersForSlot = async (workDate, newStartTime, newBarberEndTime, newTotalEndTime) => {
  const activeBarbers = await Barber.findAll({
    include: [{ 
      model: Employee, 
      as: "employee", 
      where: { status: "ACTIVE" },
      include: [{ model: User, as: "user", where: { status: "ACTIVE" } }]
    }]
  });

  const availableBarbers = [];
  const barberIds = activeBarbers.map(b => b.id);

  // Tính tổng thời gian đã/đang phục vụ trong ngày của từng thợ
  const workloadsData = await Booking.findAll({
    where: {
      barberId: { [Op.in]: barberIds },
      bookingDate: workDate,
      status: { [Op.notIn]: ["CANCELLED", "NO_SHOW", "REJECTED"] },
      paymentStatus: { [Op.ne]: "REFUNDED" }
    },
    attributes: [
      'barberId',
      [sequelize.fn('SUM', sequelize.col('totalDuration')), 'totalWorkload']
    ],
    group: ['barberId']
  });

  const workloadMap = {};
  workloadsData.forEach(w => {
    workloadMap[w.barberId] = parseInt(w.getDataValue('totalWorkload'), 10) || 0;
  });

  for (const barber of activeBarbers) {
    const schedule = await findBarberScheduleByDate(barber.id, workDate);
    if (!schedule) continue;

    const existingBookings = await findExistingBookingsByDate(barber.id, workDate);
    
    if (isSlotAvailable(schedule, existingBookings, newStartTime, newBarberEndTime, newTotalEndTime)) {
      availableBarbers.push({ 
        barber, 
        workload: workloadMap[barber.id] || 0
      });
    }
  }

  if (availableBarbers.length === 0) return null;

  // Thuật toán Workload Balancing: Tìm nhóm thợ có workload thấp nhất (chênh lệch nhau không quá 30 phút)
  const minWorkload = Math.min(...availableBarbers.map(b => b.workload));
  const leastBusyGroup = availableBarbers.filter(b => b.workload <= minWorkload + 30).map(b => b.barber);

  // Chọn ngẫu nhiên 1 thợ trong nhóm để phân bổ đều
  const randomIndex = Math.floor(Math.random() * leastBusyGroup.length);
  return leastBusyGroup[randomIndex];
};

// Đếm số lần khách hàng không đến từ lịch sử đơn
export const countNoShowBookings = async (customerId) => {
  return await Booking.count({
    where: {
      customerId: customerId,
      status: "NO_SHOW"
    }
  });
};

// Kiểm tra xung đột lịch kèm khóa dòng (Database Level Lock)
export const findConflictingBookingWithLock = async (
  barberId,
  bookingDate,
  startTime,
  barberEndTime,
  transaction,
  excludeBookingId = null
) => {
  const whereClause = {
    barberId: barberId,
    bookingDate: bookingDate,
    status: { [Op.notIn]: ["CANCELLED", "NO_SHOW", "COMPLETED"] },
    paymentStatus: { [Op.ne]: "REFUNDED" },
    startTime: { [Op.lt]: barberEndTime }
  };
  
  if (excludeBookingId) {
    whereClause.id = { [Op.ne]: excludeBookingId };
  }

  const possibleConflicts = await Booking.findAll({
    where: whereClause,
    lock: transaction ? transaction.LOCK.UPDATE : undefined,
    transaction: transaction,
  });

  const startMins = timeToMinutes(startTime);
  const barberEndMins = timeToMinutes(barberEndTime);

  for (const booking of possibleConflicts) {
    const bookedStartMins = timeToMinutes(booking.startTime);
    
    const bookingServices = await BookingService.findAll({
      where: { bookingId: booking.id },
      include: [{ model: Service, as: "service" }],
      transaction: transaction,
    });
    
    const services = bookingServices.map(bs => bs.service).filter(Boolean);
    const { barberDuration } = calculateBookingDurations(services);
    
    const durationToUse = services.length > 0 ? barberDuration : booking.totalDuration;
    const bookedBarberEndMins = bookedStartMins + durationToUse;

    if (startMins < bookedBarberEndMins && barberEndMins > bookedStartMins) {
      return booking;
    }
  }

  return null;
};

// Ghi dữ liệu đồng thời vào nhiều bảng bên trong 1 Transaction
export const createBookingTransaction = async (bookingData, bookingServiceData, paymentData, statusLogData, notificationData, voucherId, transaction) => {
  // Tạo Booking
  const newBooking = await Booking.create(bookingData, { transaction });
  
  // Gán bookingId cho từng dịch vụ và lưu toàn bộ vào bảng trung gian
  const serviceWithBookingId = bookingServiceData.map((item) => ({
    ...item,
    bookingId: newBooking.id,
  }));
  await BookingService.bulkCreate(serviceWithBookingId, { transaction });

  // Tạo bản ghi thanh toán
  if (paymentData) {
    await Payment.create({ ...paymentData, bookingId: newBooking.id }, { transaction });
  }

  // Ghi log lịch sử thay đổi trạng thái
  if (statusLogData) {
    await BookingStatusLog.create({
      ...statusLogData,
      bookingId: newBooking.id,
    }, { transaction });
  }

  // Tạo thông báo (In-App Notification cho Khách hoặc Lễ tân)
  if (notificationData) {
    if (Array.isArray(notificationData)) {
      const notifsWithBookingId = notificationData.map(n => ({ ...n, referenceId: newBooking.id }));
      await Notification.bulkCreate(notifsWithBookingId, { transaction });
    } else {
      await Notification.create({
        ...notificationData,
        referenceId: newBooking.id,
      }, { transaction });
    }
  }

  // Giữ chỗ Voucher (Tăng lượt dùng để tránh bị vượt giới hạn tổng số lượng)
  // Tiền thật vẫn sẽ được trừ lúc Checkout
  if (voucherId) {
    await Voucher.increment("usedCount", {
      by: 1,
      where: { id: voucherId },
      transaction,
    });
  }

  return newBooking;
};

// Tìm các đơn yêu cầu cọc nhưng chưa thanh toán quá 10 phút, tự động hủy
export const findAndCancelTimeoutBookings = async (timeoutMinutes) => {
  const cutoffTime = new Date(Date.now() - timeoutMinutes * 60000);

  // Lấy các đơn WAITING_DEPOSIT chưa thanh toán
  const timeoutBookings = await Booking.findAll({
    where: {
      status: "PENDING_CONFIRMATION", // Trạng thái khởi tạo
      paymentStatus: "WAITING_DEPOSIT", // Trạng thái chờ cọc
      createdAt: { [Op.lt]: cutoffTime },
    },
    attributes: ["id", "bookingCode", "voucherId"],
  });

  if (timeoutBookings.length === 0) return 0;

  const bookingIds = timeoutBookings.map((b) => b.id);

  // Cập nhật trạng thái Booking sang CANCELLED
  await Booking.update(
    { status: "CANCELLED" },
    { where: { id: { [Op.in]: bookingIds }}},
  );

  await BookingService.update(
    { status: "CANCELLED" },
    { where: { booking_id: { [Op.in]: bookingIds } } },
  );

  // Hoàn lại lượt sử dụng Voucher cho các đơn bị hủy do chưa cọc
  const voucherIdsToRestore = timeoutBookings.map(b => b.voucherId).filter(id => id !== null);
  for (const vId of voucherIdsToRestore) {
    await Voucher.decrement("usedCount", { by: 1, where: { id: vId } });
  }

  await Payment.update(
    { paymentStatus: "CANCELLED" },
    { where: { booking_id: { [Op.in]: bookingIds }, paymentStatus: "PENDING" } },
  );

  // Ghi log lịch sử
  const systemUserId = await getSystemUserId();
  const logData = bookingIds.map((id) => ({
    bookingId: id,
    changedBy: systemUserId, // System User hợp lệ trong DB
    oldStatus: "PENDING_CONFIRMATION",
    newStatus: "CANCELLED",
    changeReason: `Tự động hủy do quá hạn thanh toán tiền cọc ${timeoutMinutes} phút`,
  }));
  await BookingStatusLog.bulkCreate(logData);

  return timeoutBookings.length;
};

// Hàm xử lý Auto-Cancel các đơn Lễ tân quên xác nhận 
export const autoCancelUnconfirmedBookings = async () => {
  // Lấy tất cả đơn đang PENDING_CONFIRMATION (Bao gồm cả đã cọc hoặc không cần cọc)
  // Chỉ trừ các đơn đang chờ cọc ra (vì tụi nó bị hủy bởi hàm trên rồi)
  const unconfirmedBookings = await Booking.findAll({
    where: {
      status: "PENDING_CONFIRMATION",
      paymentStatus: { [Op.ne]: "WAITING_DEPOSIT" }
    }
  });

  const now = new Date();
  const bookingsToCancel = [];
  const bookingsToRefund = [];

  for (const booking of unconfirmedBookings) {
    // Ép kiểu Date từ chuỗi YYYY-MM-DD và HH:mm
    const bookingStartDateTime = new Date(`${booking.bookingDate}T${booking.startTime}`);
    const createdAt = new Date(booking.createdAt);
    
    // Đơn cách lúc bắt đầu bao nhiêu giờ (Tính tại thời điểm tạo đơn)
    const hoursUntilStart = (bookingStartDateTime - createdAt) / (1000 * 60 * 60);
    // Đã trôi qua bao nhiêu giờ kể từ lúc tạo đơn
    const hoursSinceCreated = (now - createdAt) / (1000 * 60 * 60);

    let shouldCancel = false;

    //Logic hủy
    if (hoursUntilStart > 2 && hoursSinceCreated >= 3) {
      shouldCancel = true; // Quá 3h không xác nhận
    } else if (hoursUntilStart <= 2 && hoursSinceCreated >= 0.5) {
      shouldCancel = true; // Quá 30 phút không xác nhận
    }

    if (shouldCancel) {
      bookingsToCancel.push(booking.id);
      if (booking.paymentStatus === "DEPOSITED") {
        bookingsToRefund.push(booking.id);
      }
    }
  }

  if (bookingsToCancel.length === 0) return { cancelled: 0, refunded: 0 };

  const transaction = await sequelize.transaction();
  try {
    // Cập nhật Booking
    await Booking.update(
      { status: "CANCELLED", paymentStatus: "REFUNDING" }, 
      { where: { id: { [Op.in]: bookingsToCancel } }, transaction }
    );

    // Cập nhật Booking Service
    await BookingService.update(
      { status: "CANCELLED" },
      { where: { booking_id: { [Op.in]: bookingsToCancel } }, transaction }
    );

    // Ghi log lịch sử
    const systemUserId = await getSystemUserId(transaction);
    const logData = bookingsToCancel.map((id) => ({
      bookingId: id,
      changedBy: systemUserId, 
      oldStatus: "PENDING_CONFIRMATION",
      newStatus: "CANCELLED",
      changeReason: "Hệ thống tự động hủy do Lễ tân/Admin không xác nhận đúng hạn",
    }));
    await BookingStatusLog.bulkCreate(logData, { transaction });

    // Hoàn lại lượt sử dụng Voucher
    const vouchersToRestore = bookingsToCancel
      .map(id => unconfirmedBookings.find(b => b.id === id).voucherId)
      .filter(id => id !== null);
      
    for (const vId of vouchersToRestore) {
      await Voucher.decrement("usedCount", { by: 1, where: { id: vId }, transaction });
    }

    // Tạo Notification báo cho khách hàng
    const notifications = bookingsToCancel.map(id => {
      const b = unconfirmedBookings.find(x => x.id === id);
      return {
        userId: b.customerId,
        title: "Đơn đặt lịch bị hủy tự động",
        content: `Rất xin lỗi, đơn đặt lịch #${b.bookingCode} của bạn đã tự động hủy do salon không kịp xác nhận. Quản lý sẽ liên hệ và hoàn cọc cho bạn (nếu có) sớm nhất có thể.`,
        notificationType: "SYSTEM",
        referenceId: id
      };
    });
    await Notification.bulkCreate(notifications, { transaction });

    await transaction.commit();
    return { cancelled: bookingsToCancel.length, refunded: bookingsToRefund.length };
  } catch (error) {
    await transaction.rollback();
    console.error("Lỗi khi Auto-Cancel:", error);
    return { cancelled: 0, refunded: 0 };
  }
};

// Hàm chuẩn hóa Hủy đơn đặt lịch 
export const cancelBookingTransaction = async (bookingId, cancelReason, canceledByUserId, refundData, transaction) => {
  const booking = await Booking.findByPk(bookingId, { transaction });
  if (!booking) throw new Error("Không tìm thấy đơn đặt lịch");

  // Cập nhật trạng thái Booking
  const newBookingStatus = cancelReason && cancelReason.includes("[Khách vắng mặt]") ? "NO_SHOW" : "CANCELLED";
  let updateBookingData = { status: newBookingStatus };
  
  if (refundData && refundData.newPaymentStatus) {
     updateBookingData.paymentStatus = refundData.newPaymentStatus;
  }

  await booking.update(updateBookingData, { transaction });

  // Cập nhật Booking Services sang CANCELLED
  await BookingService.update(
    { status: "CANCELLED" },
    { where: { bookingId: bookingId }, transaction }
  );

  // Xử lý Cập nhật bảng Payment (Refund)
  if (refundData && refundData.shouldRefund && refundData.refundAmount > 0) {
    const payment = await Payment.findOne({
      where: { bookingId: bookingId, paymentStatus: "SUCCESS" },
      transaction
    });

    if (payment) {
      // Hoàn tiền luôn vào Ví của khách hàng
      await payment.update({
        paymentStatus: "REFUNDED",
        refundAmount: refundData.refundAmount,
        refundStatus: "SUCCESS",
        refundReason: cancelReason,
        refundCreatedAt: new Date(),
      }, { transaction });

      // Lấy ví của khách
      let wallet = await Wallet.findOne({ where: { customerId: booking.customerId }, transaction });
      if (!wallet) {
        wallet = await Wallet.create({ customerId: booking.customerId, balance: 0 }, { transaction });
      }

      // Cộng tiền vào ví
      wallet.balance = Number(wallet.balance) + Number(refundData.refundAmount);
      await wallet.save({ transaction });

      // Ghi log giao dịch ví
      await WalletTransaction.create({
        walletId: wallet.id,
        amount: refundData.refundAmount,
        type: "REFUND",
        status: "COMPLETED",
        description: `Hoàn tiền cọc do hủy đơn ${booking.bookingCode || booking.id}`,
      }, { transaction });
    }
  } else if (refundData && refundData.newPaymentStatus === "UNPAID") {
    // Xử lý hủy các Payment đang PENDING 
    await Payment.update(
      { paymentStatus: "FAILED" },
      { where: { bookingId: bookingId, paymentStatus: "PENDING" }, transaction }
    );
  }

  // Ghi Log lịch sử hủy đơn
  await BookingStatusLog.create({
    bookingId,
    changedBy: canceledByUserId,
    oldStatus: booking.status,
    newStatus: newBookingStatus,
    changeReason: cancelReason
  }, { transaction });

  // Trả lại lượt sử dụng Voucher
  if (booking.voucherId) {
    await Voucher.decrement("usedCount", {
      by: 1,
      where: { id: booking.voucherId },
      transaction
    });
  }

  return booking;
};

export const confirmBookingTransaction = async (bookingId, adminId, transaction) => {
  const booking = await Booking.findByPk(bookingId, { transaction });
  if (!booking) throw new Error("Không tìm thấy đơn đặt lịch");

  await booking.update({ status: "CONFIRMED" }, { transaction });

  await BookingStatusLog.create({
    bookingId,
    changedBy: adminId,
    oldStatus: "PENDING_CONFIRMATION",
    newStatus: "CONFIRMED",
    changeReason: "Lễ tân/Admin xác nhận đơn",
  }, { transaction });

  return booking;
};

export const checkInBookingTransaction = async (bookingId, checkInUserId, diffMinutes, checkInStatus, transaction) => {
  const booking = await Booking.findByPk(bookingId, { transaction });
  if (!booking) throw new Error("Không tìm thấy đơn đặt lịch");

  const changeReason = `Khách hàng Check-in ${checkInStatus} (${Math.abs(diffMinutes)} phút so với lịch hẹn ${booking.startTime})`;

  await booking.update({ status: "CHECKED_IN" }, { transaction });

  await BookingStatusLog.create({
    bookingId,
    changedBy: checkInUserId,
    oldStatus: "CONFIRMED",
    newStatus: "CHECKED_IN",
    changeReason: changeReason
  }, { transaction });

  return booking;
};

export const startServiceBookingTransaction = async (bookingId, adminId, transaction) => {
  const booking = await Booking.findByPk(bookingId, { transaction });
  if (!booking) throw new Error("Không tìm thấy đơn đặt lịch");

  const oldStatus = booking.status;
  await booking.update({ status: "IN_PROGRESS" }, { transaction });

  await BookingStatusLog.create({
    bookingId,
    changedBy: adminId,
    oldStatus: oldStatus,
    newStatus: "IN_PROGRESS",
    changeReason: "Đã bắt đầu phục vụ cắt tóc/spa cho khách",
  }, { transaction });

  return booking;
};

export const completeServiceBookingTransaction = async (bookingId, adminId, checkoutData, transaction) => {
  const { finalAmount, subtotal, discountAmount } = checkoutData;

  const booking = await Booking.findByPk(bookingId, { 
    include: [{ model: BookingService, as: "bookingServices", include: [{ model: Service, as: "service" }] }],
    transaction 
  });
  if (!booking) throw new Error("Không tìm thấy đơn đặt lịch");

  // Format ngày hiện tại để tạo mã Invoice
  const now = new Date();
  const dateStr = `${now.getDate().toString().padStart(2, "0")}${(now.getMonth() + 1).toString().padStart(2, "0")}${now.getFullYear()}`;
  
  // Lấy invoice cuối cùng trong ngày để tăng số thứ tự
  const lastInvoice = await Invoice.findOne({
    where: {
      invoiceCode: { [Op.like]: `INV-${dateStr}-%` }
    },
    order: [["id", "DESC"]],
    transaction
  });
  
  let nextId = 1;
  if (lastInvoice && lastInvoice.invoiceCode) {
    const parts = lastInvoice.invoiceCode.split("-");
    nextId = parseInt(parts[2], 10) + 1;
  }
  const invoiceCode = `INV-${dateStr}-${nextId.toString().padStart(4, "0")}`;

  const receptionistEmployee = await Employee.findOne({ where: { userId: adminId }, transaction });
  const receptionistId = receptionistEmployee ? receptionistEmployee.id : null;

  const invoice = await Invoice.create({
    invoiceCode,
    bookingId,
    receptionistId,
    subtotal,
    voucherDiscount: discountAmount,
    discountAmount,
    totalAmount: finalAmount,
  }, { transaction });

  // Tạo Invoice Details, Lưu Snapshot từng dịch vụ
  if (booking.bookingServices && booking.bookingServices.length > 0) {
    const invoiceDetailsData = booking.bookingServices
      .filter(bs => bs.status !== "CANCELLED")
      .map(bs => ({
        invoiceId: invoice.id,
        bookingServiceId: bs.id,
        serviceName: bs.service ? bs.service.name : "Dịch vụ",
        servicePrice: bs.servicePrice,
        quantity: 1,
        totalPrice: bs.servicePrice,
      }));
    
    if (invoiceDetailsData.length > 0) {
      await InvoiceDetail.bulkCreate(invoiceDetailsData, { transaction });
    }
  }

  await booking.update({ 
    status: "COMPLETED",
    totalAmount: finalAmount
  }, { transaction });

  await BookingService.update(
    { status: "COMPLETED" },
    { where: { booking_id: bookingId, status: { [Op.ne]: "CANCELLED" } }, transaction }
  );

  await BookingStatusLog.create({
    bookingId,
    changedBy: adminId,
    oldStatus: booking.status,
    newStatus: "COMPLETED",
    changeReason: "Dịch vụ đã được hoàn thành",
  }, { transaction });

  return booking;
};

export const markNoShowTransaction = async (bookingId, userId, transaction) => {
  const booking = await Booking.findByPk(bookingId, { transaction });
  if (!booking) throw new Error("Không tìm thấy đơn đặt lịch");

  await booking.update({ status: "NO_SHOW" }, { transaction });
  await BookingService.update({ status: "CANCELLED" }, { where: { booking_id: bookingId }, transaction });

  await BookingStatusLog.create({
    bookingId,
    changedBy: userId,
    oldStatus: booking.status,
    newStatus: "NO_SHOW",
    changeReason: "Khách hàng không đến tiệm đúng giờ (No-show)"
  }, { transaction });

  if (booking.voucherId) {
    await Voucher.decrement("usedCount", { by: 1, where: { id: booking.voucherId }, transaction });
  }

  return booking;
};

export const checkoutBookingTransaction = async (bookingId, checkoutUserId, checkoutData, transaction) => {
  const { finalAmount, subtotal, discountAmount, paymentMethod, note, paymentStatusAction, payments } = checkoutData;

  const booking = await Booking.findByPk(bookingId, { transaction });
  if (!booking) throw new Error("Không tìm thấy đơn đặt lịch");

  if (booking.status !== "COMPLETED") {
    throw new Error("Chỉ có thể thanh toán khi đơn đặt lịch đã Hoàn thành dịch vụ.");
  }

  const invoice = await Invoice.findOne({ where: { bookingId }, transaction });
  if (invoice && note !== undefined) {
    invoice.note = note;
    await invoice.save({ transaction });
  }

  const invoiceCodeStr = invoice ? invoice.invoiceCode : `#${booking.id}`;
  const now = new Date();
  
  if (paymentStatusAction === 'CUSTOMER_NOT_PAID') {
    await booking.update({ 
      paymentStatus: "CUSTOMER_NOT_PAID",
      totalAmount: finalAmount 
    }, { transaction });

    await BookingStatusLog.create({
      bookingId,
      changedBy: checkoutUserId,
      oldStatus: booking.status,
      newStatus: booking.status,
      changeReason: "Khách chưa thanh toán",
    }, { transaction });

    return { success: true, booking, finalAmount, invoice };
  }

  if (payments && Array.isArray(payments) && payments.length > 0) {
    for (const p of payments) {
      if (Number(p.amount) > 0) {
        if (p.method === 'WALLET') {
          const { default: Wallet } = await import('../../../models/wallet.model.js');
          const { default: WalletTransaction } = await import('../../../models/walletTransaction.model.js');
          const wallet = await Wallet.findOne({ where: { customerId: booking.customerId }, transaction });
          if (!wallet) throw new Error("Khách hàng chưa có ví");
          if (wallet.balance < p.amount) throw new Error("Số dư ví không đủ để thanh toán");
          wallet.balance -= p.amount;
          await wallet.save({ transaction });
          await WalletTransaction.create({
            walletId: wallet.id,
            amount: p.amount,
            type: "PAYMENT",
            status: "COMPLETED",
            description: `Thanh toán cho hóa đơn ${invoiceCodeStr}`
          }, { transaction });
        }

        await Payment.create({
          bookingId: booking.id,
          amount: p.amount,
          paymentStatus: "SUCCESS",
          paymentMethod: p.method,
          paidAt: now
        }, { transaction });
      }
    }
    await Payment.destroy({ where: { bookingId, paymentStatus: "PENDING" }, transaction });
  } else if (paymentMethod && finalAmount > 0) {
    const existingPending = await Payment.findOne({ where: { bookingId, paymentStatus: "PENDING" }, transaction });
    if (existingPending) {
       await existingPending.update({
         amount: finalAmount,
         paymentStatus: "SUCCESS",
         paymentMethod,
         paidAt: now
       }, { transaction });
    } else {
       await Payment.create({
         bookingId: booking.id,
         amount: finalAmount,
         paymentStatus: "SUCCESS",
         paymentMethod,
         paidAt: now
       }, { transaction });
    }
  }

  const allPayments = await Payment.findAll({ where: { bookingId, paymentStatus: "SUCCESS" }, transaction });
  const totalPaid = allPayments.reduce((sum, p) => sum + Number(p.amount), 0);

  let newPaymentStatus = "PAID";
  if (paymentStatusAction === 'PARTIAL' || totalPaid < finalAmount) {
    newPaymentStatus = "PARTIAL";
  }
  if (totalPaid >= finalAmount) {
    newPaymentStatus = "PAID";
  }

  await booking.update({ 
    paymentStatus: newPaymentStatus,
    totalAmount: finalAmount 
  }, { transaction });

  await BookingStatusLog.create({
    bookingId,
    changedBy: checkoutUserId,
    oldStatus: booking.status,
    newStatus: booking.status,
    changeReason: newPaymentStatus === "PAID" ? "Thanh toán đầy đủ" : "Thanh toán một phần",
  }, { transaction });

  if (newPaymentStatus === "PAID") {
    try {
      await Notification.create({
        userId: booking.customerId,
        title: "Thanh toán thành công",
        content: `Bạn đã thanh toán thành công hóa đơn ${invoiceCodeStr} với số tiền ${finalAmount.toLocaleString()}đ. Cảm ơn bạn đã sử dụng dịch vụ!`,
        notificationType: "PAYMENT",
        referenceId: booking.id,
      }, { transaction });
    } catch(e) {}
  }

  return { success: true, booking, finalAmount, invoice };
};

// Cập nhật đồng bộ danh sách dịch vụ (thêm mới, xóa bỏ những dịch vụ không chọn, tránh trùng lặp)
export const updateBookingServicesTransaction = async (bookingId, newServiceIds, changedByUserId, transaction) => {
  const booking = await Booking.findByPk(bookingId, { transaction });
  if (!booking) throw new Error("Không tìm thấy đơn đặt lịch");

  if (!Array.isArray(newServiceIds) || newServiceIds.length === 0) {
    throw new Error("Lịch hẹn phải có ít nhất 1 dịch vụ");
  }

  const uniqueNewServiceIds = [...new Set(newServiceIds.map(Number))];

  // Lấy các BookingService đang active hiện tại
  const currentBookingServices = await BookingService.findAll({
    where: { booking_id: bookingId, status: { [Op.ne]: "CANCELLED" } },
    include: [{ model: Service, as: "service" }],
    transaction
  });

  const currentServiceIds = currentBookingServices.map(bs => bs.service_id);

  // Tìm các dịch vụ cần thêm mới và các dịch vụ cần hủy bỏ
  const idsToAdd = uniqueNewServiceIds.filter(id => !currentServiceIds.includes(id));
  const idsToRemove = currentServiceIds.filter(id => !uniqueNewServiceIds.includes(id));

  if (idsToAdd.length === 0 && idsToRemove.length === 0) {
    return booking; // Không có gì thay đổi
  }

  // Xóa các dịch vụ bị bỏ chọn khỏi DB
  if (idsToRemove.length > 0) {
    await BookingService.update(
      { status: "CANCELLED" },
      {
        where: {
          booking_id: bookingId,
          service_id: { [Op.in]: idsToRemove }
        },
        transaction
      }
    );
  }

  // Thêm các dịch vụ mới được chọn
  let newServices = [];
  if (idsToAdd.length > 0) {
    newServices = await findActiveServicesByIds(idsToAdd);
    if (newServices.length !== idsToAdd.length) {
      throw new Error("Một số dịch vụ mới không tồn tại hoặc đã ngừng hoạt động");
    }

    const barber = await Barber.findByPk(booking.barberId, { transaction });
    const newBookingServicesData = newServices.map(svc => ({
      booking_id: bookingId,
      service_id: svc.id,
      employee_id: barber ? barber.employeeId : null,
      servicePrice: svc.price,
      durationMinutes: svc.duration_minutes,
      status: "PENDING"
    }));
    await BookingService.bulkCreate(newBookingServicesData, { transaction });
  }

  // Lấy lại danh sách dịch vụ CÒN LẠI (đang active) sau khi cập nhật
  const remainingBookingServices = await BookingService.findAll({
    where: { booking_id: bookingId, status: { [Op.ne]: "CANCELLED" } },
    include: [{ model: Service, as: "service" }],
    transaction
  });

  const activeServices = remainingBookingServices.map(bs => bs.service).filter(Boolean);
  if (activeServices.length === 0) {
    throw new Error("Lịch hẹn phải có ít nhất 1 dịch vụ hợp lệ");
  }

  const { totalDuration, totalAmount } = calculateBookingDurations(activeServices);

  // Tính lại endTime mới từ startTime ban đầu
  const startMins = timeToMinutes(booking.startTime);
  const newEndMins = startMins + totalDuration;
  const newEndTime = minutesToTime(newEndMins);

  // Bỏ qua lỗi check trùng lịch và vượt ca làm việc để cho phép thợ ép thêm dịch vụ

  let finalTotalAmount = totalAmount;
  if (booking.voucherId) {
    const voucher = await Voucher.findByPk(booking.voucherId, { transaction });
    if (voucher) {
      let discountAmount = 0;
      if (voucher.discountType === "FIXED") {
        discountAmount = Number(voucher.discountValue) || 0;
      } else if (voucher.discountType === "PERCENT") {
        discountAmount = (totalAmount * Number(voucher.discountValue)) / 100;
        if (voucher.maxDiscountAmount && discountAmount > Number(voucher.maxDiscountAmount)) {
          discountAmount = Number(voucher.maxDiscountAmount);
        }
      }
      if (discountAmount > totalAmount) discountAmount = totalAmount;
      finalTotalAmount = Math.max(0, totalAmount - discountAmount);
    }
  }

  // Cập nhật booking
  await booking.update({
    endTime: newEndTime,
    totalDuration: totalDuration,
    totalAmount: finalTotalAmount
  }, { transaction });

  // Cập nhật Payment nếu đang PENDING
  await Payment.update(
    { amount: finalTotalAmount },
    { where: { booking_id: bookingId, paymentStatus: "PENDING" }, transaction }
  );

  const removedNames = idsToRemove.length > 0
    ? currentBookingServices
        .filter(bs => idsToRemove.includes(bs.service_id))
        .map(bs => bs.service?.serviceName || bs.service?.name || `Dịch vụ #${bs.service_id}`)
        .join(", ")
    : "";

  const addedNames = idsToAdd.length > 0 && newServices.length > 0
    ? newServices.map(svc => svc.serviceName || svc.name).join(", ")
    : "";

  const parts = [];
  if (addedNames) parts.push(`Thêm: ${addedNames}`);
  if (removedNames) parts.push(`Xóa: ${removedNames}`);
  const changeReasonText = parts.length > 0 ? `Cập nhật dịch vụ (${parts.join("; ")})` : "Cập nhật danh sách dịch vụ";
  // Nếu booking.status === "COMPLETED", ta cần cập nhật hóa đơn tương ứng
  if (booking.status === "COMPLETED") {
    const invoice = await Invoice.findOne({ where: { bookingId: bookingId }, transaction });
    if (invoice) {
      let newDiscountAmount = 0;
      if (booking.voucherId) {
        const voucher = await Voucher.findByPk(booking.voucherId, { transaction });
        if (voucher) {
          if (voucher.discountType === "FIXED") {
            newDiscountAmount = Number(voucher.discountValue) || 0;
          } else if (voucher.discountType === "PERCENT") {
            newDiscountAmount = (totalAmount * Number(voucher.discountValue)) / 100;
            if (voucher.maxDiscountAmount && newDiscountAmount > Number(voucher.maxDiscountAmount)) {
              newDiscountAmount = Number(voucher.maxDiscountAmount);
            }
          }
          if (newDiscountAmount > totalAmount) newDiscountAmount = totalAmount;
        }
      }

      await invoice.update({
        subtotal: totalAmount,
        discountAmount: newDiscountAmount,
        voucherDiscount: newDiscountAmount,
        totalAmount: finalTotalAmount
      }, { transaction });

      await InvoiceDetail.destroy({ where: { invoiceId: invoice.id }, transaction });
      
      const currentActiveServices = await BookingService.findAll({
        where: { booking_id: bookingId, status: { [Op.ne]: "CANCELLED" } },
        include: [{ model: Service, as: "service" }],
        transaction
      });

      const invoiceDetailsData = currentActiveServices.map(bs => ({
        invoiceId: invoice.id,
        bookingServiceId: bs.id,
        serviceName: bs.service ? (bs.service.name || bs.service.serviceName) : "Dịch vụ",
        servicePrice: bs.servicePrice,
        quantity: 1,
        totalPrice: bs.servicePrice,
      }));

      if (invoiceDetailsData.length > 0) {
        await InvoiceDetail.bulkCreate(invoiceDetailsData, { transaction });
      }
    }
  }



  // Ghi log thay đổi
  await BookingStatusLog.create({
    bookingId,
    changedBy: changedByUserId,
    oldStatus: booking.status,
    newStatus: booking.status,
    changeReason: changeReasonText
  }, { transaction });

  return booking;
};

// Thêm dịch vụ lúc đang cắt (wrapper gọi sang updateBookingServicesTransaction)
export const addServiceToBookingTransaction = async (bookingId, serviceIds, addedByUserId, transaction) => {
  return await updateBookingServicesTransaction(bookingId, serviceIds, addedByUserId, transaction);
};


// Xóa dịch vụ lúc đang cắt
export const removeServiceFromBookingTransaction = async (bookingId, serviceToRemove, changedByUserId, transaction) => {
  const booking = await Booking.findByPk(bookingId, { transaction });
  if (!booking) throw new Error("Không tìm thấy đơn đặt lịch");

  // Xóa dịch vụ trong DB
  await BookingService.destroy({
    where: { id: serviceToRemove.id },
    transaction
  });

  // Lấy tất cả dịch vụ CÒN LẠI để tính toán lại chính xác
  const remainingBookingServices = await BookingService.findAll({
    where: { booking_id: bookingId, status: { [Op.ne]: "CANCELLED" } },
    include: [{ model: Service, as: "service" }],
    transaction
  });

  const services = remainingBookingServices.map(bs => bs.service).filter(Boolean);
  const { totalDuration, totalAmount } = calculateBookingDurations(services);

  // Tính lại endTime mới
  const startMins = timeToMinutes(booking.startTime);
  const newTotalEndMins = startMins + totalDuration;
  const newEndTime = minutesToTime(newTotalEndMins);

  let finalTotalAmount = totalAmount;
  if (booking.voucherId) {
    const voucher = await Voucher.findByPk(booking.voucherId, { transaction });
    if (voucher) {
      let discountAmount = 0;
      if (voucher.discountType === "FIXED") {
        discountAmount = Number(voucher.discountValue) || 0;
      } else if (voucher.discountType === "PERCENT") {
        discountAmount = (totalAmount * Number(voucher.discountValue)) / 100;
        if (voucher.maxDiscountAmount && discountAmount > Number(voucher.maxDiscountAmount)) {
          discountAmount = Number(voucher.maxDiscountAmount);
        }
      }
      if (discountAmount > totalAmount) discountAmount = totalAmount;
      finalTotalAmount = Math.max(0, totalAmount - discountAmount);
    }
  }

  // Cập nhật thông tin Booking
  await booking.update({
    endTime: newEndTime,
    totalDuration: totalDuration,
    totalAmount: finalTotalAmount
  }, { transaction });

  // Cập nhật Payment
  await Payment.update(
    { amount: finalTotalAmount },
    { where: { booking_id: bookingId, paymentStatus: "PENDING" }, transaction }
  );

  
  // Nếu booking.status === "COMPLETED", ta cần cập nhật hóa đơn tương ứng
  if (booking.status === "COMPLETED") {
    const invoice = await Invoice.findOne({ where: { bookingId: bookingId }, transaction });
    if (invoice) {
      let newDiscountAmount = 0;
      if (booking.voucherId) {
        const voucher = await Voucher.findByPk(booking.voucherId, { transaction });
        if (voucher) {
          if (voucher.discountType === "FIXED") {
            newDiscountAmount = Number(voucher.discountValue) || 0;
          } else if (voucher.discountType === "PERCENT") {
            newDiscountAmount = (totalAmount * Number(voucher.discountValue)) / 100;
            if (voucher.maxDiscountAmount && newDiscountAmount > Number(voucher.maxDiscountAmount)) {
              newDiscountAmount = Number(voucher.maxDiscountAmount);
            }
          }
          if (newDiscountAmount > totalAmount) newDiscountAmount = totalAmount;
        }
      }

      await invoice.update({
        subtotal: totalAmount,
        discountAmount: newDiscountAmount,
        voucherDiscount: newDiscountAmount,
        totalAmount: finalTotalAmount
      }, { transaction });

      await InvoiceDetail.destroy({ where: { invoiceId: invoice.id }, transaction });
      
      const currentActiveServices = await BookingService.findAll({
        where: { booking_id: bookingId, status: { [Op.ne]: "CANCELLED" } },
        include: [{ model: Service, as: "service" }],
        transaction
      });

      const invoiceDetailsData = currentActiveServices.map(bs => ({
        invoiceId: invoice.id,
        bookingServiceId: bs.id,
        serviceName: bs.service ? (bs.service.name || bs.service.serviceName) : "Dịch vụ",
        servicePrice: bs.servicePrice,
        quantity: 1,
        totalPrice: bs.servicePrice,
      }));

      if (invoiceDetailsData.length > 0) {
        await InvoiceDetail.bulkCreate(invoiceDetailsData, { transaction });
      }
    }
  }


  const serviceDetail = await Service.findByPk(serviceToRemove.service_id, { transaction });

  await BookingStatusLog.create({
    bookingId,
    changedBy: changedByUserId,
    oldStatus: booking.status,
    newStatus: booking.status,
    changeReason: `Xóa dịch vụ: "${serviceDetail?.name || serviceDetail?.serviceName || 'Không xác định'}" khỏi đơn`
  }, { transaction });

  return booking;
};

// Đổi Barber
export const reassignBarberTransaction = async (bookingId, newBarberId, reason, changedByUserId, transaction, customLogReason = null) => {
  const booking = await Booking.findByPk(bookingId, { transaction });
  if (!booking) throw new Error("Không tìm thấy đơn đặt lịch");

  // Tính toán thời gian chiếm dụng của các dịch vụ hiện tại
  const bookingServices = await BookingService.findAll({
    where: { booking_id: bookingId, status: { [Op.ne]: "CANCELLED" } },
    include: [{ model: Service, as: "service" }],
    transaction
  });

  const services = bookingServices.map(bs => bs.service).filter(Boolean);
  const { barberDuration, totalDuration } = calculateBookingDurations(services);
  
  const startMins = timeToMinutes(booking.startTime);
  const barberEndMins = startMins + barberDuration;
  const totalEndMins = startMins + totalDuration;
  
  const barberEndTime = minutesToTime(barberEndMins);
  const totalEndTime = minutesToTime(totalEndMins);

  // Kiểm tra xem thợ mới có rảnh không
  const conflictingBooking = await findConflictingBookingWithLock(
    newBarberId,
    booking.bookingDate,
    booking.startTime,
    barberEndTime,
    transaction
  );

  if (conflictingBooking) {
    throw new Error("Thợ được chuyển sang đang bị trùng lịch với khách khác vào khung giờ này.");
  }
  
  const schedule = await findBarberScheduleByDate(newBarberId, booking.bookingDate);
  if (!schedule || schedule.status !== 'WORKING' || booking.startTime < schedule.startTime || totalEndTime > schedule.endTime) {
    throw new Error("Khung giờ này nằm ngoài ca làm việc của thợ được chuyển sang.");
  }

  // Lấy employeeId của thợ mới
  const newBarber = await Barber.findByPk(newBarberId, { transaction });
  if (!newBarber) throw new Error("Không tìm thấy thông tin thợ mới.");

  // Update Booking
  await booking.update({ barberId: newBarberId }, { transaction });

  // Update BookingService employeeId cho các dịch vụ chưa hoàn thành
  await BookingService.update(
    { employee_id: newBarber.employeeId },
    { where: { booking_id: bookingId, status: { [Op.in]: ["PENDING", "IN_PROGRESS"] } }, transaction }
  );

  const reasonText = customLogReason || `Đổi thợ cắt. Lý do: ${reason || "Lễ tân/Admin điều phối lại"}`;
  await BookingStatusLog.create({
    bookingId,
    changedBy: changedByUserId,
    oldStatus: booking.status,
    newStatus: booking.status,
    changeReason: reasonText
  }, { transaction });

  return booking;
};

// Đổi Lịch (Reschedule)
export const rescheduleBookingTransaction = async (bookingId, newDate, newStartTime, changedByUserId, transaction, newBarberId = null, customLogReason = null) => {
  const booking = await Booking.findByPk(bookingId, { transaction });
  if (!booking) throw new Error("Không tìm thấy đơn đặt lịch");

  const bookingServices = await BookingService.findAll({
    where: { booking_id: bookingId, status: { [Op.ne]: "CANCELLED" } },
    include: [{ model: Service, as: "service" }],
    transaction
  });
  
  const services = bookingServices.map(bs => bs.service).filter(Boolean);
  const { barberDuration, totalDuration } = calculateBookingDurations(services);
  
  const startMins = timeToMinutes(newStartTime);
  const barberEndMins = startMins + barberDuration;
  const totalEndMins = startMins + totalDuration;
  
  const barberEndTime = minutesToTime(barberEndMins);
  const totalEndTime = minutesToTime(totalEndMins);

  const targetBarberId = newBarberId ? Number(newBarberId) : booking.barberId;
  const conflictingBooking = await findConflictingBookingWithLock(
    targetBarberId,
    newDate,
    newStartTime,
    barberEndTime,
    transaction,
    bookingId
  );

  if (conflictingBooking) {
    throw new Error("Khung giờ mới bị trùng lịch với khách khác. Vui lòng chọn giờ khác.");
  }
  
  const updatePayload = { 
    bookingDate: newDate, 
    startTime: newStartTime,
    endTime: totalEndTime,
    totalDuration: totalDuration
  };
  if (newBarberId && Number(newBarberId) !== booking.barberId) {
    updatePayload.barberId = Number(newBarberId);
  }
  await booking.update(updatePayload, { transaction });

  const parts = newDate ? String(newDate).split("-") : [];
  const formattedDate = parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0]}` : newDate;
  const defaultReason = newBarberId && Number(newBarberId) !== booking.barberId 
    ? `Đổi thợ và dời lịch sang ${newStartTime} ngày ${formattedDate}` 
    : `Đổi lịch sang ${newStartTime} ngày ${formattedDate}`;

  const reasonText = customLogReason || defaultReason;

  await BookingStatusLog.create({
    bookingId,
    changedBy: changedByUserId,
    oldStatus: booking.status,
    newStatus: booking.status,
    changeReason: reasonText
  }, { transaction });

  return booking;
};

// Cập nhật thông tin Booking (Tên, SĐT, Ghi chú)
export const updateBookingInfoTransaction = async (bookingId, updateData, changedByUserId, transaction) => {
  const booking = await Booking.findByPk(bookingId, { transaction });
  if (!booking) throw new Error("Không tìm thấy đơn đặt lịch");

  await booking.update({
    customerName: updateData.customerName || booking.customerName,
    customerPhone: updateData.customerPhone || booking.customerPhone,
    note: updateData.note !== undefined ? updateData.note : booking.note,
    voucherId: updateData.voucherId !== undefined ? updateData.voucherId : booking.voucherId
  }, { transaction });

  await BookingStatusLog.create({
    bookingId,
    changedBy: changedByUserId,
    oldStatus: booking.status,
    newStatus: booking.status,
    changeReason: "Lễ tân/Admin cập nhật thông tin liên hệ / ghi chú khách hàng"
  }, { transaction });

  return booking;
};

export const findAllBookings = async (filters, pagination, sort) => {
  const { search, barberId, customerId, status, paymentStatus, paymentMethod, dateFrom, dateTo, createdFrom, createdTo } = filters;
  const { offset, limit } = pagination;
  const { sortBy, sortOrder } = sort;

  const whereClause = {};

  if (customerId) whereClause.customerId = customerId;

  if (search) {
    whereClause[Op.or] = [
      { bookingCode: { [Op.like]: `%${search}%` } },
      { customerName: { [Op.like]: `%${search}%` } },
      { customerPhone: { [Op.like]: `%${search}%` } },
    ];
  }

  if (barberId) whereClause.barberId = barberId;
  if (status) {
    if (status.includes(',')) {
      whereClause.status = { [Op.in]: status.split(',') };
    } else {
      whereClause.status = status;
    }
  }
  if (paymentStatus) {
    if (paymentStatus.includes(',')) {
      whereClause.paymentStatus = { [Op.in]: paymentStatus.split(',') };
    } else {
      whereClause.paymentStatus = paymentStatus;
    }
  }

  if (dateFrom || dateTo) {
    whereClause.bookingDate = {};
    if (dateFrom) whereClause.bookingDate[Op.gte] = dateFrom;
    if (dateTo) whereClause.bookingDate[Op.lte] = dateTo;
  }

  if (createdFrom || createdTo) {
    whereClause.createdAt = {};
    if (createdFrom) whereClause.createdAt[Op.gte] = createdFrom;
    if (createdTo) whereClause.createdAt[Op.lte] = createdTo;
  }

  const includeModels = [
    {
      model: Barber,
      as: "barber",
      include: [
        {
          model: Employee,
          as: "employee",
          include: [{ model: User, as: "user", attributes: ["fullName", "avatarUrl"] }],
        },
      ],
    },
    {
      model: Voucher,
      as: "voucher",
    },
    {
      model: BookingService,
      as: "bookingServices",
      where: {
        status: { [Op.ne]: "CANCELLED" }
      },
      required: false,
      include: [{ model: Service, as: "service" }],
    },
    {
      model: BookingStatusLog,
      as: "statusLogs",
    },
    {
      model: Review,
      as: "review",
      required: false,
    },
    {
      model: Invoice,
      as: "invoice"
    }
  ];

  if (paymentMethod) {
    includeModels.push({
      model: Payment,
      as: "payments",
      where: { paymentMethod },
      required: true
    });
  }

  let orderOption = [[sortBy, sortOrder]];
  if (sortBy === 'bookingDate_startTime') {
    orderOption = [
      ['bookingDate', sortOrder],
      ['startTime', sortOrder],
      ['id', sortOrder]
    ];
  }

  return await Booking.findAndCountAll({
    where: whereClause,
    include: includeModels,
    order: orderOption,
    limit,
    offset,
    distinct: true, // Tránh count bị lặp do include array
  });
};

export const findBookingDetailById = async (bookingId, customerId = null) => {
  const whereClause = { id: bookingId };
  if (customerId) {
    whereClause.customerId = customerId;
  }

  return await Booking.findOne({
    where: whereClause,
    include: [
      {
        model: Barber,
        as: "barber",
        include: [
          {
            model: Employee,
            as: "employee",
            include: [{ model: User, as: "user", attributes: ["fullName", "phone", "avatarUrl"] }],
          },
        ],
      },
      {
        model: User,
        as: "customer",
        attributes: ["id", "fullName", "email", "phone", "avatarUrl"]
      },
      {
        model: BookingService,
        as: "bookingServices",
        where: {
          status: { [Op.ne]: "CANCELLED" }
        },
        required: false,
        include: [{ model: Service, as: "service" }]
      },
      {
        model: Payment,
        as: "payments"
      },
      {
        model: Review,
        as: "review",
        required: false,
        include: [{ model: ServiceReview, as: "serviceReviews", required: false }]
      },
      {
        model: BookingStatusLog,
        as: "statusLogs",
        include: [{ model: User, as: "changedByUser", attributes: ["fullName", "role"] }]
      },
      {
        model: Voucher,
        as: "voucher"
      },
      {
        model: Invoice,
        as: "invoice"
      }
    ],
  });
};

export const getBookingMetricsByDate = async (dateStr) => {
  const whereClause = {};
  if (dateStr) {
    whereClause.bookingDate = dateStr;
  }

  const metrics = await Booking.findAll({
    where: whereClause,
    attributes: [
      'status',
      [sequelize.fn('COUNT', sequelize.col('id')), 'count']
    ],
    group: ['status'],
    raw: true
  });

  return metrics;
};

// Tìm các đơn COMPLETED cách đây 2 ngày và gửi email đánh giá
export const findAndSendReviewReminders = async () => {
  try {
    const twoDaysAgo = new Date();
    twoDaysAgo.setDate(twoDaysAgo.getDate() - 2);
    const dateStr = twoDaysAgo.toISOString().split("T")[0];

    const bookings = await Booking.findAll({
      where: {
        status: "COMPLETED",
        bookingDate: dateStr
      },
      include: [
        { model: User, as: "customer", attributes: ["id", "email", "fullName"] },
        { 
          model: BookingService, 
          as: "bookingServices",
          include: [{ model: Service, as: "service", attributes: ["serviceName"] }]
        }
      ]
    });

    const { sendReviewReminderEmail } = await import("../mail/mail.service.js");
    let sentCount = 0;

    for (const booking of bookings) {
      if (booking.customer && booking.customer.email) {
        const servicesList = booking.bookingServices.map(bs => ({
          name: bs.service?.serviceName || "Dịch vụ cắt tóc",
          qty: 1,
          price: bs.servicePrice
        }));

        await sendReviewReminderEmail(booking.customer.email, {
          bookingCode: booking.bookingCode,
          customerName: booking.customer.fullName,
          servicesList
        });
        sentCount++;
      }
    }

    return sentCount;
  } catch (error) {
    console.error("[findAndSendReviewReminders] Error:", error.message);
    return 0;
  }
};

