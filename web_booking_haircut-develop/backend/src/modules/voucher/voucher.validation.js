import Joi from "joi";

export const getVouchersSchema = Joi.object({
  page: Joi.number().integer().min(1).optional().default(1),
  limit: Joi.number().integer().min(1).max(100).optional().default(10),
  search: Joi.string().trim().allow("").optional(), // Tìm theo code hoặc name
  status: Joi.string().valid("ACTIVE", "INACTIVE", "EXPIRED").optional(),
  discountType: Joi.string().valid("PERCENT", "FIXED").optional(),
  sortBy: Joi.string().valid("created_at", "startDate", "endDate", "discountValue", "usedCount").optional().default("created_at"),
  sortOrder: Joi.string().valid("ASC", "DESC").optional().default("DESC"),
});

export const createVoucherSchema = Joi.object({
  code: Joi.string().trim().uppercase().min(3).max(50).required().messages({
    "string.base": "Mã voucher phải là chuỗi ký tự",
    "string.empty": "Mã voucher không được để trống",
    "string.min": "Mã voucher phải có ít nhất {#limit} ký tự",
    "string.max": "Mã voucher không được vượt quá {#limit} ký tự",
    "any.required": "Vui lòng nhập mã voucher",
  }),

  name: Joi.string().trim().max(100).allow(null, "").optional().messages({
    "string.max": "Tên voucher không được vượt quá {#limit} ký tự",
  }),

  description: Joi.string().trim().allow(null, "").optional(),

  discountType: Joi.string().valid("PERCENT", "FIXED").required().messages({
    "any.only": "Loại giảm giá chỉ chấp nhận PERCENT hoặc FIXED",
    "any.required": "Vui lòng chọn loại giảm giá",
  }),

  discountValue: Joi.number().positive().required().messages({
    "number.base": "Giá trị giảm phải là số",
    "number.positive": "Giá trị giảm phải lớn hơn 0",
    "any.required": "Vui lòng nhập giá trị giảm",
  }),

  maxDiscountAmount: Joi.number().positive().allow(null).optional().messages({
    "number.base": "Số tiền giảm tối đa phải là số",
    "number.positive": "Số tiền giảm tối đa phải lớn hơn 0",
  }),

  minOrderAmount: Joi.number().min(0).optional().default(0).messages({
    "number.base": "Giá trị đơn hàng tối thiểu phải là số",
    "number.min": "Giá trị đơn hàng tối thiểu không được âm",
  }),

  quantity: Joi.number().integer().positive().allow(null).optional().messages({
    "number.base": "Số lượng phải là số",
    "number.integer": "Số lượng phải là số nguyên",
    "number.positive": "Số lượng phải lớn hơn 0",
  }),

  startDate: Joi.date().iso().optional().messages({
    "date.format": "Ngày bắt đầu không đúng định dạng",
  }),

  endDate: Joi.date().iso().min(Joi.ref("startDate")).optional().messages({
    "date.format": "Ngày kết thúc không đúng định dạng",
    "date.min": "Ngày kết thúc phải lớn hơn hoặc bằng ngày bắt đầu",
  }),
}).custom((value, helpers) => {
  if (value.discountType === "PERCENT") {
    if (value.discountValue > 100) {
      return helpers.message("Giá trị giảm theo phần trăm không được vượt quá 100%");
    }
    if (!value.maxDiscountAmount) {
      return helpers.message("Bắt buộc phải nhập số tiền giảm tối đa (maxDiscountAmount) khi chọn loại PERCENT");
    }
  }
  return value;
});

export const updateVoucherSchema = Joi.object({
  name: Joi.string().trim().max(100).allow(null, "").optional().messages({
    "string.max": "Tên voucher không được vượt quá {#limit} ký tự",
  }),

  description: Joi.string().trim().allow(null, "").optional(),

  discountType: Joi.string().valid("PERCENT", "FIXED").optional().messages({
    "any.only": "Loại giảm giá chỉ chấp nhận PERCENT hoặc FIXED",
  }),

  discountValue: Joi.number().positive().optional().messages({
    "number.base": "Giá trị giảm phải là số",
    "number.positive": "Giá trị giảm phải lớn hơn 0",
  }),

  maxDiscountAmount: Joi.number().positive().allow(null).optional().messages({
    "number.base": "Số tiền giảm tối đa phải là số",
    "number.positive": "Số tiền giảm tối đa phải lớn hơn 0",
  }),

  minOrderAmount: Joi.number().min(0).optional().messages({
    "number.base": "Giá trị đơn hàng tối thiểu phải là số",
    "number.min": "Giá trị đơn hàng tối thiểu không được âm",
  }),

  quantity: Joi.number().integer().positive().allow(null).optional().messages({
    "number.base": "Số lượng phải là số",
    "number.integer": "Số lượng phải là số nguyên",
    "number.positive": "Số lượng phải lớn hơn 0",
  }),

  startDate: Joi.date().iso().optional().messages({
    "date.format": "Ngày bắt đầu không đúng định dạng",
  }),

  endDate: Joi.date().iso().min(Joi.ref("startDate")).optional().messages({
    "date.format": "Ngày kết thúc không đúng định dạng",
    "date.min": "Ngày kết thúc phải lớn hơn hoặc bằng ngày bắt đầu",
  }),
}).custom((value, helpers) => {
  // Không cho phép sửa Code
  if (value.code !== undefined) {
    return helpers.message("Không được phép cập nhật mã Voucher (code)");
  }

  // Nếu cập nhật discountType hoặc discountValue, validate rule PERCENT
  if (value.discountType === "PERCENT") {
    if (value.discountValue && value.discountValue > 100) {
      return helpers.message("Giá trị giảm theo phần trăm không được vượt quá 100%");
    }
    // Nếu chuyển sang PERCENT mà không gửi maxDiscountAmount lên thì controller sẽ phải check với DB sau
  }
  return value;
});

export const updateVoucherStatusSchema = Joi.object({
  status: Joi.string().valid("ACTIVE", "INACTIVE", "EXPIRED").required().messages({
    "any.only": "Trạng thái chỉ chấp nhận ACTIVE, INACTIVE, hoặc EXPIRED",
    "any.required": "Vui lòng truyền trạng thái mới",
  }),
});

export const applyVoucherSchema = Joi.object({
  voucherCode: Joi.string().trim().uppercase().required().messages({
    "string.empty": "Vui lòng nhập mã Voucher",
    "any.required": "Mã Voucher là bắt buộc",
  }),
  serviceIds: Joi.array().items(Joi.number().integer().positive()).min(1).required().messages({
    "array.base": "Danh sách dịch vụ phải là mảng",
    "array.min": "Vui lòng chọn ít nhất 1 dịch vụ",
    "any.required": "Danh sách dịch vụ là bắt buộc",
  }),
});
