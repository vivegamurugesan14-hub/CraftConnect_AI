import User from '../models/User.js';
import Company from '../models/Company.js';
import Supplier from '../models/Supplier.js';
import Product from '../models/Product.js';
import SustainabilityEvidence from '../models/SustainabilityEvidence.js';
import Requirement from '../models/Requirement.js';
import QuotationRequest from '../models/QuotationRequest.js';
import SupplierQuotation from '../models/SupplierQuotation.js';
import MasterOrder from '../models/MasterOrder.js';
import AuditLog from '../models/AuditLog.js';
import PlatformConfig from '../models/PlatformConfig.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { roundMoney } from '../utils/priceCalculator.js';
import { DEFAULT_RANKING_WEIGHTS } from '../services/supplierRankingService.js';
import { createNotification } from '../services/notificationService.js';
import { recordAuditLog } from '../services/auditService.js';

export const getAdminDashboard = asyncHandler(async (_req, res) => {
  const [
    totalCustomers,
    totalSuppliers,
    pendingSuppliers,
    approvedSuppliers,
    totalProducts,
    pendingProducts,
    totalRfqs,
    orders,
    supplierCategoryStats,
    sustainabilityStats,
    recentActivities,
  ] = await Promise.all([
    Company.countDocuments({}),
    Supplier.countDocuments({}),
    Supplier.countDocuments({ verificationStatus: 'pending_verification' }),
    Supplier.countDocuments({ verificationStatus: 'approved' }),
    Product.countDocuments({}),
    Product.countDocuments({ approvalStatus: 'pending' }),
    QuotationRequest.countDocuments({}),
    MasterOrder.find({}).sort({ createdAt: -1 }).lean(),
    Supplier.aggregate([{ $group: { _id: '$category', count: { $sum: 1 } } }]),
    SustainabilityEvidence.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    AuditLog.find({}).sort({ createdAt: -1 }).limit(12).lean(),
  ]);

  const activeOrders = orders.filter((o) => !['Completed', 'Cancelled'].includes(o.status)).length;
  const completedOrders = orders.filter((o) => o.status === 'Completed').length;
  const procurementValue = roundMoney(
    orders.filter((o) => o.status !== 'Cancelled').reduce((sum, o) => sum + o.totalAmount, 0)
  );

  // Monthly order trends from real MasterOrder timestamps
  const trendMap = new Map();
  for (const ord of orders) {
    const d = new Date(ord.createdAt);
    const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
    const entry = trendMap.get(key) || { month: key, orders: 0, value: 0 };
    entry.orders += 1;
    if (ord.status !== 'Cancelled') entry.value = roundMoney(entry.value + ord.totalAmount);
    trendMap.set(key, entry);
  }

  res.json({
    success: true,
    data: {
      stats: {
        totalCustomers,
        totalSuppliers,
        pendingSuppliers,
        approvedSuppliers,
        totalProducts,
        pendingProducts,
        totalRfqs,
        activeOrders,
        completedOrders,
        procurementValue,
      },
      supplierCategoryStats: supplierCategoryStats.map((s) => ({ category: s._id, count: s.count })),
      sustainabilityStats: sustainabilityStats.map((s) => ({ status: s._id, count: s.count })),
      monthlyOrderTrends: Array.from(trendMap.values()).sort((a, b) => a.month.localeCompare(b.month)),
      recentActivities,
    },
  });
});

export const listCustomersAdmin = asyncHandler(async (_req, res) => {
  const companies = await Company.find({})
    .populate('ownerUserId', 'fullName email phone isActive')
    .sort({ createdAt: -1 })
    .lean();
  res.json({ success: true, data: companies });
});

export const listSuppliersAdmin = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.status) filter.verificationStatus = req.query.status;
  const suppliers = await Supplier.find(filter).sort({ createdAt: -1 }).lean();
  res.json({ success: true, data: suppliers });
});

