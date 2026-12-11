import Product from '../models/Product.js';
import Supplier from '../models/Supplier.js';
import MasterOrder from '../models/MasterOrder.js';
import SustainabilityEvidence from '../models/SustainabilityEvidence.js';
import Review from '../models/Review.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getPublicStats = asyncHandler(async (_req, res) => {
  const [
    approvedSuppliersCount,
    approvedProductsCount,
    completedOrdersCount,
    verifiedEvidenceCount,
    featuredProducts,
    recentReviews,
  ] = await Promise.all([
    Supplier.countDocuments({ verificationStatus: 'approved' }),
    Product.countDocuments({ approvalStatus: 'approved', isActive: true }),
    MasterOrder.countDocuments({ status: 'Completed' }),
    SustainabilityEvidence.countDocuments({ status: 'verified' }),
    Product.find({ approvalStatus: 'approved', isActive: true })
      .populate('supplierId', 'businessName category verificationStatus location')
      .sort({ createdAt: -1 })
      .limit(6)
      .lean(),
    Review.find({})
      .populate('productId', 'name')
      .populate('companyId', 'name')
      .sort({ createdAt: -1 })
      .limit(4)
      .lean(),
  ]);

  res.json({
    success: true,
    data: {
      stats: {
        verifiedSuppliers: approvedSuppliersCount,
        sustainableProducts: approvedProductsCount,
        completedCorporateOrders: completedOrdersCount,
        verifiedSustainabilityRecords: verifiedEvidenceCount,
      },
      featuredProducts,
      testimonials: recentReviews,
    },
  });
});
