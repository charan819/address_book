// The last stop for every error. Converts any error into one consistent JSON shape:
//
//   { "error": { "code": "SOME_CODE", "message": "Human readable", "details": [...] } }
//
// Express 5 automatically forwards errors thrown in async route handlers to here.

import { AppError } from '../utils/AppError.js';

export function notFoundHandler(req, _res, next) {
  next(new AppError(404, 'ROUTE_NOT_FOUND', `No route for ${req.method} ${req.originalUrl}`));
}

// eslint-disable-next-line no-unused-vars -- Express recognises error handlers by their 4 arguments
export function errorHandler(err, _req, res, _next) {
  let error = err;

  if (err.type === 'entity.parse.failed') {
    error = new AppError(400, 'INVALID_JSON', 'Request body is not valid JSON');
  } else if (err.type === 'entity.too.large') {
    error = new AppError(413, 'PAYLOAD_TOO_LARGE', 'Request body is too large');
  } else if (err.code === 11000) {
    // MongoDB "duplicate key" error, e.g. two tags with the same name
    error = new AppError(409, 'DUPLICATE', 'That already exists');
  } else if (!(err instanceof AppError)) {
    // Something we didn't expect: log the details, but never leak them to the client.
    console.error(err);
    error = new AppError(500, 'INTERNAL_ERROR', 'Something went wrong');
  }

  const body = { error: { code: error.code, message: error.message } };
  if (error.details) body.error.details = error.details;
  res.status(error.status).json(body);
}
