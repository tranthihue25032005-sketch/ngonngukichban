import Joi from "joi";
import { PAYMENT_METHOD } from "../../lib/constants.js";

// Chỉ cho phép từ hôm nay đến +14 ngày
const bookingDateValidator = (value, helpers) => {
  const selectedDate = new Date(value);
  selectedDate.setHours(0, 0, 0, 0);

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const maxDate = new Date();
  maxDate.setDate(today.getDate() + 14);
  maxDate.setHours(0, 0, 0, 0);

  if (selectedDate < today) {
    return helpers.message("Không thể đặt lịch cho ngày trong quá khứ");
  }

  if (selectedDate > maxDate) {
    return helpers.message("Chỉ được phép đặt lịch trước tối đa 14 ngày");
  }

  return value;
};

export const getAvailableSlotsSchema = Joi.object({
  barberId: Joi.number().integer().positive().allow(null).optional().messages({
    "number.base": "ID thợ cắt tóc phải là số",
    "number.integer": "ID thợ cắt tóc phải là số nguyên",
    "number.positive": "ID thợ cắt tóc không hợp lệ",
  }),

  date: Joi.string().pattern(/^\d{4}-\d{2}-\d{2}$/).required().custom(bookingDateValidator).messages({
    "string.base": "Ngày đặt lịch phải là chuỗi định dạng YYYY-MM-DD",
    "string.empty": "Ngày đặt lịch không được để trống",
    "string.pattern.base": "Ngày đặt lịch không đúng định dạng YYYY-MM-DD",
    "any.required": "Vui lòng chọn ngày đặt lịch",
  }),

  duration: Joi.number().integer().min(0).max(480).required().messages({
    "number.base": "Tổng thời gian dịch vụ phải là số",
    "number.integer": "Tổng thời gian dịch vụ phải là số nguyên",
    "number.min": "Thời lượng tối thiểu phải từ 0 phút",
    "number.max": "Thời lượng vượt quá mức tối đa trong ngày",
    "any.required": "Vui lòng truyền tổng thời gian dịch vụ",
  }),
});

export const createBookingSchema = Joi.object({
  serviceIds: Joi.array().items(Joi.number().integer().positive()).min(1).required().messages({
    "array.base": "Danh sách dịch vụ phải là một mảng",
    "array.min": "Vui lòng chọn ít nhất 1 dịch vụ",
    "any.required": "Danh sách dịch vụ là bắt buộc",
  }),

  barberId: Joi.number().integer().positive().allow(null).optional().messages({
    "number.base": "ID thợ cắt tóc phải là số",
    "number.integer": "ID thợ cắt tóc phải là số nguyên",
    "number.positive": "ID thợ cắt tóc không hợp lệ",
  }),

  bookingDate: Joi.string().pattern(/^\d{4}-\d{2}-\d{2}$/).required().custom(bookingDateValidator).messages({
    "string.base": "Ngày đặt lịch phải là chuỗi định dạng YYYY-MM-DD",
    "string.empty": "Ngày đặt lịch không được để trống",
    "string.pattern.base": "Ngày đặt lịch không đúng định dạng YYYY-MM-DD",
    "any.required": "Vui lòng chọn ngày đặt lịch",
  }),

  startTime: Joi.string().pattern(/^([01]\d|2[0-3]):([0-5]\d)(:[0-5]\d)?$/).required().messages({
    "string.base": "Giờ bắt đầu phải là chuỗi ký tự",
    "string.empty": "Giờ bắt đầu không được để trống",
    "string.pattern.base": "Giờ bắt đầu phải theo chuẩn HH:mm hoặc HH:mm:ss",
    "any.required": "Vui lòng chọn giờ bắt đầu",
  }),

  paymentMethod: Joi.string().valid(...Object.values(PAYMENT_METHOD)).optional().default(PAYMENT_METHOD.VNPAY).messages({
    "string.base": "Phương thức thanh toán phải là chuỗi ký tự",
    "any.only": `Phương thức thanh toán không hợp lệ. Chỉ chấp nhận: ${Object.values(PAYMENT_METHOD).join(", ")}`,
  }),

  voucherId: Joi.number().integer().positive().allow(null).optional().messages({
    "number.base": "ID voucher phải là số",
    "number.integer": "ID voucher phải là số nguyên",
    "number.positive": "ID voucher không hợp lệ",
  }),

  customerName: Joi.string().trim().min(2).max(100).optional().messages({
    "string.base": "Tên khách hàng phải là chuỗi ký tự",
    "string.empty": "Vui lòng nhập tên khách hàng",
    "string.min": "Tên khách hàng tối thiểu 2 ký tự",
    "string.max": "Tên khách hàng tối đa 100 ký tự",
  }),
  
  customerPhone: Joi.string().trim().pattern(/^0\d{9}$/).optional().messages({
    "string.base": "Số điện thoại phải là chuỗi ký tự",
    "string.empty": "Vui lòng nhập số điện thoại",
    "string.pattern.base": "Số điện thoại không hợp lệ",
  }),

  note: Joi.string().trim().max(250).allow(null, "").optional().messages({
    "string.base": "Ghi chú phải là chuỗi ký tự",
    "string.max": "Ghi chú không được vượt quá 250 ký tự",
  }),

  // OTP xác thực cho thanh toán Ví
  walletOtp: Joi.string().length(6).pattern(/^\d{6}$/).optional().messages({
    "string.length": "Mã OTP phải đúng 6 chữ số",
    "string.pattern.base": "Mã OTP chỉ gồm các chữ số",
  }),
});

