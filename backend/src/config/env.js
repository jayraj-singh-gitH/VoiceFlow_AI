import 'dotenv/config';

const parseOrigins = (value) => {
  if (!value) return ['http://localhost:5173'];
  return value
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
};

const parseBoolean = (value, fallback) => {
  if (value === undefined || value === '') return fallback;
  return value.toLowerCase() === 'true';
};

const parseSameSite = (value, fallback) => {
  const normalized = (value || '').toLowerCase();
  if (['lax', 'strict', 'none'].includes(normalized)) return normalized;
  return fallback;
};

const isProduction = process.env.NODE_ENV === 'production';
const cookieSameSite = parseSameSite(
  process.env.COOKIE_SAME_SITE,
  isProduction ? 'none' : 'lax'
);
const cookieSecure = parseBoolean(
  process.env.COOKIE_SECURE,
  isProduction || cookieSameSite === 'none'
);

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProduction,
  port: Number(process.env.PORT) || 5000,
  corsOrigins: parseOrigins(process.env.CORS_ORIGIN),
  mongodbUri: process.env.MONGODB_URI || '',
  jwtSecret: process.env.JWT_SECRET || '',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  jwtIssuer: process.env.JWT_ISSUER || 'voiceflow-ai',
  cookieName: process.env.AUTH_COOKIE_NAME || 'vf_session',
  cookieSameSite,
  cookieSecure,
  bcryptRounds: Math.min(Math.max(Number(process.env.BCRYPT_ROUNDS) || 12, 10), 14),
  loginRateLimitMax: Number(process.env.LOGIN_RATE_LIMIT_MAX) || 10,
  loginRateLimitWindowMs: Number(process.env.LOGIN_RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
  registerRateLimitMax: Number(process.env.REGISTER_RATE_LIMIT_MAX) || 20,
  registerRateLimitWindowMs: Number(process.env.REGISTER_RATE_LIMIT_WINDOW_MS) || 60 * 60 * 1000,
};

if (!env.jwtSecret) {
  console.warn(
    '[auth] JWT_SECRET is not set. Auth endpoints that sign or verify tokens will return 503 until JWT_SECRET is configured in backend/.env.'
  );
} else if (env.jwtSecret.length < 32) {
  console.warn(
    '[auth] JWT_SECRET is shorter than 32 characters. Use a strong random secret (>= 32 chars) in production.'
  );
}

if (env.cookieSameSite === 'none' && !env.cookieSecure) {
  console.warn(
    '[auth] COOKIE_SAME_SITE=none requires COOKIE_SECURE=true in modern browsers.'
  );
}
