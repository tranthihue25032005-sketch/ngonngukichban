import Joi from "joi";

export const registerSchema = Joi.object({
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

  password: Joi.string().min(6).required().messages({
    "string.base": "Mật khẩu phải là chuỗi ký tự",
    "string.empty": "Mật khẩu không được để trống",
    "string.min": "Mật khẩu phải có ít nhất 6 ký tự",
    "any.required": "Mật khẩu là bắt buộc",
  }),


});

export const loginSchema = Joi.object({
  emailOrPhone: Joi.string().required().messages({
    "string.base": "Email hoặc số điện thoại phải là chuỗi ký tự",
    "string.empty": "Email hoặc số điện thoại không được để trống",
    "any.required": "Email hoặc số điện thoại là bắt buộc",
  }),

  password: Joi.string().min(6).required().messages({
    "string.base": "Mật khẩu phải là chuỗi ký tự",
    "string.empty": "Mật khẩu không được để trống",
    "string.min": "Mật khẩu phải có ít nhất 6 ký tự",
    "any.required": "Mật khẩu là bắt buộc",
  }),
});

export const updateProfileSchema = Joi.object({
  fullName: Joi.string().min(2).max(100).optional(),
  phone: Joi.string().pattern(/^0\d{9}$/).optional(),
  avatarUrl: Joi.string().allow("", null).optional(),
  gender: Joi.string().allow("", null).optional(),
  dateOfBirth: Joi.date().iso().allow("", null).optional(),
}).unknown(true);

export const changePasswordSchema = Joi.object({
  oldPassword: Joi.string().optional(),
  newPassword: Joi.string().min(6).optional(),
}).unknown(true);

