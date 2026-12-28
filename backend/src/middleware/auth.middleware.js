import { env } from '../config/env.js';
import { User } from '../models/user.model.js';
import { RevokedToken } from '../models/revokedToken.model.js';
import { AppError } from '../utils/AppError.js';
import { hashTokenId, verifyAuthToken } from '../utils/token.js';

export const extractTokenFromRequest = (req) => {
  const cookieToken = req.cookies?.[env.cookieName];
  if (cookieToken && typeof cookieToken === 'string') {
    return cookieToken;
  }

  const authHeader = req.headers.authorization;
  if (authHeader && typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    const bearer = authHeader.slice(7).trim();
    if (bearer) return bearer;
  }

  return null;
};

export const authenticate = async (req, _res, next) => {
  try {
    const token = extractTokenFromRequest(req);
    if (!token) {
      return next(new AppError('Authentication required.', 401));
    }

    let payload;
    try {
      payload = verifyAuthToken(token);
    } catch (error) {
      if (error instanceof AppError) {
        return next(error);
      }
      if (error.name === 'TokenExpiredError') {
        return next(new AppError('Session has expired. Please sign in again.', 401));
      }
      return next(new AppError('Invalid authentication token.', 401));
    }

    if (!payload?.sub || !payload?.jti) {
      return next(new AppError('Invalid authentication token.', 401));
    }

    const revoked = await RevokedToken.exists({ jtiHash: hashTokenId(payload.jti) });
    if (revoked) {
      return next(new AppError('Session has been signed out. Please sign in again.', 401));
    }

    const user = await User.findById(payload.sub).select('+tokenVersion');
    if (!user) {
      return next(new AppError('Authentication failed. Please sign in again.', 401));
    }

    if ((payload.tv ?? 0) !== (user.tokenVersion ?? 0)) {
      return next(new AppError('Session is no longer valid. Please sign in again.', 401));
    }

    req.user = user.toSafeObject();
    req.auth = {
      userId: user._id.toString(),
      jti: payload.jti,
      exp: payload.exp ? new Date(payload.exp * 1000) : null,
    };

    return next();
  } catch (error) {
    return next(error);
  }
};
