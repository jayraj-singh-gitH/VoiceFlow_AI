import { env } from '../config/env.js';
import { sendError } from '../utils/apiResponse.js';

// eslint-disable-next-line no-unused-vars
export const errorHandler = (err, req, res, _next) => {
  const statusCode = err.statusCode || err.status || 500;
  const message =
    statusCode >= 500 && env.isProduction
      ? 'An unexpected error occurred'
      : err.message || 'Internal server error';

  if (statusCode >= 500) {
    console.error(`[error] ${req.method} ${req.originalUrl} ->`, err.message);
  }

  return sendError(res, {
    statusCode,
    message,
    errors: !env.isProduction && err.errors ? err.errors : null,
  });
};
