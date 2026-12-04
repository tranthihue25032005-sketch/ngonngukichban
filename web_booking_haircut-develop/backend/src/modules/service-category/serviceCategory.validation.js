import Joi from "joi";

export const createServiceCategorySchema = Joi.object({
  name: Joi.string().max(100).required().messages({
    "string.base": "Tên danh mục phải là chuỗi ký tự",
    "string.max": "Tên danh mục không được vượt quá 100 ký tự",
    "any.required": "Tên danh mục là bắt buộc",
    "string.empty": "Tên danh mục không được để trống",
  }),

  description: Joi.string().allow("", null).optional().messages({
    "string.base": "Mô tả phải là chuỗi ký tự",
  }),
});

export const updateServiceCategorySchema = Joi.object({
  name: Joi.string().max(100).optional().messages({
    "string.base": "Tên danh mục phải là chuỗi ký tự",
    "string.max": "Tên danh mục không được vượt quá 100 ký tự",
    "string.empty": "Tên danh mục không được để trống",
  }),

  description: Joi.string().allow("", null).optional().messages({
    "string.base": "Mô tả phải là chuỗi ký tự",
  }),
});
