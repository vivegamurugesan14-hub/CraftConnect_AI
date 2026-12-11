import env from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';

export const csrfOriginProtection = (req, _res, next) => {
  const safeMethods = ['GET', 'HEAD', 'OPTIONS'];
  if (safeMethods.includes(req.method) || env.nodeEnv === 'test') {
    return next();
  }

  // Only enforce origin matching when cookie auth is present on mutating requests
  if (!req.cookies?.craftconnect_token) {
    return next();
  }

  const origin = req.headers.origin;
  if (!origin) {
    return next();
  }

  if (!env.corsOrigins.includes(origin)) {
    return next(new ApiError(403, 'Blocked request from untrusted origin.'));
  }

  next();
};
