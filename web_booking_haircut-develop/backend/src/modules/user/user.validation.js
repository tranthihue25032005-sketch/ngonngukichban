import Joi from "joi";

export const createCustomerSchema = Joi.object({
  fullName: Joi.string().min(2).max(100).required().messages({
    "string.base": "Họ tên phải là chuỗi ký tự",
    "string.empty": "Họ tên không được để trống",
    "string.min": "Họ tên phải có ít nhất 2 ký tự",
    "string.max": "Họ tên không được vượt quá 100 ký tự",
    "any.required": "Họ tên là bắt buộc",
  }),

  email: Joi.string().email().required().messages({
    "string.base": "Email phải là chuỗi ký tự",
    "string.empty": "Email không được để trống",
    "string.email": "Email không đúng định dạng",
    "any.required": "Email là bắt buộc",
  }),

  phone: Joi.string()
    .pattern(/^0\d{9}$/)
    .required()
    .messages({
      "string.base": "Số điện thoại phải là chuỗi ký tự",
      "string.empty": "Số điện thoại không được để trống",
      "string.pattern.base":
        "Số điện thoại không hợp lệ. Phải gồm 10 số và bắt đầu bằng số 0",
      "any.required": "Số điện thoại là bắt buộc",
    }),

  gender: Joi.string().valid("MALE", "FEMALE", "OTHER").optional().messages({
    "any.only": "Giới tính không hợp lệ",
  }),

  dateOfBirth: Joi.date().iso().max('now').optional().messages({
    "date.base": "Ngày sinh phải là định dạng ngày hợp lệ",
    "date.format": "Ngày sinh phải theo định dạng YYYY-MM-DD",
    "date.max": "Ngày sinh không được vượt quá ngày hiện tại",
  }),
});

export const updateCustomerSchema = Joi.object({
  fullName: Joi.string().min(2).max(100).optional().messages({
    "string.base": "Họ tên phải là chuỗi ký tự",
    "string.empty": "Họ tên không được để trống",
    "string.min": "Họ tên phải có ít nhất 2 ký tự",
    "string.max": "Họ tên không được vượt quá 100 ký tự",
  }),

  email: Joi.string().email().optional().messages({
    "string.base": "Email phải là chuỗi ký tự",
    "string.empty": "Email không được để trống",
    "string.email": "Email không đúng định dạng",
  }),

  phone: Joi.string()
    .pattern(/^0\d{9}$/)
    .optional()
    .messages({
      "string.base": "Số điện thoại phải là chuỗi ký tự",
      "string.empty": "Số điện thoại không được để trống",
      "string.pattern.base":
        "Số điện thoại không hợp lệ. Phải gồm 10 số và bắt đầu bằng số 0",
    }),

  status: Joi.string().valid("ACTIVE", "INACTIVE", "BLOCKED").optional().messages({
      "any.only": "Trạng thái không hợp lệ",
  }),

  gender: Joi.string().valid("MALE", "FEMALE", "OTHER").optional().allow(null, "").messages({
    "any.only": "Giới tính không hợp lệ",
  }),

  dateOfBirth: Joi.date().iso().max('now').optional().allow(null, "").messages({
    "date.base": "Ngày sinh phải là định dạng ngày hợp lệ",
    "date.format": "Ngày sinh phải theo định dạng YYYY-MM-DD",
    "date.max": "Ngày sinh không được vượt quá ngày hiện tại",
  }),
});

export const updateStatusSchema = Joi.object({
  status: Joi.string().valid("ACTIVE", "BLOCKED").required().messages({
    "any.only": "Trạng thái chỉ được phép là ACTIVE hoặc BLOCKED",
    "any.required": "Trạng thái là bắt buộc"
  })
});
