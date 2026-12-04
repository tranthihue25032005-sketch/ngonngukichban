import Joi from "joi";

export const createHairstyleFavoriteSchema = Joi.object({
  customerId: Joi.number().integer().positive().required().messages({
    "number.base": "ID khách hàng phải là một số nguyên",
    "number.integer": "ID khách hàng phải là một số nguyên",
    "number.positive": "ID khách hàng không hợp lệ",
    "any.required": "ID khách hàng là bắt buộc",
  }),

  hairstyleId: Joi.number().integer().positive().required().messages({
    "number.base": "ID kiểu tóc phải là một số nguyên",
    "number.integer": "ID kiểu tóc phải là một số nguyên",
    "number.positive": "ID kiểu tóc không hợp lệ",
    "any.required": "ID kiểu tóc là bắt buộc",
  }),
});