export const verifySupplierAdmin = asyncHandler(async (req, res) => {
  const { verificationStatus, verificationNotes = '' } = req.body;
  if (!['approved', 'rejected', 'suspended', 'pending_verification'].includes(verificationStatus)) {
    throw new ApiError(400, 'Invalid supplier verification status.');
  }

  const supplier = await Supplier.findByIdAndUpdate(
    req.params.id,
    {
      verificationStatus,
      verificationNotes,
      verifiedBy: req.user._id,
      verifiedAt: new Date(),
    },
    { new: true }
  );
  if (!supplier) throw new ApiError(404, 'Supplier not found.');

  await createNotification({
    recipientUserId: supplier.userId,
    recipientRole: 'supplier',
    type: 'SUPPLIER_VERIFICATION_UPDATE',
    title: `Supplier Account ${verificationStatus.toUpperCase()}`,
    message: verificationNotes || `Your supplier account status is now "${verificationStatus}".`,
    entityType: 'Supplier',
    entityId: supplier._id,
    actionUrl: '/supplier/dashboard',
  });

  await recordAuditLog({
    actorUserId: req.user._id,
    actorRole: req.user.role,
    action: 'SUPPLIER_VERIFICATION_CHANGED',
    entityType: 'Supplier',
    entityId: supplier._id,
    summary: `Admin set supplier ${supplier.businessName} verification to ${verificationStatus}.`,
    metadata: { verificationNotes },
  });

  res.json({ success: true, message: `Supplier ${verificationStatus}.`, data: supplier });
});

export const listProductsAdmin = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.approvalStatus) filter.approvalStatus = req.query.approvalStatus;
  const products = await Product.find(filter)
    .populate('supplierId', 'businessName verificationStatus category')
    .sort({ createdAt: -1 })
    .lean();
  res.json({ success: true, data: products });
});

export const approveProductAdmin = asyncHandler(async (req, res) => {
  const { approvalStatus, approvalNotes = '' } = req.body;
  if (!['approved', 'rejected', 'pending'].includes(approvalStatus)) {
    throw new ApiError(400, 'Invalid product approval status.');
  }

  const product = await Product.findByIdAndUpdate(
    req.params.id,
    {
      approvalStatus,
      approvalNotes,
      approvedBy: req.user._id,
      approvedAt: new Date(),
    },
    { new: true }
  );
  if (!product) throw new ApiError(404, 'Product not found.');

  const supplier = await Supplier.findById(product.supplierId).lean();
  if (supplier) {
    await createNotification({
      recipientUserId: supplier.userId,
      recipientRole: 'supplier',
      type: 'PRODUCT_APPROVAL_UPDATE',
      title: `Product "${product.name}" ${approvalStatus}`,
      message: approvalNotes || `Your product status is now "${approvalStatus}".`,
      entityType: 'Product',
      entityId: product._id,
      actionUrl: '/supplier/products',
    });
  }

  await recordAuditLog({
    actorUserId: req.user._id,
    actorRole: req.user.role,
    action: 'PRODUCT_APPROVAL_CHANGED',
    entityType: 'Product',
    entityId: product._id,
    summary: `Admin set product "${product.name}" approval to ${approvalStatus}.`,
  });

  res.json({ success: true, message: `Product ${approvalStatus}.`, data: product });
});

export const listSustainabilityEvidenceAdmin = asyncHandler(async (_req, res) => {
  const records = await SustainabilityEvidence.find({})
    .populate('supplierId', 'businessName verificationStatus')
    .populate('productId', 'name category')
    .sort({ createdAt: -1 })
    .lean();
  res.json({ success: true, data: records });
});

export const reviewSustainabilityEvidenceAdmin = asyncHandler(async (req, res) => {
  const { status, reviewNotes = '' } = req.body;
  if (!['verified', 'rejected', 'pending_verification', 'unverified'].includes(status)) {
    throw new ApiError(400, 'Invalid sustainability evidence status.');
  }

  const evidence = await SustainabilityEvidence.findByIdAndUpdate(
    req.params.id,
    {
      status,
      reviewNotes,
      reviewedBy: req.user._id,
      reviewedAt: new Date(),
    },
    { new: true }
  );
  if (!evidence) throw new ApiError(404, 'Sustainability evidence record not found.');

  if (evidence.productId) {
    await Product.findByIdAndUpdate(evidence.productId, { sustainabilityStatus: status });
  }
  await Supplier.findByIdAndUpdate(evidence.supplierId, {
    sustainabilityVerificationStatus: status,
  });

  await recordAuditLog({
    actorUserId: req.user._id,
    actorRole: req.user.role,
    action: 'SUSTAINABILITY_EVIDENCE_REVIEWED',
    entityType: 'SustainabilityEvidence',
    entityId: evidence._id,
    summary: `Admin set sustainability evidence "${evidence.title}" to ${status}.`,
  });

  res.json({ success: true, message: `Evidence marked ${status}.`, data: evidence });
});

