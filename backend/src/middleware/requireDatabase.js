import { isDatabaseConnected } from '../config/db.js';
import { AppError } from '../utils/AppError.js';

export const requireDatabase = (_req, _res, next) => {
  if (!isDatabaseConnected()) {
    return next(
      new AppError(
        'Database service is currently unavailable. Please verify MongoDB configuration and try again.',
        503
      )
    );
  }
  return next();
};
