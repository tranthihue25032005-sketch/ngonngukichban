import Joi from "joi";

export const createNotificationSchema = Joi.object({
  userId: Joi.number().integer().positive().required().messages({
    "number.base": "ID người dùng phải là số nguyên",
    "number.positive": "ID người dùng phải là số dương",
    "any.required": "Thiếu ID người dùng (userId)",
  }),

  title: Joi.string().max(255).allow(null, "").messages({
    "string.base": "Tiêu đề thông báo phải là chuỗi",
    "string.max": "Tiêu đề không được vượt quá 255 ký tự",
  }),

  content: Joi.string().allow(null, "").messages({
    "string.base": "Nội dung thông báo phải là chuỗi",
  }),

  notificationType: Joi.string()
    .valid("BOOKING", "PAYMENT", "REVIEW", "SYSTEM")
    .required()
    .messages({
      "any.only":
        "Loại thông báo không hợp lệ. Chỉ chấp nhận: BOOKING, PAYMENT, REVIEW, SYSTEM",
      "any.required": "Thiếu loại thông báo (notificationType)",
    }),

  referenceId: Joi.number().integer().positive().allow(null).messages({
    "number.base": "ID tham chiếu (referenceId) phải là số",
  }),

  redirectUrl: Joi.string().max(255).allow(null, "").messages({
    "string.base": "URL chuyển hướng phải là chuỗi",
    "string.max": "URL chuyển hướng không được vượt quá 255 ký tự",
  }),
});

// export const getNotificationSchema = Joi.object({
//   page: Joi.number().integer().min(1).optional().messages({
//     "number.min": "Trang (page) phải lớn hơn hoặc bằng 1",
//   }),

//   limit: Joi.number().integer().min(1).max(100).optional().messages({
//     "number.min": "Giới hạn (limit) phải lớn hơn hoặc bằng 1",
//     "number.max": "Giới hạn (limit) không được vượt quá 100",
//   }),
// });
