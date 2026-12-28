import bcrypt from 'bcrypt';
import { env } from '../config/env.js';
import { isDatabaseConnected } from '../config/db.js';
import { User } from '../models/user.model.js';
import { RevokedToken } from '../models/revokedToken.model.js';
import { AppError } from '../utils/AppError.js';
import { normalizeEmail } from '../utils/validation.js';
import {
  ensureJwtConfigured,
  hashTokenId,
  signAuthToken,
  verifyAuthToken,
} from '../utils/token.js';

// Precomputed dummy hash used when a login email does not exist,
// reducing timing differences between unknown emails and wrong passwords.
const DUMMY_PASSWORD_HASH =
  '$2b$12$C6UzMDM.H6dfI/f/IKxGhu6pL3U9Z3zR7yQ8wK2vN1mX5sT4aB6eG';

export const registerUser = async ({ name, email, password, timezone = 'UTC' }) => {
  ensureJwtConfigured();

  const normalizedEmail = normalizeEmail(email);
  const existing = await User.exists({ email: normalizedEmail });
  if (existing) {
    throw new AppError('An account with this email already exists.', 409);
  }

  const passwordHash = await bcrypt.hash(password, env.bcryptRounds);

  let user;
  try {
    user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      passwordHash,
      timezone,
    });
  } catch (error) {
    if (error?.code === 11000) {
      throw new AppError('An account with this email already exists.', 409);
    }
    throw error;
  }

  const { token, expiresAt } = signAuthToken(user);

  return {
    user: user.toSafeObject(),
    token,
    expiresAt,
  };
};

export const loginUser = async ({ email, password }) => {
  ensureJwtConfigured();

  const normalizedEmail = normalizeEmail(email);
  const user = await User.findOne({ email: normalizedEmail }).select(
    '+passwordHash +tokenVersion'
  );

  const hashToCompare = user ? user.passwordHash : DUMMY_PASSWORD_HASH;
  const passwordMatches = await bcrypt.compare(password, hashToCompare);

  if (!user || !passwordMatches) {
    throw new AppError('Invalid email or password.', 401);
  }

  const { token, expiresAt } = signAuthToken(user);

  return {
    user: user.toSafeObject(),
    token,
    expiresAt,
  };
};

export const revokeSessionToken = async (rawToken) => {
  if (!rawToken || !isDatabaseConnected() || !env.jwtSecret) {
    return { revoked: false };
  }

  let payload;
  try {
    payload = verifyAuthToken(rawToken);
  } catch {
    // Token is already expired or invalid; clearing the cookie completes logout.
    return { revoked: false };
  }

  if (!payload?.jti || !payload?.sub || !payload?.exp) {
    return { revoked: false };
  }

  const jtiHash = hashTokenId(payload.jti);
  const expiresAt = new Date(payload.exp * 1000);

  await RevokedToken.updateOne(
    { jtiHash },
    {
      $setOnInsert: {
        jtiHash,
        userId: payload.sub,
        expiresAt,
      },
    },
    { upsert: true }
  );

  return { revoked: true };
};

export const getCurrentUser = async (userId) => {
  const user = await User.findById(userId);
  if (!user) {
    throw new AppError('User not found.', 404);
  }
  return user.toSafeObject();
};
