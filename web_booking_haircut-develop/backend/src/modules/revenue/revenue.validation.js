import Joi from "joi";

export const getRevenuesSchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(10),
  search: Joi.string().trim().allow("", null),
  paymentStatus: Joi.string().valid("SUCCESS", "REFUNDED").allow("", null),
  paymentMethod: Joi.string()
    .valid("CASH", "BANK_TRANSFER", "MOMO", "ZALOPAY")
    .allow("", null),
  startDate: Joi.date().iso().allow("", null),
  endDate: Joi.date().iso().min(Joi.ref("startDate")).allow("", null),
});

export const getStatisticsSchema = Joi.object({
  startDate: Joi.date().iso().allow("", null),
  endDate: Joi.date().iso().min(Joi.ref("startDate")).allow("", null),
  groupBy: Joi.string().valid("day", "week", "month", "year").allow("", null)
});
