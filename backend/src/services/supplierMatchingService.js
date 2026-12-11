import Product from '../models/Product.js';
import Supplier from '../models/Supplier.js';
import { checkSupplierCapacity } from './capacityService.js';
import { checkSustainabilityConditions } from './productSearchService.js';

export const findEligibleSuppliersForProductLine = async ({
  productId,
  requiredQuantity,
  deliveryDeadline,
  sustainabilityConditions = {},
}) => {
  const primaryProduct = await Product.findById(productId).lean();
  if (!primaryProduct) return [];

  const deadlineDate = new Date(deliveryDeadline);
  const now = new Date();
  const daysUntilDeadline = Math.max(1, Math.ceil((deadlineDate - now) / (1000 * 60 * 60 * 24)));

  // Find the primary product's supplier + alternative approved suppliers offering products in the same category
  const candidateProducts = await Product.find({
    approvalStatus: 'approved',
    isActive: true,
    $or: [{ _id: primaryProduct._id }, { category: primaryProduct.category }],
  }).lean();

  const supplierIds = [...new Set(candidateProducts.map((p) => String(p.supplierId)))];
  const suppliers = await Supplier.find({
    _id: { $in: supplierIds },
    verificationStatus: 'approved',
  }).lean();
  const supplierMap = new Map(suppliers.map((s) => [String(s._id), s]));

  const matches = [];
  for (const prod of candidateProducts) {
    const supplier = supplierMap.get(String(prod.supplierId));
    if (!supplier) continue;

    if (!checkSustainabilityConditions(prod, sustainabilityConditions)) continue;

    const capacity = await checkSupplierCapacity({
      supplierId: supplier._id,
      requiredQuantity,
      targetDate: deadlineDate,
    });

    const moqMet = Number(requiredQuantity) >= prod.moq;
    const stockOrCapOk = prod.monthlyProductionCapacity >= Number(requiredQuantity) && capacity.isSufficient;
    const leadTimeOk = prod.productionTimeDays <= daysUntilDeadline;

    matches.push({
      supplierId: supplier._id,
      businessName: supplier.businessName,
      category: supplier.category,
      location: supplier.location,
      productId: prod._id,
      productName: prod.name,
      isExactProduct: String(prod._id) === String(primaryProduct._id),
      unitPrice: prod.basePrice,
      moq: prod.moq,
      availableStock: prod.availableStock,
      availableMonthlyCapacity: capacity.availableCapacity,
      productionTimeDays: prod.productionTimeDays,
      sustainabilityStatus: prod.sustainabilityStatus,
      eligibility: {
        moqMet,
        capacitySufficient: stockOrCapOk,
        leadTimeOk,
        fullyEligible: moqMet && stockOrCapOk && leadTimeOk,
      },
    });
  }

  matches.sort((a, b) => {
    if (a.isExactProduct !== b.isExactProduct) return a.isExactProduct ? -1 : 1;
    if (a.eligibility.fullyEligible !== b.eligibility.fullyEligible) {
      return a.eligibility.fullyEligible ? -1 : 1;
    }
    return a.unitPrice - b.unitPrice;
  });

  return matches;
};
