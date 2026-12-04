import Joi from "joi";

export const createHairstyleSchema = Joi.object({
  name: Joi.string().max(100).required().messages({
    "string.base": "Tên kiểu tóc phải là chuỗi ký tự",
    "string.empty": "Tên kiểu tóc không được để trống",
    "string.max": "Tên kiểu tóc không được vượt quá 100 ký tự",
    "any.required": "Tên kiểu tóc là bắt buộc",
  }),

  description: Joi.string().allow("", null).optional().messages({
    "string.base": "Mô tả phải là chuỗi ký tự",
  }),

  faceShape: Joi.string()
    .valid("OVAL", "ROUND", "SQUARE", "HEART", "DIAMOND", "LONG")
    .optional()
    .messages({
      "string.base": "Kiểu khuôn mặt phải là chuỗi ký tự",
      "any.only":
        "Kiểu khuôn mặt không hợp lệ. Chỉ chấp nhận: OVAL, ROUND, SQUARE, HEART, DIAMOND hoặc LONG",
    }),

  recommendedAgeGroup: Joi.string().allow("", null).optional().messages({
    "string.base": "Nhóm tuổi khuyến nghị phải là chuỗi ký tự",
  }),

  trendScore: Joi.number()
    .integer()
    .min(0)
    .max(100)
    .allow("", null)
    .optional()
    .messages({
      "number.base": "Điểm xu hướng phải là số nguyên",
      "number.min": "Điểm xu hướng không được là số âm",
      "number.max": "Điểm xu hướng tối đa là 100",
    }),

  suitabilityScore: Joi.number()
    .integer()
    .min(0)
    .max(100)
    .allow("", null)
    .optional()
    .messages({
      "number.base": "Điểm phù hợp phải là số nguyên",
      "number.min": "Điểm phù hợp không được là số âm",
      "number.max": "Điểm phù hợp tối đa là 100",
    }),
});

export const updateHairstyleSchema = Joi.object({
  name: Joi.string().max(100).optional().messages({
    "string.base": "Tên kiểu tóc phải là chuỗi ký tự",
    "string.empty": "Tên kiểu tóc không được để trống",
    "string.max": "Tên kiểu tóc không được vượt quá 100 ký tự",
  }),

  description: Joi.string().allow("", null).optional(),

  faceShape: Joi.string()
    .valid("OVAL", "ROUND", "SQUARE", "HEART", "DIAMOND", "LONG")
    .optional()
    .messages({
      "any.only":
        "Kiểu khuôn mặt không hợp lệ. Chỉ chấp nhận: OVAL, ROUND, SQUARE, HEART, DIAMOND hoặc LONG",
    }),

  recommendedAgeGroup: Joi.string().max(50).allow("", null).optional(),

  trendScore: Joi.number()
    .integer()
    .min(0)
    .max(100)
    .allow("", null)
    .optional()
    .messages({
      "number.base": "Điểm xu hướng phải là số nguyên",
      "number.min": "Điểm xu hướng không được là số âm",
      "number.max": "Điểm xu hướng tối đa là 100",
    }),

  suitabilityScore: Joi.number()
    .integer()
    .min(0)
    .max(100)
    .allow("", null)
    .optional(),
});
