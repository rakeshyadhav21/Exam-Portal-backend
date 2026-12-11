export class ApiError extends Error {
  constructor(statusCode, message, code = 'API_ERROR', details = undefined) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    this.isOperational = true;
  }
}
export const badRequest = (message, details) => new ApiError(400, message, 'BAD_REQUEST', details);
export const unauthorized = (message = 'Authentication required') => new ApiError(401, message, 'UNAUTHORIZED');
export const forbidden = (message = 'You do not have permission to perform this action') => new ApiError(403, message, 'FORBIDDEN');
export const notFound = (message = 'Resource not found') => new ApiError(404, message, 'NOT_FOUND');
