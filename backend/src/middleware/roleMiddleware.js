import Supplier from '../models/Supplier.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const authorizeRoles = (...allowedRoles) => {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new ApiError(401, 'Authentication required.'));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(new ApiError(403, 'You do not have permission to perform this action.'));
    }
    next();
  };
};

export const requireCompanyMembership = (req, _res, next) => {
  if (!req.user) {
    return next(new ApiError(401, 'Authentication required.'));
  }
  if (req.user.role === 'admin') {
    return next();
  }
  if (req.user.role !== 'customer' || !req.user.companyId) {
    return next(new ApiError(403, 'A valid corporate company profile is required.'));
  }
  next();
};

export const requireVerifiedSupplier = asyncHandler(async (req, _res, next) => {
  if (!req.user) {
    throw new ApiError(401, 'Authentication required.');
  }
  if (req.user.role === 'admin') {
    return next();
  }
  if (req.user.role !== 'supplier' || !req.user.supplierId) {
    throw new ApiError(403, 'Supplier account required.');
  }

  const supplier = await Supplier.findById(req.user.supplierId).lean();
  if (!supplier) {
    throw new ApiError(404, 'Supplier profile not found.');
  }
  if (supplier.verificationStatus !== 'approved') {
    throw new ApiError(
      403,
      `Supplier account is currently "${supplier.verificationStatus}". Admin verification is required before participating in procurement.`
    );
  }

  req.supplier = supplier;
  next();
});
