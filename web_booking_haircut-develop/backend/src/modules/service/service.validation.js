import Joi from "joi";

export const createServiceSchema = Joi.object({
  category_id: Joi.number().integer().positive().required().messages({
    "number.base": "Danh mục dịch vụ phải là số",
    "number.positive": "Danh mục dịch vụ không hợp lệ",
    "any.required": "Vui lòng chọn danh mục dịch vụ",
  }),

  name: Joi.string().max(100).required().messages({
    "string.base": "Tên dịch vụ phải là chuỗi ký tự",
    "string.empty": "Tên dịch vụ không được để trống",
    "string.max": "Tên dịch vụ không được vượt quá 100 ký tự",
    "any.required": "Tên dịch vụ là bắt buộc",
  }),

  description: Joi.string().allow("", null).optional().messages({
    "string.base": "Mô tả phải là chuỗi ký tự",
  }),

  duration_minutes: Joi.number().integer().positive().required().messages({
    "number.base": "Thời gian thực hiện phải là số",
    "number.positive": "Thời gian thực hiện phải lớn hơn 0",
    "any.required": "Thời gian thực hiện là bắt buộc",
  }),

  price: Joi.number().min(0).required().messages({
    "number.base": "Giá tiền phải là số",
    "number.min": "Giá tiền không được là số âm",
    "any.required": "Giá tiền là bắt buộc",
  }),

  image_url: Joi.string().allow("", null).optional().messages({
    "string.base": "Đường dẫn hình ảnh phải là chuỗi ký tự",
  }),

  is_deposit_required: Joi.boolean().required().messages({
    "boolean.base": "Yêu cầu đặt cọc phải là định dạng đúng/sai",
    "any.required": "Vui lòng xác nhận yêu cầu đặt cọc",
  }),

  deposit_percent: Joi.when("is_deposit_required", {
    is: true,
    then: Joi.number().integer().min(1).max(100).required().messages({
      "number.base": "Phần trăm đặt cọc phải là số",
      "number.min": "Phần trăm đặt cọc phải lớn hơn 0%",
      "number.max": "Phần trăm đặt cọc không được vượt quá 100%",
      "any.required":
        "Vui lòng nhập phần trăm đặt cọc khi đã bật yêu cầu đặt cọc",
    }),
    otherwise: Joi.number().integer().allow("", null).optional(),
  }),

  commission_rate: Joi.number().min(0).max(100).optional().messages({
    "number.base": "Hoa hồng dịch vụ phải là số",
    "number.min": "Hoa hồng không được nhỏ hơn 0%",
    "number.max": "Hoa hồng không được lớn hơn 100%",
  }),

  status: Joi.string()
    .valid("ACTIVE", "INACTIVE")
    .optional()
    .messages({
      "string.base": "Trạng thái phải là chuỗi ký tự",
      "any.only":
        "Trạng thái chỉ được phép là 'ACTIVE' hoặc 'INACTIVE'",
    }),
});

export const updateServiceSchema = Joi.object({
  name: Joi.string().max(100).optional().messages({
    "string.base": "Tên dịch vụ phải là chuỗi ký tự",
    "string.max": "Tên dịch vụ không được vượt quá 100 ký tự",
  }),

  description: Joi.string().allow("", null).optional().messages({
    "string.base": "Mô tả phải là chuỗi ký tự",
  }),

  price: Joi.number().min(0).optional().messages({
    "number.base": "Giá tiền phải là số",
    "number.min": "Giá tiền không được là số âm",
  }),

  duration_minutes: Joi.number().integer().min(0).optional().messages({
    "number.base": "Thời gian thực hiện phải là số nguyên",
    "number.min": "Thời gian thực hiện không được là số âm",
  }),

  category_id: Joi.number().integer().optional().messages({
    "number.base": "ID Danh mục dịch vụ phải là số nguyên",
  }),

  image_url: Joi.string().allow("", null).optional(),

  is_deposit_required: Joi.boolean().optional().messages({
    "boolean.base": "Trạng thái đặt cọc phải là true hoặc false",
  }),

  deposit_percent: Joi.number()
    .integer()
    .min(0)
    .max(100)
    .allow(null)
    .optional()
    .messages({
      "number.base": "Phần trăm đặt cọc phải là số",
      "number.min": "Phần trăm đặt cọc không được nhỏ hơn 0%",
      "number.max": "Phần trăm đặt cọc không được lớn hơn 100%",
    }),

  commission_rate: Joi.number().min(0).max(100).allow(null).optional().messages({
    "number.base": "Hoa hồng dịch vụ phải là số",
    "number.min": "Hoa hồng không được nhỏ hơn 0%",
    "number.max": "Hoa hồng không được lớn hơn 100%",
  }),

  status: Joi.string()
    .valid("ACTIVE", "INACTIVE")
    .optional()
    .messages({
      "string.base": "Trạng thái phải là chuỗi ký tự",
      "any.only":
        "Trạng thái chỉ được phép là 'ACTIVE' hoặc 'INACTIVE'",
    }),
});

export const bulkIdsSchema = Joi.object({
  ids: Joi.array()
    .items(Joi.number().integer().positive())
    .min(1)
    .required()
    .messages({
      "array.base": "Danh sách ID không hợp lệ",
      "array.min": "Vui lòng chọn ít nhất 1 bản ghi",
      "any.required": "Vui lòng cung cấp danh sách ID",
    }),
});

export const bulkImportServicesSchema = Joi.object({
  skipDuplicates: Joi.boolean().optional().default(false),
  items: Joi.array()
    .items(
      Joi.object({
        name: Joi.string().trim().max(100).required().messages({
          "any.required": "Tên dịch vụ là bắt buộc",
          "string.empty": "Tên dịch vụ không được để trống",
          "string.max": "Tên dịch vụ tối đa 100 ký tự",
        }),
        category_id: Joi.number().integer().positive().allow(null, "").optional(),
        category_name: Joi.string().allow("", null).optional(),
        description: Joi.string().allow("", null).optional(),
        duration_minutes: Joi.number().integer().positive().default(30),
        price: Joi.number().min(0).required(),
        image_url: Joi.string().allow("", null).optional(),
        is_spa: Joi.boolean().optional().default(false),
        is_deposit_required: Joi.boolean().optional().default(false),
        deposit_percent: Joi.number().integer().min(0).max(100).allow(null, "").optional(),
        commission_rate: Joi.number().min(0).max(100).allow(null, "").optional(),
        status: Joi.string().valid("ACTIVE", "INACTIVE").optional().default("ACTIVE"),
      })
    )
    .min(1)
    .max(500)
    .required()
    .messages({
      "array.min": "File nhập phải chứa ít nhất 1 bản ghi hợp lệ",
      "array.max": "Chỉ hỗ trợ nhập tối đa 500 bản ghi mỗi lần",
      "any.required": "Thiếu danh sách dữ liệu nhập",
    }),
});
