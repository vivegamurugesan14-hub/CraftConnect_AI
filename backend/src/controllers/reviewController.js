import Review from '../models/Review.js';
import MasterOrder from '../models/MasterOrder.js';
import PurchaseOrder from '../models/PurchaseOrder.js';
import Product from '../models/Product.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { recalculateSupplierPerformance } from '../services/orderService.js';

export const createReview = asyncHandler(async (req, res) => {
  const data = req.body;
  const masterOrder = await MasterOrder.findById(data.masterOrderId).lean();
  if (!masterOrder) throw new ApiError(404, 'Master order not found.');
  if (String(masterOrder.companyId) !== String(req.user.companyId)) {
    throw new ApiError(403, 'Unauthorized.');
  }
  if (!['Delivered', 'Completed'].includes(masterOrder.status)) {
    throw new ApiError(400, 'Reviews can only be submitted after order delivery or completion.');
  }

  const po = await PurchaseOrder.findById(data.purchaseOrderId).lean();
  if (!po || String(po.masterOrderId) !== String(masterOrder._id)) {
    throw new ApiError(404, 'Purchase order not found for this master order.');
  }

  const review = await Review.create({
    masterOrderId: masterOrder._id,
    purchaseOrderId: po._id,
    companyId: req.user.companyId,
    customerUserId: req.user._id,
    supplierId: po.supplierId,
    productId: po.productId,
    productRating: data.productRating,
    supplierRating: data.supplierRating,
    qualityRating: data.qualityRating,
    timelinessRating: data.timelinessRating,
    comment: data.comment || '',
  });

  // Update real product average rating
  const productReviews = await Review.find({ productId: po.productId }).lean();
  const avgProdRating =
    productReviews.reduce((s, r) => s + r.productRating, 0) / productReviews.length;
  await Product.findByIdAndUpdate(po.productId, {
    averageRating: Number(avgProdRating.toFixed(2)),
    reviewCount: productReviews.length,
  });

  await recalculateSupplierPerformance(po.supplierId);

  res.status(201).json({ success: true, message: 'Review submitted.', data: review });
});

export const listProductReviews = asyncHandler(async (req, res) => {
  const reviews = await Review.find({ productId: req.params.productId })
    .populate('companyId', 'name')
    .sort({ createdAt: -1 })
    .lean();
  res.json({ success: true, data: reviews });
});

export const listSupplierReviews = asyncHandler(async (req, res) => {
  const reviews = await Review.find({ supplierId: req.params.supplierId })
    .populate('companyId', 'name')
    .populate('productId', 'name')
    .sort({ createdAt: -1 })
    .lean();
  res.json({ success: true, data: reviews });
});
