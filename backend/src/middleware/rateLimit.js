import { rateLimit } from 'express-rate-limit';
import { env } from '../config/env.js';

const buildLimiter = ({ windowMs, max, message }) =>
  rateLimit({
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      success: false,
      message,
    },
  });

export const loginRateLimiter = buildLimiter({
  windowMs: env.loginRateLimitWindowMs,
  max: env.loginRateLimitMax,
  message: 'Too many login attempts. Please try again later.',
});

export const registerRateLimiter = buildLimiter({
  windowMs: env.registerRateLimitWindowMs,
  max: env.registerRateLimitMax,
  message: 'Too many registration attempts. Please try again later.',
});
