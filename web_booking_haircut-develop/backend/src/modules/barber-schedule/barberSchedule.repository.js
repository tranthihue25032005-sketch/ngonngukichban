import { Op } from "sequelize";
import BarberSchedule from "../../../models/barberSchedule.model.js";
import Barber from "../../../models/barber.model.js";
import Employee from "../../../models/employee.model.js";
import User from "../../../models/user.model.js";

export const getBarberSchedules = async (filters, page, limit) => {
  const { dateFrom, dateTo, barberId } = filters;
  const offset = (page - 1) * limit;

  const whereCondition = {};
  if (barberId) {
    whereCondition.barberId = barberId;
  }

  if (dateFrom || dateTo) {
    whereCondition.workDate = {};
    if (dateFrom) whereCondition.workDate[Op.gte] = dateFrom;
    if (dateTo) whereCondition.workDate[Op.lte] = dateTo;
  }

  const { count, rows } = await BarberSchedule.findAndCountAll({
    where: whereCondition,
    include: [
      {
        model: Barber,
        as: "barber",
        include: [
          {
            model: Employee, as: "employee", attributes: ["id"], include: [{ model: User, as: "user", attributes: ["id", "fullName", "phone", "avatarUrl"] }]
          },
        ],
        attributes: ["id", "averageRating"],
      },
    ],
    order: [
      ["workDate", "DESC"],
      ["startTime", "ASC"],
    ],
    limit,
    offset,
  });

  return {
    totalItems: count,
    totalPages: Math.ceil(count / limit),
    currentPage: page,
    schedules: rows,
  };
};

export const getBarberScheduleById = async (id) => {
  return await BarberSchedule.findByPk(id, {
    include: [
      {
        model: Barber,
        as: "barber",
        include: [
          {
            model: Employee, as: "employee", attributes: ["id"], include: [{ model: User, as: "user", attributes: ["id", "fullName", "phone", "avatarUrl"] }]
          },
        ],
        attributes: ["id", "averageRating"],
      },
    ],
  });
};

export const createScheduleTransaction = async (scheduleData, transaction) => {
  return await BarberSchedule.create(scheduleData, { transaction });
};

export const updateScheduleTransaction = async (schedule, updateData, transaction) => {
  return await schedule.update(updateData, { transaction });
};

export const deleteScheduleTransaction = async (schedule, transaction) => {
  return await schedule.destroy({ transaction });
};

export const bulkUpsertSchedules = async (schedules, transaction) => {
  const results = [];
  for (const schedule of schedules) {
    const existing = await BarberSchedule.findOne({
      where: {
        barberId: schedule.barberId,
        workDate: schedule.workDate
      },
      transaction
    });

    if (existing) {
      const updated = await existing.update({
        startTime: schedule.startTime || null,
        endTime: schedule.endTime || null,
        status: schedule.status
      }, { transaction });
      results.push(updated);
    } else {
      const created = await BarberSchedule.create({
        barberId: schedule.barberId,
        workDate: schedule.workDate,
        startTime: schedule.startTime || null,
        endTime: schedule.endTime || null,
        status: schedule.status
      }, { transaction });
      results.push(created);
    }
  }
  return results;
};
