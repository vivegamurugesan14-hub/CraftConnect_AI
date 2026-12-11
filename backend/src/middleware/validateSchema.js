import { ApiError } from '../utils/ApiError.js';

export const validateSchema = (schema, target = 'body') => (req, _res, next) => {
  const result = schema.safeParse(req[target]);
  if (!result.success) {
    const formattedErrors = result.error.issues.map((issue) => ({
      field: issue.path.join('.') || target,
      message: issue.message,
    }));
    return next(new ApiError(400, 'Validation failed', formattedErrors));
  }
  req[target] = result.data;
  next();
};
