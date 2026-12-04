import Joi from "joi";

export const getInvoicesSchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(10),
  search: Joi.string().trim().allow("", null),
  paymentStatus: Joi.string().valid("UNPAID", "WAITING_DEPOSIT", "DEPOSITED", "PARTIAL", "CUSTOMER_NOT_PAID", "PAID", "REFUNDING", "REFUNDED").allow("", null),
  paymentMethod: Joi.string().valid("CASH", "BANK_TRANSFER", "MOMO", "ZALOPAY").allow("", null),
  startDate: Joi.date().iso().allow("", null),
  endDate: Joi.date().iso().min(Joi.ref("startDate")).allow("", null).messages({
    "date.min": "Ngày kết thúc không được nhỏ hơn ngày bắt đầu",
  }),
});
