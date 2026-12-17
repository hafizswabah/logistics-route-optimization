export function notFound(req, res, next) {
  res.status(404).json({ success: false, message: `Route not found: ${req.method} ${req.originalUrl}` });
}
export function errorHandler(error, req, res, next) {
  const status = error.statusCode || (error.name === "ValidationError" || error.name === "ZodError" || error.name === "CastError" ? 400 : error.code === 11000 ? 409 : 500);
  if (status >= 500) console.error(error);
  res.status(status).json({
    success: false,
    message: status === 500 ? "Internal server error" : (error.code === 11000 ? "A record with this unique value already exists" : error.message),
    ...(error.details ? { details: error.details } : {})
  });
}
