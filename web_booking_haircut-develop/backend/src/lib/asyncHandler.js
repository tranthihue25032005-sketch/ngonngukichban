export const asyncHandler = (fn) => {
  return async (req, res, next) => {
    try {
      return await fn(req, res, next);
    } catch (error) {
      const statusCode = error.statusCode || error.status || 500;

      return res.status(statusCode).json({
        message: error.message,
        stack: error.stack,
      });
    }
  };
};
