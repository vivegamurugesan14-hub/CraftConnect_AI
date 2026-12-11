import Company from '../models/Company.js';
import User from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { recordAuditLog } from '../services/auditService.js';

export const getCompanyProfile = asyncHandler(async (req, res) => {
  if (!req.user.companyId) {
    throw new ApiError(404, 'No company associated with this account.');
  }
  const company = await Company.findById(req.user.companyId).lean();
  if (!company) throw new ApiError(404, 'Company not found.');

  res.json({ success: true, data: company });
});

export const updateCompanyProfile = asyncHandler(async (req, res) => {
  if (!req.user.companyId) {
    throw new ApiError(404, 'No company associated with this account.');
  }
  const allowedFields = [
    'name',
    'businessEmail',
    'phone',
    'gstNumber',
    'industry',
    'address',
    'contactPerson',
    'approvalSettings',
  ];
  const update = {};
  for (const key of allowedFields) {
    if (req.body[key] !== undefined) update[key] = req.body[key];
  }

  const company = await Company.findByIdAndUpdate(req.user.companyId, update, {
    new: true,
    runValidators: true,
  }).lean();

  await recordAuditLog({
    actorUserId: req.user._id,
    actorRole: req.user.role,
    action: 'COMPANY_PROFILE_UPDATED',
    entityType: 'Company',
    entityId: company._id,
    summary: `Updated company profile and/or approval threshold settings for ${company.name}.`,
  });

  res.json({ success: true, message: 'Company profile updated.', data: company });
});

export const getCompanyMembers = asyncHandler(async (req, res) => {
  if (!req.user.companyId) {
    throw new ApiError(404, 'No company associated with this account.');
  }
  const members = await User.find({ companyId: req.user.companyId })
    .select('fullName email phone companyRole isActive lastLoginAt createdAt')
    .lean();

  res.json({ success: true, data: members });
});

export const addCompanyMember = asyncHandler(async (req, res) => {
  if (!req.user.companyId) {
    throw new ApiError(403, 'Company profile required.');
  }
  if (req.user.companyRole !== 'company_admin' && req.user.role !== 'admin') {
    throw new ApiError(403, 'Only Company Administrators can add authorized company users.');
  }

  const { fullName, email, password, phone = '', companyRole = 'procurement_manager' } = req.body;
  if (!fullName || !email || !password || password.length < 8) {
    throw new ApiError(400, 'Full name, valid email, and password (min 8 chars) are required.');
  }
  if (!['company_admin', 'procurement_manager', 'authorized_approver'].includes(companyRole)) {
    throw new ApiError(400, 'Invalid company role.');
  }

  const normalizedEmail = String(email).toLowerCase().trim();
  const existing = await User.findOne({ email: normalizedEmail }).lean();
  if (existing) throw new ApiError(409, 'Email is already registered.');

  const passwordHash = await User.hashPassword(password);
  const member = await User.create({
    fullName: String(fullName).trim(),
    email: normalizedEmail,
    passwordHash,
    role: 'customer',
    phone,
    companyId: req.user.companyId,
    companyRole,
  });

  res.status(201).json({
    success: true,
    message: 'Authorized company member added.',
    data: {
      _id: member._id,
      fullName: member.fullName,
      email: member.email,
      companyRole: member.companyRole,
    },
  });
});
