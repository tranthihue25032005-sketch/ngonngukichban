import Joi from "joi";

export const createEmployeeSchema = Joi.object({
  employeeCode: Joi.string().required().messages({
    "string.base": "Mã nhân viên phải là chuỗi ký tự",
    "string.empty": "Mã nhân viên không được để trống",
    "any.required": "Mã nhân viên là bắt buộc",
  }),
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
      "string.pattern.base": "Số điện thoại không hợp lệ. Phải gồm 10 số và bắt đầu bằng số 0",
      "any.required": "Số điện thoại là bắt buộc",
    }),
    
  password: Joi.string().min(6).required().messages({
    "string.base": "Mật khẩu phải là chuỗi ký tự",
    "string.empty": "Mật khẩu không được để trống",
    "string.min": "Mật khẩu phải có ít nhất 6 ký tự",
    "any.required": "Mật khẩu là bắt buộc",
  }),

  position: Joi.string().valid("BARBER", "RECEPTIONIST").required().messages({
    "any.only": "Chức vụ chỉ được phép là BARBER hoặc RECEPTIONIST",
    "any.required": "Chức vụ là bắt buộc"
  }),

  workingStatus: Joi.string().valid("ACTIVE", "INACTIVE").optional().messages({
      "any.only": "Trạng thái làm việc không hợp lệ",
  }),
  hireDate: Joi.date().iso().optional().allow(null),
  salary: Joi.number().optional().allow(null),
  level: Joi.string().optional().allow(null),
  description: Joi.string().optional().allow("", null),

  gender: Joi.string().valid("MALE", "FEMALE", "OTHER").optional().messages({
    "any.only": "Giới tính không hợp lệ",
  }),

  dateOfBirth: Joi.date().iso().max('now').optional().messages({
    "date.base": "Ngày sinh phải là định dạng ngày hợp lệ",
    "date.format": "Ngày sinh phải theo định dạng YYYY-MM-DD",
    "date.max": "Ngày sinh không được vượt quá ngày hiện tại",
  }),
});

export const updateEmployeeSchema = Joi.object({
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
      "string.pattern.base": "Số điện thoại không hợp lệ. Phải gồm 10 số và bắt đầu bằng số 0",
    }),
    
  position: Joi.string().valid("BARBER", "RECEPTIONIST").optional().messages({
    "any.only": "Chức vụ chỉ được phép là BARBER hoặc RECEPTIONIST",
  }),

  workingStatus: Joi.string().valid("ACTIVE", "INACTIVE").optional().messages({
      "any.only": "Trạng thái làm việc không hợp lệ",
  }),
  hireDate: Joi.date().iso().optional().allow(null, ""),
  salary: Joi.number().optional().allow(null, ""),
  level: Joi.string().optional().allow(null, ""),
  description: Joi.string().optional().allow("", null),

  gender: Joi.string().valid("MALE", "FEMALE", "OTHER").optional().allow(null, "").messages({
    "any.only": "Giới tính không hợp lệ",
  }),

  dateOfBirth: Joi.date().iso().max('now').optional().allow(null, "").messages({
    "date.base": "Ngày sinh phải là định dạng ngày hợp lệ",
    "date.format": "Ngày sinh phải theo định dạng YYYY-MM-DD",
    "date.max": "Ngày sinh không được vượt quá ngày hiện tại",
  }),
});

export const updateAccountStatusSchema = Joi.object({
  status: Joi.string().valid("ACTIVE", "BLOCKED").required().messages({
    "any.only": "Trạng thái tài khoản chỉ được phép là ACTIVE hoặc BLOCKED",
    "any.required": "Trạng thái tài khoản là bắt buộc"
  })
});
