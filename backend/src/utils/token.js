import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { AppError } from './AppError.js';

const UNIT_MS = {
  s: 1000,
  m: 60 * 1000,
  h: 60 * 60 * 1000,
  d: 24 * 60 * 60 * 1000,
};

export const parseDurationMs = (value, fallbackMs = 7 * 24 * 60 * 60 * 1000) => {
  if (typeof value === 'number' && Number.isFinite(value) && value > 0) {
    return value * 1000;
  }
  if (typeof value !== 'string') return fallbackMs;

  const match = value.trim().match(/^(\d+)\s*([smhd])$/i);
  if (!match) return fallbackMs;

  const amount = Number(match[1]);
  const unit = match[2].toLowerCase();
  return amount * UNIT_MS[unit];
};

export const ensureJwtConfigured = () => {
  if (!env.jwtSecret) {
    throw new AppError(
      'Authentication service is not configured. Please contact the administrator.',
      503
    );
  }
};

export const hashTokenId = (jti) => {
  return crypto.createHash('sha256').update(String(jti)).digest('hex');
};

export const signAuthToken = (user) => {
  ensureJwtConfigured();

  const jti = crypto.randomUUID();
  const payload = {
    sub: user._id.toString(),
    tv: user.tokenVersion ?? 0,
    jti,
  };

  const token = jwt.sign(payload, env.jwtSecret, {
    algorithm: 'HS256',
    expiresIn: env.jwtExpiresIn,
    issuer: env.jwtIssuer,
  });

  const decoded = jwt.decode(token);
  const expiresAt = decoded?.exp
    ? new Date(decoded.exp * 1000)
    : new Date(Date.now() + parseDurationMs(env.jwtExpiresIn));

  return { token, jti, expiresAt };
};

export const verifyAuthToken = (token) => {
  ensureJwtConfigured();

  return jwt.verify(token, env.jwtSecret, {
    algorithms: ['HS256'],
    issuer: env.jwtIssuer,
  });
};

export const getAuthCookieOptions = () => ({
  httpOnly: true,
  secure: env.cookieSecure,
  sameSite: env.cookieSameSite,
  path: '/',
  maxAge: parseDurationMs(env.jwtExpiresIn),
});

export const getClearAuthCookieOptions = () => ({
  httpOnly: true,
  secure: env.cookieSecure,
  sameSite: env.cookieSameSite,
  path: '/',
});
