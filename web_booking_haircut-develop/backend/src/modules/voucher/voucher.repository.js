import { Op } from "sequelize";
import Voucher from "../../../models/voucher.model.js";
import { sequelize } from "../../config/database.js";

export const getVouchers = async (filters, pagination, sort) => {
  const { search, status, discountType } = filters;
  const { limit, offset } = pagination;
  const { sortBy, sortOrder } = sort;

  const whereCondition = {};

  if (status) {
    whereCondition.status = status;
  }

  if (discountType) {
    whereCondition.discountType = discountType;
  }

  if (search) {
    whereCondition[Op.or] = [
      { code: { [Op.like]: `%${search}%` } },
      { name: { [Op.like]: `%${search}%` } },
    ];
  }

  const { count, rows } = await Voucher.findAndCountAll({
    where: whereCondition,
    limit,
    offset,
    order: [[sortBy, sortOrder]],
  });

  return {
    totalItems: count,
    vouchers: rows,
  };
};

export const getVoucherById = async (id) => {
  return await Voucher.findByPk(id);
};

export const getVoucherByCode = async (code) => {
  return await Voucher.findOne({ where: { code } });
};

export const getAvailableVouchers = async () => {
  const now = new Date();

  return await Voucher.findAll({
    where: {
      status: "ACTIVE",
      [Op.and]: [
        {
          [Op.or]: [{ startDate: null }, { startDate: { [Op.lte]: now } }],
        },
        {
          [Op.or]: [{ endDate: null }, { endDate: { [Op.gte]: now } }],
        },
        {
          [Op.or]: [{ quantity: null }, { usedCount: { [Op.lt]: sequelize.col("quantity") } }],
        },
      ],
    },
    order: [["created_at", "DESC"]],
  });
};

export const createVoucherTransaction = async (data, transaction) => {
  return await Voucher.create(data, { transaction });
};

export const updateVoucherTransaction = async (voucher, data, transaction) => {
  return await voucher.update(data, { transaction });
};
