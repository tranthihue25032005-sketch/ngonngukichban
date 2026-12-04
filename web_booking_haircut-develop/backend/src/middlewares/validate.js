export const validate = (schema) => (req, res, next) => {
  const { error, value } = schema.validate(req.body, {abortEarly: false, stripUnknown: true});

  if (error) {
    const errors = error.details.reduce((acc, detail) => {
      acc[detail.path.join(".")] = detail.message;
      return acc;
    }, {});

    const firstErrorMessage = Object.values(errors)[0] || "Dữ liệu không hợp lệ";

    return res.status(422).json({
      message: firstErrorMessage,
      errors,
    });
  }

  req.body = value;
  return next();
};

// Middleware kiểm tra req.query (Dành cho các API GET có query string như available-slots)
export const validateQuery = (schema) => (req, res, next) => {
  const { error, value } = schema.validate(req.query, {abortEarly: false, stripUnknown: true});
  if (error) {
    const errors = error.details.reduce((acc, detail) => {
      acc[detail.path.join(".")] = detail.message;
      return acc;
    }, {});
    return res.status(422).json({
      success: false,
      message: "Tham số truy vấn không hợp lệ",
      errors,
    });
  }
  Object.keys(req.query).forEach(key => delete req.query[key]);
  Object.assign(req.query, value);
  return next();
};
// Middleware kiểm tra req.params (Dành cho các API có ID trên URL như /bookings/:id)
export const validateParams = (schema) => (req, res, next) => {
  const { error, value } = schema.validate(req.params, {abortEarly: false, stripUnknown: true});
  if (error) {
    const errors = error.details.reduce((acc, detail) => {
      acc[detail.path.join(".")] = detail.message;
      return acc;
    }, {});
    return res.status(422).json({
      success: false,
      message: "Tham số đường dẫn không hợp lệ",
      errors,
    });
  }
  Object.keys(req.params).forEach(key => delete req.params[key]);
  Object.assign(req.params, value);
  return next();
};