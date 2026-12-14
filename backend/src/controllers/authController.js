// Controllers are thin: read the (already validated) request, call a service,
// send the response. No database code lives here.

import { isProduction } from '../config/env.js';
import * as authService from '../services/authService.js';

const REFRESH_COOKIE = 'rt';
const cookieOptions = {
  httpOnly: true, // JavaScript in the browser can't read it → safe from XSS token theft
  secure: isProduction, // only sent over HTTPS in production
  sameSite: 'strict', // never sent on requests coming from other websites
  path: '/api/v1/auth', // only sent to the auth routes, nowhere else
};

function sendSession(res, status, user, tokens) {
  res.cookie(REFRESH_COOKIE, tokens.refreshToken, {
    ...cookieOptions,
    expires: tokens.refreshExpiresAt,
  });
  res.status(status).json({ user, accessToken: tokens.accessToken });
}

export async function register(req, res) {
  const user = await authService.register(req.valid.body);
  // Registering also starts a session, so the user is logged in straight away.
  sendSession(res, 201, user, await authService.issueTokens(user.id));
}

export async function login(req, res) {
  const user = await authService.login(req.valid.body);
  sendSession(res, 200, user, await authService.issueTokens(user.id));
}

export async function refresh(req, res) {
  try {
    const { user, tokens } = await authService.rotateRefreshToken(req.cookies[REFRESH_COOKIE]);
    sendSession(res, 200, user, tokens);
  } catch (err) {
    res.clearCookie(REFRESH_COOKIE, cookieOptions);
    throw err;
  }
}

export async function logout(req, res) {
  await authService.logout(req.cookies[REFRESH_COOKIE]);
  res.clearCookie(REFRESH_COOKIE, cookieOptions);
  res.status(204).end();
}

export async function me(req, res) {
  res.json({ user: await authService.getUser(req.userId) });
}

export async function updateMe(req, res) {
  res.json({
    user: await authService.updateProfile(req.userId, req.valid.body),
  });
}

export async function changePassword(req, res) {
  const user = await authService.changePassword(req.userId, req.valid.body);
  // All old sessions were ended; give this browser a fresh one so it stays logged in.
  sendSession(res, 200, user, await authService.issueTokens(user.id));
}