export const listOrdersAdmin = asyncHandler(async (_req, res) => {
  const orders = await MasterOrder.find({})
    .populate('companyId', 'name gstNumber')
    .sort({ createdAt: -1 })
    .lean();
  res.json({ success: true, data: orders });
});

export const getAnalyticsAdmin = asyncHandler(async (_req, res) => {
  const [
    productCategoryStats,
    flaggedQuotations,
    requirementsCount,
    orders,
    suppliers,
  ] = await Promise.all([
    Product.aggregate([{ $group: { _id: '$category', count: { $sum: 1 } } }]),
    SupplierQuotation.find({ 'anomalyCheck.isFlagged': true })
      .populate('supplierId', 'businessName')
      .populate('productId', 'name')
      .sort({ createdAt: -1 })
      .lean(),
    Requirement.countDocuments({}),
    MasterOrder.find({}).lean(),
    Supplier.find({}).select('businessName category verificationStatus performanceMetrics').lean(),
  ]);

  const completed = orders.filter((o) => o.status === 'Completed').length;
  const totalNonCancelled = orders.filter((o) => o.status !== 'Cancelled').length;
  const completionRate = totalNonCancelled > 0 ? Number(((completed / totalNonCancelled) * 100).toFixed(1)) : 0;

  res.json({
    success: true,
    data: {
      productCategoryStats: productCategoryStats.map((p) => ({ category: p._id, count: p.count })),
      flaggedQuotations,
      requirementsCount,
      orderCompletionRate: completionRate,
      supplierPerformanceSummary: suppliers,
    },
  });
});

export const reviewFlaggedQuotationAdmin = asyncHandler(async (req, res) => {
  const { adminReviewNote = 'Reviewed by admin' } = req.body;
  const quote = await SupplierQuotation.findByIdAndUpdate(
    req.params.id,
    {
      'anomalyCheck.reviewedByAdmin': true,
      'anomalyCheck.adminReviewNote': adminReviewNote,
    },
    { new: true }
  );
  if (!quote) throw new ApiError(404, 'Quotation not found.');
  res.json({ success: true, data: quote });
});

export const getAuditLogsAdmin = asyncHandler(async (_req, res) => {
  const logs = await AuditLog.find({})
    .populate('actorUserId', 'fullName email role')
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();
  res.json({ success: true, data: logs });
});

export const getRankingWeightsAdmin = asyncHandler(async (_req, res) => {
  const config = await PlatformConfig.findOne({ key: 'default' }).lean();
  res.json({
    success: true,
    data: config?.rankingWeights || DEFAULT_RANKING_WEIGHTS,
  });
});

export const updateRankingWeightsAdmin = asyncHandler(async (req, res) => {
  const { quality, price, capacity, deliveryReliability, sustainabilityEvidence } = req.body;
  const sum =
    Number(quality) +
    Number(price) +
    Number(capacity) +
    Number(deliveryReliability) +
    Number(sustainabilityEvidence);

  if (Math.abs(sum - 100) > 0.01) {
    throw new ApiError(400, `Ranking weights must sum to 100 (received ${sum}).`);
  }

  const config = await PlatformConfig.findOneAndUpdate(
    { key: 'default' },
    {
      rankingWeights: {
        quality: Number(quality),
        price: Number(price),
        capacity: Number(capacity),
        deliveryReliability: Number(deliveryReliability),
        sustainabilityEvidence: Number(sustainabilityEvidence),
      },
      updatedBy: req.user._id,
    },
    { upsert: true, new: true }
  );

  await recordAuditLog({
    actorUserId: req.user._id,
    actorRole: 'admin',
    action: 'RANKING_WEIGHTS_UPDATED',
    entityType: 'PlatformConfig',
    entityId: config._id,
    summary: 'Admin updated supplier ranking weights.',
    metadata: config.rankingWeights,
  });

  res.json({ success: true, message: 'Ranking weights updated.', data: config.rankingWeights });
});
