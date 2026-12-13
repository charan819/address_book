// The "bouncer" middleware: put it in front of any route that needs a logged-in user.
//
// It reads the header   Authorization: Bearer <access token>
// checks the token's signature and expiry, and stores the user's id on `req.userId`.
// Controllers then pass `req.userId` to services, which filter every query by it.
//
// In the old app each controller decoded the token itself (and 3 of 5 forgot to).
// Now it lives in exactly one place.

import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { unauthorized } from '../utils/AppError.js';

export function requireAuth(req, _res, next) {
  const header = req.get('authorization') ?? '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) {
    return next(unauthorized());
  }

  try {
    const payload = jwt.verify(token, env.JWT_ACCESS_SECRET, {
      algorithms: ['HS256'],
    });
    req.userId = payload.sub;
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return next(unauthorized('Session expired', 'TOKEN_EXPIRED'));
    }
    next(unauthorized('Invalid token'));
  }
}
