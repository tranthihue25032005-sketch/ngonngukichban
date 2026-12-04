import { Op } from "sequelize";
import User from "../../../models/user.model.js";

export const findAllCustomers = async ({ search, status, page = 1, limit = 10, sortBy = 'createdAt', sortOrder = 'DESC' }) => {
  const where = { role: 'CUSTOMER' };

  if (status) {
    where.status = status;
  }

  if (search) {
    where[Op.or] = [
      { fullName: { [Op.like]: `%${search}%` } },
      { email: { [Op.like]: `%${search}%` } },
      { phone: { [Op.like]: `%${search}%` } },
    ];
  }

  const offset = (page - 1) * limit;

  const { count, rows } = await User.findAndCountAll({
    where,
    order: [[sortBy, sortOrder]],
    limit: parseInt(limit),
    offset: parseInt(offset),
    attributes: { exclude: ['passwordHash'] },
  });

  return {
    totalItems: count,
    totalPages: Math.ceil(count / limit),
    currentPage: parseInt(page),
    customers: rows,
  };
};

export const findCustomerById = async (id) => {
  return await User.findOne({
    where: { id, role: 'CUSTOMER' },
    attributes: { exclude: ['passwordHash'] },
  });
};

export const checkEmailPhoneExist = async (email, phone, excludeId = null) => {
  if (email) {
    const whereEmail = { email };
    if (excludeId) whereEmail.id = { [Op.ne]: excludeId };
    const existingEmail = await User.findOne({ where: whereEmail });
    if (existingEmail) return { exists: true, field: 'email' };
  }

  if (phone) {
    const wherePhone = { phone };
    if (excludeId) wherePhone.id = { [Op.ne]: excludeId };
    const existingPhone = await User.findOne({ where: wherePhone });
    if (existingPhone) return { exists: true, field: 'phone' };
  }

  return { exists: false };
};

export const createCustomer = async (data) => {
  return await User.create({
    ...data,
    role: 'CUSTOMER',
    status: 'ACTIVE'
  });
};

export const updateCustomer = async (id, data) => {
  const { role, passwordHash, ...updateData } = data;
  
  const customer = await User.findOne({ where: { id, role: 'CUSTOMER' } });
  if (!customer) return null;

  return await customer.update(updateData);
};

export const updateCustomerStatus = async (id, status) => {
  const customer = await User.findOne({ where: { id, role: 'CUSTOMER' } });
  if (!customer) return null;

  return await customer.update({ status });
};

export const updateCustomerPassword = async (id, passwordHash) => {
  const customer = await User.findOne({ where: { id, role: 'CUSTOMER' } });
  if (!customer) return null;

  return await customer.update({ passwordHash });
};
