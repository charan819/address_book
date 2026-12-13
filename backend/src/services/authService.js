// Everything about accounts and login sessions.
//
// How login works (see docs/learning/03-how-login-works.md):
//  1. Access token: a short-lived JWT (15 min). The frontend keeps it in memory and
//     sends it as "Authorization: Bearer ..." on every request.
//  2. Refresh token: a long random string (7 days) in an httpOnly cookie that
//     JavaScript can't read. When the access token expires, the frontend calls
//     /auth/refresh and gets a new pair. Each refresh token works only ONCE (rotation).

import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { RefreshToken } from '../models/RefreshToken.js';
import { AppError, notFound, unauthorized } from '../utils/AppError.js';

const BCRYPT_ROUNDS = 12;
const DAY_MS = 24 * 60 * 60 * 1000;

const sha256 = (value) => crypto.createHash('sha256').update(value).digest('hex');

export async function register({ name, email, password }) {
  if (await User.exists({ email })) {
    throw new AppError(409, 'EMAIL_TAKEN', 'An account with this email already exists');
  }
  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  return User.create({ name, email, passwordHash });
}

export async function login({ email, password }) {
  const user = await User.findOne({ email });
  // Same message whether the email or the password is wrong, so attackers
  // can't use the login form to discover which emails have accounts.
  const ok = user && (await bcrypt.compare(password, user.passwordHash));
  if (!ok) throw new AppError(401, 'INVALID_CREDENTIALS', 'Email or password is incorrect');
  return user;
}

export async function issueTokens(userId) {
  const accessToken = jwt.sign({}, env.JWT_ACCESS_SECRET, {
    subject: String(userId),
    expiresIn: env.ACCESS_TOKEN_TTL,
    algorithm: 'HS256',
  });

  const refreshToken = crypto.randomBytes(48).toString('base64url');
  const expiresAt = new Date(Date.now() + env.REFRESH_TOKEN_DAYS * DAY_MS);
  await RefreshToken.create({
    user: userId,
    tokenHash: sha256(refreshToken),
    expiresAt,
  });

  return { accessToken, refreshToken, refreshExpiresAt: expiresAt };
}

/** Swap a valid refresh token for a brand-new token pair. The old one stops working. */
export async function rotateRefreshToken(rawToken) {
  if (!rawToken) throw unauthorized('Not logged in');

  const stored = await RefreshToken.findOneAndDelete({
    tokenHash: sha256(rawToken),
  });
  if (!stored || stored.expiresAt < new Date()) {
    throw unauthorized('Session expired, please log in again', 'SESSION_EXPIRED');
  }

  const user = await User.findById(stored.user);
  if (!user) throw unauthorized('Account no longer exists');

  return { user, tokens: await issueTokens(user.id) };
}

export async function logout(rawToken) {
  if (rawToken) await RefreshToken.deleteOne({ tokenHash: sha256(rawToken) });
}

export async function getUser(userId) {
  const user = await User.findById(userId);
  if (!user) throw notFound('User');
  return user;
}

export async function updateProfile(userId, { name }) {
  const user = await getUser(userId);
  user.name = name;
  return user.save();
}

/** Changing the password logs out every other session (all refresh tokens are deleted). */
export async function changePassword(userId, { currentPassword, newPassword }) {
  const user = await getUser(userId);
  if (!(await bcrypt.compare(currentPassword, user.passwordHash))) {
    throw new AppError(400, 'WRONG_PASSWORD', 'Current password is incorrect');
  }
  user.passwordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
  await user.save();
  await RefreshToken.deleteMany({ user: user.id });
  return user;
}
