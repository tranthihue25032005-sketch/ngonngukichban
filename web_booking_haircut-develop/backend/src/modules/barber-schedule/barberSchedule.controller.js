import * as repository from "./barberSchedule.repository.js";
import { getBarberIdByUserId } from "../booking/booking.repository.js";
import * as helper from "../booking/booking.helper.js";
import { sequelize } from "../../config/database.js";
import { asyncHandler } from "../../lib/asyncHandler.js";

export const getBarberSchedules = asyncHandler(async (req, res) => {
  const { page = 1, limit = 10, barberId, dateFrom, dateTo } = req.query;

  const filters = {
    barberId: barberId ? parseInt(barberId, 10) : undefined,
    dateFrom,
    dateTo,
  };

  const result = await repository.getBarberSchedules(
    filters,
    parseInt(page, 10),
    parseInt(limit, 10)
  );

  return res.status(200).json({
    success: true,
    message: "Lấy danh sách lịch làm việc thành công",
    data: result,
  });
});

export const getBarberScheduleDetail = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const schedule = await repository.getBarberScheduleById(id);

  if (!schedule) {
    return res.status(404).json({
      success: false,
      message: "Không tìm thấy lịch làm việc",
    });
  }

  return res.status(200).json({
    success: true,
    message: "Lấy thông tin lịch làm việc thành công",
    data: schedule,
  });
});

export const createBarberSchedule = asyncHandler(async (req, res) => {
  const transaction = await sequelize.transaction();
  try {
    const { barberId, workDate, startTime, endTime } = req.body;

    //Kiểm tra Business Rules
    const validation = await helper.validateScheduleCreation(barberId, workDate, startTime, endTime);
    if (!validation.isValid) {
      await transaction.rollback();
      return res.status(400).json({
        success: false,
        message: validation.message,
      });
    }

    // Tạo lịch làm việc
    const newSchedule = await repository.createScheduleTransaction(
      { barberId, workDate, startTime, endTime },
      transaction
    );

    await transaction.commit();

    return res.status(201).json({
      success: true,
      message: "Tạo lịch làm việc thành công",
      data: newSchedule,
    });
  } catch (error) {
    await transaction.rollback();
    console.error("Error in createBarberSchedule:", error);
    throw error;
  }
});

export const updateBarberSchedule = asyncHandler(async (req, res) => {
  const transaction = await sequelize.transaction();
  try {
    const { id } = req.params;
    const { startTime, endTime } = req.body;

    const schedule = await repository.getBarberScheduleById(id);
    if (!schedule) {
      await transaction.rollback();
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy lịch làm việc",
      });
    }

    // Kiểm tra Business Rules khi Update
    const validation = await helper.validateScheduleUpdate(schedule, startTime, endTime);
    if (!validation.isValid) {
      await transaction.rollback();
      return res.status(400).json({
        success: false,
        message: validation.message,
      });
    }

    const updatedSchedule = await repository.updateScheduleTransaction(
      schedule,
      { startTime, endTime },
      transaction
    );

    await transaction.commit();

    return res.status(200).json({
      success: true,
      message: "Cập nhật lịch làm việc thành công",
      data: updatedSchedule,
    });
  } catch (error) {
    await transaction.rollback();
    console.error("Error in updateBarberSchedule:", error);
    throw error;
  }
});

export const deleteBarberSchedule = asyncHandler(async (req, res) => {
  const transaction = await sequelize.transaction();
  try {
    const { id } = req.params;

    const schedule = await repository.getBarberScheduleById(id);
    if (!schedule) {
      await transaction.rollback();
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy lịch làm việc",
      });
    }

    //Kiểm tra Business Rules khi Xóa
    const validation = await helper.validateScheduleDeletion(schedule);
    if (!validation.isValid) {
      await transaction.rollback();
      return res.status(400).json({
        success: false,
        message: validation.message,
      });
    }

    await repository.deleteScheduleTransaction(schedule, transaction);

    await transaction.commit();

    return res.status(200).json({
      success: true,
      message: "Xóa lịch làm việc thành công",
    });
  } catch (error) {
    await transaction.rollback();
    console.error("Error in deleteBarberSchedule:", error);
    throw error;
  }
});

export const getMySchedules = asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const barberId = await getBarberIdByUserId(userId);

  if (!barberId) {
    return res.status(403).json({
      success: false,
      message: "Tài khoản của bạn không được liên kết với thợ cắt tóc nào.",
    });
  }

  const { page = 1, limit = 10, dateFrom, dateTo } = req.query;

  const filters = { barberId, dateFrom, dateTo };
  const result = await repository.getBarberSchedules(filters, parseInt(page, 10), parseInt(limit, 10));

  return res.status(200).json({
    success: true,
    message: "Lấy lịch làm việc cá nhân thành công",
    data: result,
  });
});

export const bulkUpsertSchedules = asyncHandler(async (req, res) => {
  const { schedules } = req.body;
  const transaction = await sequelize.transaction();
  try {
    const result = await repository.bulkUpsertSchedules(schedules, transaction);
    await transaction.commit();
    return res.status(200).json({
      success: true,
      message: 'Phân công lịch làm việc thành công',
      data: result,
    });
  } catch (error) {
    await transaction.rollback();
    throw error;
  }
});
