// URL → middleware → controller, for /api/v1/auth/...

import { Router } from 'express';
import * as auth from '../controllers/authController.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { validate } from '../middleware/validate.js';
import { authRateLimit } from '../middleware/rateLimit.js';
import {
  registerBody,
  loginBody,
  updateMeBody,
  changePasswordBody,
} from '../validation/schemas.js';

export const authRoutes = Router();

authRoutes.post('/register', authRateLimit, validate({ body: registerBody }), auth.register);
authRoutes.post('/login', authRateLimit, validate({ body: loginBody }), auth.login);
authRoutes.post('/refresh', auth.refresh);
authRoutes.post('/logout', auth.logout);

authRoutes.get('/me', requireAuth, auth.me);
authRoutes.patch('/me', requireAuth, validate({ body: updateMeBody }), auth.updateMe);
authRoutes.post(
  '/change-password',
  requireAuth,
  authRateLimit,
  validate({ body: changePasswordBody }),
  auth.changePassword,
);
