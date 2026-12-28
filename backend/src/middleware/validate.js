import { sendError } from '../utils/apiResponse.js';
import { isValidObjectId } from '../utils/validation.js';

export const validateRequest = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.body);

  if (!result.success) {
    const errors = result.error.issues.map((issue) => ({
      field: issue.path.join('.') || 'body',
      message: issue.message,
    }));

    return sendError(res, {
      statusCode: 400,
      message: errors[0]?.message || 'Validation failed',
      errors,
    });
  }

  req.validatedBody = result.data;
  return next();
};

export const validateQuery = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.query);

  if (!result.success) {
    const errors = result.error.issues.map((issue) => ({
      field: issue.path.join('.') || 'query',
      message: issue.message,
    }));

    return sendError(res, {
      statusCode: 400,
      message: errors[0]?.message || 'Invalid query parameters',
      errors,
    });
  }

  req.validatedQuery = result.data;
  return next();
};

export const validateObjectIdParam = (paramName = 'id') => (req, res, next) => {
  const value = req.params[paramName];
  if (!isValidObjectId(value)) {
    return sendError(res, {
      statusCode: 400,
      message: `Invalid ${paramName} identifier format`,
    });
  }
  return next();
};