export const cancelBookingSchema = Joi.object({
  reason: Joi.string().trim().max(250).allow(null, "").optional().messages({
    "string.base": "Lý do hủy phải là chuỗi ký tự",
    "string.max": "Lý do hủy tối đa 250 ký tự",
  }),
});

export const addServiceToBookingSchema = Joi.object({
  serviceIds: Joi.array().items(Joi.number().integer().positive()).min(1).required().messages({
    "array.base": "Danh sách dịch vụ phải là một mảng",
    "array.min": "Vui lòng chọn ít nhất 1 dịch vụ",
    "any.required": "Danh sách dịch vụ là bắt buộc",
  }),
});

export const reassignBarberSchema = Joi.object({
  barberId: Joi.number().integer().positive().required().messages({
    "number.base": "ID thợ cắt tóc phải là số",
    "number.integer": "ID thợ cắt tóc phải là số nguyên",
    "number.positive": "ID thợ cắt tóc không hợp lệ",
    "any.required": "Vui lòng chọn thợ mới",
  }),
  reason: Joi.string().trim().max(250).allow(null, "").optional().messages({
    "string.base": "Lý do đổi thợ phải là chuỗi ký tự",
    "string.max": "Lý do đổi thợ tối đa 250 ký tự",
  }),
});

export const rescheduleBookingSchema = Joi.object({
  newDate: Joi.string().pattern(/^\d{4}-\d{2}-\d{2}$/).required().custom(bookingDateValidator).messages({
    "string.base": "Ngày mới phải là chuỗi định dạng YYYY-MM-DD",
    "string.empty": "Ngày mới không được để trống",
    "string.pattern.base": "Ngày mới không đúng định dạng YYYY-MM-DD",
    "any.required": "Vui lòng chọn ngày mới để đổi lịch",
  }),
  newStartTime: Joi.string().pattern(/^([01]\d|2[0-3]):([0-5]\d)$/).required().messages({
    "string.base": "Giờ bắt đầu mới phải là chuỗi định dạng HH:mm",
    "string.pattern.base": "Giờ bắt đầu mới không đúng định dạng HH:mm",
    "any.required": "Vui lòng chọn giờ bắt đầu mới",
  }),
  barberId: Joi.number().integer().positive().optional().messages({
    "number.base": "ID thợ cắt tóc phải là số",
    "number.integer": "ID thợ cắt tóc phải là số nguyên",
    "number.positive": "ID thợ cắt tóc không hợp lệ",
  }),
});

export const removeServiceFromBookingSchema = Joi.object({
  serviceId: Joi.number().integer().positive().required().messages({
    "number.base": "ID dịch vụ phải là số",
    "number.integer": "ID dịch vụ phải là số nguyên",
    "number.positive": "ID dịch vụ không hợp lệ",
    "any.required": "Vui lòng cung cấp ID dịch vụ cần xóa",
  }),
});

export const updateBookingInfoSchema = Joi.object({
  customerName: Joi.string().trim().max(100).optional().messages({
    "string.base": "Tên khách hàng phải là chuỗi ký tự",
    "string.max": "Tên khách hàng tối đa 100 ký tự",
  }),
  customerPhone: Joi.string().pattern(/^0\d{9}$/).optional().messages({
    "string.base": "Số điện thoại phải là chuỗi ký tự",
    "string.pattern.base": "Số điện thoại không hợp lệ (từ 10 đến 15 số)",
  }),
  note: Joi.string().trim().max(500).allow(null, "").optional().messages({
    "string.base": "Ghi chú phải là chuỗi ký tự",
    "string.max": "Ghi chú tối đa 500 ký tự",
  }),
  voucherId: Joi.number().integer().positive().allow(null).optional().messages({
    "number.base": "ID voucher không hợp lệ",
  }),
}).min(1).messages({
  "object.min": "Vui lòng cung cấp ít nhất một thông tin cần cập nhật (Tên, SĐT, Ghi chú)"
});

// Validation cho API Get Bookings (Lọc và Tìm kiếm)
export const getBookingsSchema = Joi.object({
  page: Joi.number().integer().min(1).optional(),
  limit: Joi.number().integer().min(1).max(100).optional(),
  search: Joi.string().trim().allow("").optional(),
  barberId: Joi.number().integer().positive().optional(),
  status: Joi.string().optional(), 
  paymentStatus: Joi.string().optional(), // allow comma-separated string
  paymentMethod: Joi.string().valid("CASH", "BANK_TRANSFER", "VNPAY").optional(),
  dateFrom: Joi.date().iso().optional(),
  dateTo: Joi.date().iso().min(Joi.ref('dateFrom')).optional(),
  createdFrom: Joi.date().iso().optional(),
  createdTo: Joi.date().iso().min(Joi.ref('createdFrom')).optional(),
  sortBy: Joi.string().valid("createdAt", "bookingDate", "totalAmount").optional(),
  sortOrder: Joi.string().valid("ASC", "DESC", "asc", "desc").optional()
});

export const getBookingMetricsSchema = Joi.object({
  date: Joi.date().iso().optional().messages({
    "date.base": "Ngày không hợp lệ",
    "date.format": "Ngày phải theo định dạng ISO (YYYY-MM-DD)"
  })
});

// force nodemon restart
