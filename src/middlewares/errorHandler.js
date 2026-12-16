export function notFound(req, res, next) {
  res.status(404).json({ success: false, message: `Route not found: ${req.method} ${req.originalUrl}` });
}
export function errorHandler(error, req, res, next) {
  const status = error.statusCode || (error.name === "ValidationError" || error.name === "ZodError" ? 400 : 500);
  if (status >= 500) console.error(error);
  res.status(status).json({ success: false, message: status === 500 ? "Internal server error" : error.message, ...(error.details ? { details: error.details } : {}) });
}
