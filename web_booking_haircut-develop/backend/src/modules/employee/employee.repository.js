import { Op } from "sequelize";
import { sequelize } from "../../config/database.js";
import Employee from "../../../models/employee.model.js";
import User from "../../../models/user.model.js";
import Barber from "../../../models/barber.model.js";

export const findAllEmployees = async ({ search, position, accountStatus, workingStatus, page = 1, limit = 10, sortBy = 'createdAt', sortOrder = 'DESC' }) => {
  const employeeWhere = {};
  const userWhere = {
    role: { [Op.in]: ['BARBER', 'RECEPTIONIST'] }
  };

  if (position) {
    employeeWhere.position = position;
  }

  if (workingStatus) {
    employeeWhere.status = workingStatus;
  }

  if (accountStatus) {
    userWhere.status = accountStatus;
  }

  if (search) {
    userWhere[Op.or] = [
      { fullName: { [Op.like]: `%${search}%` } },
      { email: { [Op.like]: `%${search}%` } },
      { phone: { [Op.like]: `%${search}%` } },
    ];
  }

  const offset = (page - 1) * limit;

  const { count, rows } = await Employee.findAndCountAll({
    where: employeeWhere,
    include: [
      {
        model: User,
        as: 'user',
        where: userWhere,
        attributes: { exclude: ['passwordHash'] },
      },
      {
        model: Barber,
        as: 'barber',
        required: false,
      }
    ],
    order: [
      [sortBy, sortOrder],
      ['id', sortOrder]
    ],
    limit: parseInt(limit),
    offset: parseInt(offset),
    distinct: true,
  });

  return {
    totalItems: count,
    totalPages: Math.ceil(count / limit),
    currentPage: parseInt(page),
    employees: rows,
  };
};

export const findEmployeeById = async (id) => {
  return await Employee.findOne({
    where: { id },
    include: [
      {
        model: User,
        as: 'user',
        where: {
          role: { [Op.in]: ['BARBER', 'RECEPTIONIST'] }
        },
        attributes: { exclude: ['passwordHash'] },
      },
      {
        model: Barber,
        as: 'barber',
        required: false,
      }
    ],
  });
};

export const createEmployeeTransaction = async (data) => {
  const t = await sequelize.transaction();

  try {
    const newUser = await User.create({
      fullName: data.fullName,
      email: data.email,
      phone: data.phone,
      passwordHash: data.passwordHash,
      role: data.position,
      status: 'ACTIVE',
      gender: data.gender,
      dateOfBirth: data.dateOfBirth
    }, { transaction: t });

    const newEmployee = await Employee.create({
      userId: newUser.id,
      employeeCode: data.employeeCode,
      position: data.position,
      status: data.workingStatus || 'ACTIVE',
      hireDate: data.hireDate || null,
      salary: data.salary || null,
    }, { transaction: t });

    if (data.position === 'BARBER') {
      await Barber.create({
        employeeId: newEmployee.id,
        level: data.level || 'Junior',
        description: data.description || 'Thợ cắt tóc mới',
      }, { transaction: t });
    }

    await t.commit();
    return await findEmployeeById(newEmployee.id);
  } catch (error) {
    await t.rollback();
    throw error;
  }
};

export const updateEmployeeTransaction = async (id, data) => {
  const t = await sequelize.transaction();

  try {
    const employee = await Employee.findOne({
      where: { id },
      include: [{ model: User, as: 'user', where: { role: { [Op.in]: ['BARBER', 'RECEPTIONIST'] } } }]
    });

    if (!employee) {
      await t.rollback();
      return null;
    }

    const userUpdate = {};
    if (data.fullName) userUpdate.fullName = data.fullName;
    if (data.email) userUpdate.email = data.email;
    if (data.phone) userUpdate.phone = data.phone;
    if (data.position) userUpdate.role = data.position;
    if (data.gender !== undefined) userUpdate.gender = data.gender;
    if (data.dateOfBirth !== undefined) userUpdate.dateOfBirth = data.dateOfBirth;

    if (Object.keys(userUpdate).length > 0) {
      await employee.user.update(userUpdate, { transaction: t });
    }

    const employeeUpdate = {};
    if (data.position) employeeUpdate.position = data.position;
    if (data.workingStatus) employeeUpdate.status = data.workingStatus;
    if (data.hireDate !== undefined) employeeUpdate.hireDate = data.hireDate;
    if (data.salary !== undefined) employeeUpdate.salary = data.salary;

    if (Object.keys(employeeUpdate).length > 0) {
      await employee.update(employeeUpdate, { transaction: t });
    }

    if (data.position === 'BARBER' && employee.position !== 'BARBER') {
      const existingBarber = await Barber.findOne({ where: { employeeId: employee.id } });
      if (!existingBarber) {
        await Barber.create({
          employeeId: employee.id,
          level: data.level || 'Junior',
          description: data.description || 'Thợ cắt tóc mới chuyển đổi',
        }, { transaction: t });
      }
    } else if (data.position === 'BARBER' || employee.position === 'BARBER') {
      const existingBarber = await Barber.findOne({ where: { employeeId: employee.id } });
      if (existingBarber) {
        const barberUpdate = {};
        if (data.level) barberUpdate.level = data.level;
        if (data.description !== undefined) barberUpdate.description = data.description;
        if (Object.keys(barberUpdate).length > 0) {
          await existingBarber.update(barberUpdate, { transaction: t });
        }
      }
    }

    await t.commit();
    return await findEmployeeById(id);
  } catch (error) {
    await t.rollback();
    throw error;
  }
};

export const updateEmployeeAccountStatus = async (id, status) => {
  const employee = await Employee.findOne({
    where: { id },
    include: [{ model: User, as: 'user', where: { role: { [Op.in]: ['BARBER', 'RECEPTIONIST'] } } }]
  });

  if (!employee) return null;

  await employee.user.update({ status });
  
  // Đồng bộ trạng thái Employee với trạng thái User
  const employeeStatus = status === 'ACTIVE' ? 'ACTIVE' : 'INACTIVE';
  await employee.update({ status: employeeStatus });

  return await findEmployeeById(id);
};

export const updateEmployeePassword = async (id, passwordHash) => {
  const employee = await Employee.findOne({
    where: { id },
    include: [{ model: User, as: 'user', where: { role: { [Op.in]: ['BARBER', 'RECEPTIONIST'] } } }]
  });

  if (!employee) return null;

  await employee.user.update({ passwordHash });
  return true;
};
