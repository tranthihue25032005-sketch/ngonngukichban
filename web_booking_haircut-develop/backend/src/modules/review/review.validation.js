import Joi from "joi";

export const createReviewSchema = Joi.object({
  bookingId: Joi.number().integer().positive().required().messages({
    "number.base": "ID lịch đặt phải là số",
    "any.required": "Thiếu ID lịch đặt",
  }),

  customerId: Joi.number().integer().positive().required().messages({
    "number.base": "ID khách hàng phải là số",
    "any.required": "Thiếu ID khách hàng",
  }),

  barberId: Joi.number().integer().positive().required().messages({
    "number.base": "ID thợ cắt tóc phải là số",
    "any.required": "Thiếu ID thợ cắt tóc",
  }),

  barberRating: Joi.number().integer().min(1).max(5).required().messages({
    "number.min": "Đánh giá thấp nhất là 1 sao",
    "number.max": "Đánh giá cao nhất là 5 sao",
    "any.required": "Vui lòng chọn số sao đánh giá thợ",
  }),

  comment: Joi.string().allow(null, "").messages({
    "string.base": "Bình luận phải là chuỗi văn bản",
  }),

  imageUrl: Joi.string().allow(null, "").messages({
    "string.base": "Đường dẫn ảnh phải là chuỗi văn bản",
  }),

  serviceReviews: Joi.array().items(
    Joi.object({
      bookingServiceId: Joi.number().integer().positive().required().messages({
        "any.required": "Thiếu ID dịch vụ",
      }),
      rating: Joi.number().integer().min(1).max(5).required().messages({
        "number.min": "Đánh giá dịch vụ thấp nhất là 1 sao",
        "number.max": "Đánh giá dịch vụ cao nhất là 5 sao",
      }),
    }),
  ).optional(),
});

export const updateReviewSchema = Joi.object({
  status: Joi.string()
    .valid("PENDING", "APPROVED", "REJECTED")
    .required()
    .messages({
      "any.only": "Trạng thái chỉ được phép là PENDING, APPROVED hoặc REJECTED",
      "any.required": "Thiếu trạng thái cần cập nhật",
    }),
});
