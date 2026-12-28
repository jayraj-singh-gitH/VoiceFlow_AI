import { env } from '../config/env.js';
import {
  getCurrentUser,
  loginUser,
  registerUser,
  revokeSessionToken,
} from '../services/auth.service.js';
import { extractTokenFromRequest } from '../middleware/auth.middleware.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { getAuthCookieOptions, getClearAuthCookieOptions } from '../utils/token.js';

export const register = async (req, res, next) => {
  try {
    const { user, token } = await registerUser(req.validatedBody);

    res.cookie(env.cookieName, token, getAuthCookieOptions());

    return sendSuccess(res, {
      statusCode: 201,
      message: 'Account created successfully',
      data: { user },
    });
  } catch (error) {
    return next(error);
  }
};

export const login = async (req, res, next) => {
  try {
    const { user, token } = await loginUser(req.validatedBody);

    res.cookie(env.cookieName, token, getAuthCookieOptions());

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Signed in successfully',
      data: { user },
    });
  } catch (error) {
    return next(error);
  }
};

export const logout = async (req, res, next) => {
  try {
    const token = extractTokenFromRequest(req);
    const { revoked } = await revokeSessionToken(token);

    res.clearCookie(env.cookieName, getClearAuthCookieOptions());

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Signed out successfully',
      data: { tokenRevoked: revoked },
    });
  } catch (error) {
    return next(error);
  }
};

export const me = async (req, res, next) => {
  try {
    const user = await getCurrentUser(req.auth.userId);

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Authenticated user retrieved',
      data: { user },
    });
  } catch (error) {
    return next(error);
  }
};
