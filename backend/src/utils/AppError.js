// A custom error type for "expected" problems (wrong password, not found, ...).
// Services throw these; the error-handler middleware turns them into JSON responses.
//
//   throw new AppError(404, 'NOT_FOUND', 'Contact not found');
//   → HTTP 404  { "error": { "code": "NOT_FOUND", "message": "Contact not found" } }

export class AppError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export const notFound = (what = 'Resource') => new AppError(404, 'NOT_FOUND', `${what} not found`);
export const unauthorized = (message = 'Authentication required', code = 'UNAUTHORIZED') =>
  new AppError(401, code, message);
