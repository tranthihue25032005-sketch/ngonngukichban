import Joi from "joi";

export const createHairstyleImageSchema = Joi.object({
  hairstyleId: Joi.number().integer().positive().required().messages({
    "number.base": "ID kiểu tóc phải là một số nguyên",
    "number.integer": "ID kiểu tóc phải là một số nguyên",
    "number.positive": "ID kiểu tóc không hợp lệ",
    "any.required": "ID kiểu tóc là bắt buộc",
  }),

  imageUrl: Joi.string().uri().required().messages({
    "string.base": "Đường dẫn ảnh phải là chuỗi ký tự",
    "string.empty": "Đường dẫn ảnh không được để trống",
    "string.uri": "Đường dẫn ảnh không đúng định dạng URL",
    "any.required": "Đường dẫn ảnh là bắt buộc",
  }),

  overlayPngUrl: Joi.string().uri().allow("", null).optional().messages({
    "string.base": "Đường dẫn ảnh overlay phải là chuỗi ký tự",
    "string.uri": "Đường dẫn ảnh overlay không đúng định dạng URL",
  }),

  displayOrder: Joi.number().integer().min(0).allow(null).optional().messages({
    "number.base": "Thứ tự hiển thị phải là một số",
    "number.integer": "Thứ tự hiển thị phải là số nguyên",
    "number.min": "Thứ tự hiển thị không được nhỏ hơn 0",
  }),
});

export const updateHairstyleImageSchema = Joi.object({
  hairstyleId: Joi.number().integer().positive().optional().messages({
    "number.base": "ID kiểu tóc phải là một số",
    "number.integer": "ID kiểu tóc phải là số nguyên",
  }),

  imageUrl: Joi.string().uri().optional().messages({
    "string.base": "Đường dẫn ảnh phải là chuỗi ký tự",
    "string.empty": "Đường dẫn ảnh không được để trống",
    "string.uri": "Đường dẫn ảnh không đúng định dạng URL",
  }),

  overlayPngUrl: Joi.string().uri().allow("", null).optional(),

  displayOrder: Joi.number().integer().min(0).allow(null).optional(),
});
