import User from '../models/User.js';
import Company from '../models/Company.js';
import Supplier from '../models/Supplier.js';
import SupplierCapacityRecord from '../models/SupplierCapacityRecord.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { generateToken, getCookieOptions } from '../utils/generateToken.js';
import { getPeriodKey } from '../services/capacityService.js';
import { notifyAdmins } from '../services/notificationService.js';
import { recordAuditLog } from '../services/auditService.js';

const sanitizeUser = (user) => ({
  _id: user._id,
  fullName: user.fullName,
  email: user.email,
  role: user.role,
  phone: user.phone,
  companyId: user.companyId,
  companyRole: user.companyRole,
  supplierId: user.supplierId,
  preferredLanguage: user.preferredLanguage,
  isActive: user.isActive,
});

export const registerCustomer = asyncHandler(async (req, res) => {
  const data = req.body;
  const existing = await User.findOne({ email: data.email }).lean();
  if (existing) {
    throw new ApiError(409, 'An account with this email already exists.');
  }

  const passwordHash = await User.hashPassword(data.password);
  const user = await User.create({
    fullName: data.fullName,
    email: data.email,
    passwordHash,
    role: 'customer',
    phone: data.phone,
    companyRole: 'company_admin',
    preferredLanguage: data.preferredLanguage || 'en',
  });

  const company = await Company.create({
    name: data.companyName,
    businessEmail: data.email,
    phone: data.phone,
    gstNumber: data.gstNumber || '',
    industry: data.industry || '',
    address: data.companyAddress || {},
    contactPerson: {
      name: data.fullName,
      email: data.email,
      phone: data.phone,
      designation: 'Primary Procurement Contact',
    },
    ownerUserId: user._id,
  });

  user.companyId = company._id;
  await user.save();

  const token = generateToken({ userId: user._id, role: user.role });
  res.cookie('craftconnect_token', token, getCookieOptions());

  await recordAuditLog({
    actorUserId: user._id,
    actorRole: 'customer',
    action: 'CUSTOMER_REGISTERED',
    entityType: 'Company',
    entityId: company._id,
    summary: `Corporate buyer ${company.name} registered.`,
    ipAddress: req.ip,
  });

  res.status(201).json({
    success: true,
    message: 'Corporate customer account created successfully.',
    data: { user: sanitizeUser(user), company, token },
  });
});

export const registerSupplier = asyncHandler(async (req, res) => {
  const data = req.body;
  const existingUser = await User.findOne({ email: data.email }).lean();
  if (existingUser) {
    throw new ApiError(409, 'An account with this email already exists.');
  }

  const passwordHash = await User.hashPassword(data.password);
  const user = await User.create({
    fullName: data.ownerName,
    email: data.email,
    passwordHash,
    role: 'supplier',
    phone: data.phone,
    preferredLanguage: data.preferredLanguage || 'en',
  });

  const supplier = await Supplier.create({
    userId: user._id,
    ownerName: data.ownerName,
    businessName: data.businessName,
    email: data.email,
    phone: data.phone,
    category: data.category,
    address: data.address,
    location: data.location || {},
    description: data.description,
    sustainabilityEvidenceSummary: data.sustainabilityEvidenceSummary || '',
    verificationDocuments: data.verificationDocuments || [],
    verificationStatus: 'pending_verification',
    totalMonthlyCapacity: data.totalMonthlyCapacity || 1000,
    availableMonthlyCapacity: data.totalMonthlyCapacity || 1000,
    reservedMonthlyCapacity: 0,
    defaultLeadTimeDays: data.defaultLeadTimeDays || 14,
  });

  user.supplierId = supplier._id;
  await user.save();

  await SupplierCapacityRecord.create({
    supplierId: supplier._id,
    periodKey: getPeriodKey(),
    totalMonthlyCapacity: supplier.totalMonthlyCapacity,
    reservedCapacity: 0,
    availableCapacity: supplier.totalMonthlyCapacity,
    allocations: [],
  });

  const token = generateToken({ userId: user._id, role: user.role });
  res.cookie('craftconnect_token', token, getCookieOptions());

  await notifyAdmins({
    type: 'NEW_SUPPLIER_REGISTRATION',
    title: `New Supplier Pending Verification: ${supplier.businessName}`,
    message: `${supplier.businessName} (${supplier.category}) registered and awaits admin verification.`,
    entityType: 'Supplier',
    entityId: supplier._id,
    actionUrl: '/admin/suppliers',
  });

  await recordAuditLog({
    actorUserId: user._id,
    actorRole: 'supplier',
    action: 'SUPPLIER_REGISTERED',
    entityType: 'Supplier',
    entityId: supplier._id,
    summary: `Supplier ${supplier.businessName} registered (Pending Verification).`,
    ipAddress: req.ip,
  });

  res.status(201).json({
    success: true,
    message: 'Supplier registration submitted. Account is Pending Verification by Admin.',
    data: { user: sanitizeUser(user), supplier, token },
  });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select('+passwordHash');

  if (!user || !(await user.comparePassword(password))) {
    throw new ApiError(401, 'Invalid email or password.');
  }
  if (!user.isActive) {
    throw new ApiError(403, 'Account is deactivated. Please contact platform administrator.');
  }

  user.lastLoginAt = new Date();
  await user.save();

  const token = generateToken({ userId: user._id, role: user.role });
  res.cookie('craftconnect_token', token, getCookieOptions());

  let company = null;
  let supplier = null;
  if (user.companyId) company = await Company.findById(user.companyId).lean();
  if (user.supplierId) supplier = await Supplier.findById(user.supplierId).lean();

  res.json({
    success: true,
    message: 'Logged in successfully.',
    data: {
      user: sanitizeUser(user),
      company,
      supplier,
      token,
    },
  });
});

export const logout = asyncHandler(async (_req, res) => {
  res.clearCookie('craftconnect_token', { path: '/' });
  res.json({ success: true, message: 'Logged out successfully.' });
});

export const getMe = asyncHandler(async (req, res) => {
  let company = null;
  let supplier = null;
  if (req.user.companyId) company = await Company.findById(req.user.companyId).lean();
  if (req.user.supplierId) supplier = await Supplier.findById(req.user.supplierId).lean();

  res.json({
    success: true,
    data: {
      user: sanitizeUser(req.user),
      company,
      supplier,
    },
  });
});

export const updatePreferences = asyncHandler(async (req, res) => {
  const { preferredLanguage, fullName, phone } = req.body;
  const update = {};
  if (preferredLanguage && ['en', 'ta'].includes(preferredLanguage)) {
    update.preferredLanguage = preferredLanguage;
  }
  if (fullName) update.fullName = String(fullName).trim();
  if (phone !== undefined) update.phone = String(phone).trim();

  const user = await User.findByIdAndUpdate(req.user._id, update, { new: true }).lean();
  res.json({ success: true, data: { user: sanitizeUser(user) } });
});
