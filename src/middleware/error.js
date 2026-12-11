import { env } from '../config/env.js';
export function notFoundHandler(req, _res, next) {
  const error = new Error(`Route not found: ${req.method} ${req.originalUrl}`);
  error.statusCode = 404;
  error.code = 'ROUTE_NOT_FOUND';
  next(error);
}
export function errorHandler(err, _req, res, _next) {
  let status = err.statusCode || 500;
  let code = err.code || 'INTERNAL_SERVER_ERROR';
  let message = err.message || 'Something went wrong';
  if (err.name === 'ValidationError') { status = 400; code = 'VALIDATION_ERROR'; message = 'Database validation failed'; }
  if (err.code === 11000) { status = 409; code = 'DUPLICATE_RESOURCE'; message = 'A record with this value already exists'; }
  if (err.name === 'CastError') { status = 400; code = 'INVALID_ID'; message = 'Invalid resource identifier'; }
  if (status >= 500) console.error(err);
  res.status(status).json({ success: false, code, message, ...(env.NODE_ENV !== 'production' && err.details ? { details: err.details } : {}) });
}
