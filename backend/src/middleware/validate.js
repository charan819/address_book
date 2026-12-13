// Middleware that checks a request against Zod schemas before the controller runs.
//
//   router.post('/', validate({ body: contactBody }), controller.create)
//
// The cleaned-up values are stored on `req.valid.body`, `req.valid.query`, `req.valid.params`.
// If anything is invalid, the request stops here with a 400 and a list of what's wrong.

import { AppError } from '../utils/AppError.js';

export function validate(schemas) {
  return (req, _res, next) => {
    req.valid = {};
    const problems = [];

    for (const part of ['params', 'query', 'body']) {
      const schema = schemas[part];
      if (!schema) continue;
      const result = schema.safeParse(req[part] ?? {});
      if (result.success) {
        req.valid[part] = result.data;
      } else {
        for (const issue of result.error.issues) {
          problems.push({
            field: issue.path.join('.') || part,
            message: issue.message,
          });
        }
      }
    }

    if (problems.length > 0) {
      // An invalid :id in the URL can never match one of the user's records → treat as 404.
      if (problems.every((p) => p.field === 'id') && schemas.params) {
        return next(new AppError(404, 'NOT_FOUND', 'Not found'));
      }
      return next(new AppError(400, 'VALIDATION_ERROR', 'Some fields are invalid', problems));
    }
    next();
  };
}
