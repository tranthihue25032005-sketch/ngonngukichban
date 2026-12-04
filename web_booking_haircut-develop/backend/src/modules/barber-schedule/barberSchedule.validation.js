import Joi from "joi";

export const getSchedulesSchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(1000).default(10),
  barberId: Joi.number().integer().positive().optional(),
  dateFrom: Joi.date().iso().optional(),
  dateTo: Joi.date().iso().min(Joi.ref("dateFrom")).optional(),
});

export const createScheduleSchema = Joi.object({
  barberId: Joi.number().integer().positive().required().messages({
    "any.required": "ID thợ cắt tóc là bắt buộc",
    "number.base": "ID thợ cắt tóc phải là số",
  }),
  workDate: Joi.date().iso().required().messages({
    "any.required": "Ngày làm việc là bắt buộc",
    "date.format": "Ngày làm việc không hợp lệ (YYYY-MM-DD)",
  }),
  startTime: Joi.string()
    .pattern(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/)
    .required()
    .messages({
      "any.required": "Giờ bắt đầu là bắt buộc",
      "string.pattern.base": "Giờ bắt đầu không đúng định dạng (HH:mm)",
    }),
  endTime: Joi.string()
    .pattern(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/)
    .required()
    .messages({
      "any.required": "Giờ kết thúc là bắt buộc",
      "string.pattern.base": "Giờ kết thúc không đúng định dạng (HH:mm)",
    }),
});

export const updateScheduleSchema = Joi.object({
  startTime: Joi.string()
    .pattern(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/)
    .required()
    .messages({
      "any.required": "Giờ bắt đầu là bắt buộc",
      "string.pattern.base": "Giờ bắt đầu không đúng định dạng (HH:mm)",
    }),
  endTime: Joi.string()
    .pattern(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/)
    .required()
    .messages({
      "any.required": "Giờ kết thúc là bắt buộc",
      "string.pattern.base": "Giờ kết thúc không đúng định dạng (HH:mm)",
    }),
});

export const bulkUpsertSchedulesSchema = Joi.object({
  schedules: Joi.array().items(
    Joi.object({
      barberId: Joi.number().integer().positive().required(),
      workDate: Joi.date().iso().required(),
      startTime: Joi.string().pattern(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9](:[0-5][0-9])?$/).allow(null, '').optional(),
      endTime: Joi.string().pattern(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9](:[0-5][0-9])?$/).allow(null, '').optional(),
      status: Joi.string().valid('WORKING', 'OFF', 'HOLIDAY').required(),
    })
  ).required()
});
