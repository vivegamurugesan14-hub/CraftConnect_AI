import Supplier from '../models/Supplier.js';
import Product from '../models/Product.js';
import QuotationRequest from '../models/QuotationRequest.js';
import SupplierQuotation from '../models/SupplierQuotation.js';
import PurchaseOrder from '../models/PurchaseOrder.js';
import Notification from '../models/Notification.js';
import Review from '../models/Review.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { getOrCreateCapacityRecord, getPeriodKey } from '../services/capacityService.js';

export const listSuppliers = asyncHandler(async (req, res) => {
  const { category, status } = req.query;
  const filter = {};
  if (req.user?.role !== 'admin') {
    filter.verificationStatus = 'approved';
  } else if (status) {
    filter.verificationStatus = status;
  }
  if (category) filter.category = category;

  const suppliers = await Supplier.find(filter).sort({ createdAt: -1 }).lean();
  res.json({ success: true, data: suppliers });
});

export const getSupplierById = asyncHandler(async (req, res) => {
  const supplier = await Supplier.findById(req.params.id).lean();
  if (!supplier) throw new ApiError(404, 'Supplier not found.');

  const products = await Product.find({
    supplierId: supplier._id,
    approvalStatus: 'approved',
    isActive: true,
  }).lean();

  const reviews = await Review.find({ supplierId: supplier._id })
    .sort({ createdAt: -1 })
    .limit(15)
    .lean();

  res.json({ success: true, data: { supplier, products, reviews } });
});

export const getMySupplierProfile = asyncHandler(async (req, res) => {
  const supplier = await Supplier.findById(req.user.supplierId).lean();
  if (!supplier) throw new ApiError(404, 'Supplier profile not found.');
  res.json({ success: true, data: supplier });
});

export const updateMySupplierProfile = asyncHandler(async (req, res) => {
  const allowed = [
    'ownerName',
    'businessName',
    'phone',
    'address',
    'location',
    'description',
    'sustainabilityEvidenceSummary',
    'defaultLeadTimeDays',
    'verificationDocuments',
  ];
  const update = {};
  for (const key of allowed) {
    if (req.body[key] !== undefined) update[key] = req.body[key];
  }

  const supplier = await Supplier.findByIdAndUpdate(req.user.supplierId, update, {
    new: true,
    runValidators: true,
  }).lean();

  res.json({ success: true, message: 'Supplier profile updated.', data: supplier });
});

export const getMySupplierPerformance = asyncHandler(async (req, res) => {
  const supplier = await Supplier.findById(req.user.supplierId).lean();
  if (!supplier) throw new ApiError(404, 'Supplier profile not found.');

  const reviews = await Review.find({ supplierId: supplier._id }).sort({ createdAt: -1 }).limit(20).lean();
  res.json({
    success: true,
    data: {
      metrics: supplier.performanceMetrics,
      reviews,
    },
  });
});

export const getSupplierDashboard = asyncHandler(async (req, res) => {
  const supplier = await Supplier.findById(req.user.supplierId).lean();
  if (!supplier) throw new ApiError(404, 'Supplier profile not found.');

  const periodKey = getPeriodKey();
  const capacityRecord = await getOrCreateCapacityRecord(supplier._id, periodKey);

  const [
    totalProducts,
    activeRfqs,
    pendingQuotations,
    acceptedQuotations,
    purchaseOrders,
    notifications,
  ] = await Promise.all([
    Product.countDocuments({ supplierId: supplier._id }),
    QuotationRequest.countDocuments({
      'invitedSuppliers.supplierId': supplier._id,
      status: { $in: ['open', 'partially_quoted'] },
    }),
    SupplierQuotation.countDocuments({ supplierId: supplier._id, status: { $in: ['submitted', 'revised'] } }),
    SupplierQuotation.countDocuments({ supplierId: supplier._id, status: 'accepted' }),
    PurchaseOrder.find({ supplierId: supplier._id }).sort({ createdAt: -1 }).lean(),
    Notification.find({ recipientUserId: req.user._id }).sort({ createdAt: -1 }).limit(8).lean(),
  ]);

  const activeOrders = purchaseOrders.filter(
    (po) => !['Completed', 'Cancelled', 'Rejected'].includes(po.status)
  );
  const completedOrders = purchaseOrders.filter((po) => ['Completed', 'Delivered'].includes(po.status));
  const monthlySales = completedOrders.reduce((sum, po) => sum + (po.pricingSnapshot?.totalAmount || 0), 0);

  res.json({
    success: true,
    data: {
      supplier,
      stats: {
        verificationStatus: supplier.verificationStatus,
        totalProducts,
        activeRfqs,
        pendingQuotations,
        acceptedQuotations,
        activeOrdersCount: activeOrders.length,
        completedOrdersCount: completedOrders.length,
        monthlySales,
        availableCapacity: capacityRecord.availableCapacity,
        reservedCapacity: capacityRecord.reservedCapacity,
        totalMonthlyCapacity: capacityRecord.totalMonthlyCapacity,
      },
      recentPurchaseOrders: purchaseOrders.slice(0, 6),
      notifications,
      performance: supplier.performanceMetrics,
    },
  });
});
