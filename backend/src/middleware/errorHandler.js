import { env } from '../config/env.js';
import { sendError } from '../utils/apiResponse.js';

// eslint-disable-next-line no-unused-vars
export const errorHandler = (err, req, res, _next) => {
  let statusCode = err.statusCode || err.status || 500;
  let message = err.message || 'Internal server error';
  let errors = err.errors || null;

  if (err.name === 'ValidationError' && err.errors) {
    statusCode = 400;
    errors = Object.values(err.errors).map((item) => ({
      field: item.path,
      message: item.message,
    }));
    message = errors[0]?.message || 'Validation failed';
  } else if (err.name === 'CastError') {
    statusCode = 400;
    message = 'Invalid identifier format';
    errors = null;
  } else if (err.code === 11000) {
    statusCode = 409;
    message = 'A record with this unique value already exists.';
    errors = null;
  } else if (err.type === 'entity.parse.failed') {
    statusCode = 400;
    message = 'Invalid JSON request body';
    errors = null;
  }

  if (statusCode >= 500) {
    // Log only route and error name/message — never request bodies, tokens, or passwords.
    console.error(`[error] ${req.method} ${req.originalUrl} -> ${err.name || 'Error'}: ${err.message}`);
    if (env.isProduction) {
      message = 'An unexpected error occurred';
      errors = null;
    }
  }

  return sendError(res, {
    statusCode,
    message,
    errors: !env.isProduction && errors ? errors : statusCode < 500 ? errors : null,
  });
};
