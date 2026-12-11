import PlatformConfig from '../models/PlatformConfig.js';
import { checkSupplierCapacity } from './capacityService.js';

export const DEFAULT_RANKING_WEIGHTS = {
  quality: 30,
  price: 25,
  capacity: 20,
  deliveryReliability: 15,
  sustainabilityEvidence: 10,
};

export const getRankingWeights = async () => {
  const config = await PlatformConfig.findOne({ key: 'default' }).lean();
  return config?.rankingWeights || DEFAULT_RANKING_WEIGHTS;
};

const sustainabilityScoreMap = {
  verified: 100,
  pending_verification: 25,
  supplier_declared: 15, // Unverified self-claims never receive full verified sustainability credit
  unverified: 0,
  rejected: 0,
};

export const rankSupplierQuotations = async ({
  quotations = [],
  requiredQuantity = 1,
  deliveryDeadline = null,
  requireVerifiedSustainability = false,
}) => {
  const weights = await getRankingWeights();
  const totalWeight =
    weights.quality +
    weights.price +
    weights.capacity +
    weights.deliveryReliability +
    weights.sustainabilityEvidence || 100;

  // Evaluate mandatory eligibility first
  const evaluated = await Promise.all(
    quotations.map(async (q) => {
      const supplier = q.supplierId || {};
      const product = q.productId || {};
      const eligibilityFailures = [];

      if (supplier.verificationStatus !== 'approved') {
        eligibilityFailures.push('Supplier is not verified/approved.');
      }
      if (product.approvalStatus !== 'approved' || product.isActive === false) {
        eligibilityFailures.push('Product is not approved/active.');
      }
      if (['withdrawn', 'rejected', 'expired'].includes(q.status)) {
        eligibilityFailures.push(`Quotation status is "${q.status}".`);
      }
      if (new Date(q.validUntil) < new Date()) {
        eligibilityFailures.push('Quotation has expired.');
      }
      if (requireVerifiedSustainability && product.sustainabilityStatus !== 'verified') {
        eligibilityFailures.push('Mandatory verified sustainability evidence missing.');
      }

      const capInfo = await checkSupplierCapacity({
        supplierId: supplier._id || q.supplierId,
        requiredQuantity: Math.min(requiredQuantity, q.quantityOffered),
        targetDate: deliveryDeadline || q.estimatedDeliveryDate,
      });

      if (!capInfo.isSufficient) {
        eligibilityFailures.push(
          `Insufficient available supplier capacity (${capInfo.availableCapacity} available vs ${q.quantityOffered} offered).`
        );
      }

      if (deliveryDeadline && new Date(q.estimatedDeliveryDate) > new Date(deliveryDeadline)) {
        eligibilityFailures.push('Estimated delivery date exceeds requested deadline.');
      }

      return {
        quotation: q,
        supplier,
        product,
        capInfo,
        isEligible: eligibilityFailures.length === 0,
        eligibilityFailures,
      };
    })
  );

  const eligiblePrices = evaluated
    .filter((e) => e.isEligible)
    .map((e) => e.quotation.totalAmount / Math.max(1, e.quotation.quantityOffered));

  const minEffectiveUnit = eligiblePrices.length ? Math.min(...eligiblePrices) : 0;
  const maxEffectiveUnit = eligiblePrices.length ? Math.max(...eligiblePrices) : 0;

  const ranked = evaluated.map((entry) => {
    const { quotation: q, supplier, product, capInfo, isEligible, eligibilityFailures } = entry;
    const effectiveUnitCost = q.totalAmount / Math.max(1, q.quantityOffered);

    // 1. Price score (0-100, lower is better)
    let priceScore = 100;
    if (eligiblePrices.length > 1 && maxEffectiveUnit > minEffectiveUnit) {
      priceScore =
        ((maxEffectiveUnit - effectiveUnitCost) / (maxEffectiveUnit - minEffectiveUnit)) * 100;
    }

    // 2. Quality score (from real completed inspections + reviews; neutral 50 if insufficient history)
    const metrics = supplier.performanceMetrics || {};
    const hasHistory = Boolean(metrics.hasSufficientHistory && metrics.completedOrderCount > 0);
    const qualityScore = hasHistory && metrics.qualityInspectionPassRate !== null
      ? Number(metrics.qualityInspectionPassRate)
      : 50;

    // 3. Capacity score (how comfortably supplier covers requiredQuantity)
    const coverageRatio = Math.min(2, capInfo.availableCapacity / Math.max(1, requiredQuantity));
    const capacityScore = Math.min(100, coverageRatio * 50);

    // 4. Delivery reliability score (real on-time rate or neutral 50 when insufficient history)
    const deliveryScore = hasHistory && metrics.onTimeDeliveryRate !== null
      ? Number(metrics.onTimeDeliveryRate)
      : 50;

    // 5. Sustainability evidence score (verified=100, unverified claims capped low)
    const sustainStatus = product.sustainabilityStatus || q.sustainabilityStatusSnapshot || 'unverified';
    const sustainabilityScore = sustainabilityScoreMap[sustainStatus] ?? 0;

    const weightedScore = isEligible
      ? (qualityScore * weights.quality +
          priceScore * weights.price +
          capacityScore * weights.capacity +
          deliveryScore * weights.deliveryReliability +
          sustainabilityScore * weights.sustainabilityEvidence) /
        totalWeight
      : 0;

    return {
      quotationId: q._id,
      supplierId: supplier._id || q.supplierId,
      supplierName: supplier.businessName || 'Supplier',
      verificationStatus: supplier.verificationStatus || 'unknown',
      productId: product._id || q.productId,
      productName: product.name || '',
      unitPrice: q.unitPrice,
      effectiveUnitCost: Number(effectiveUnitCost.toFixed(2)),
      quantityOffered: q.quantityOffered,
      totalAmount: q.totalAmount,
      productionDurationDays: q.productionDurationDays,
      estimatedDeliveryDate: q.estimatedDeliveryDate,
      validUntil: q.validUntil,
      availableCapacity: capInfo.availableCapacity,
      sustainabilityStatus: sustainStatus,
      performanceLabel: hasHistory ? 'Verified History' : 'Insufficient history',
      isEligible,
      eligibilityFailures,
      totalScore: Number(weightedScore.toFixed(2)),
      scoreBreakdown: {
        quality: { score: Number(qualityScore.toFixed(1)), weight: weights.quality, note: hasHistory ? 'Based on completed inspections' : 'Insufficient history (neutral baseline)' },
        price: { score: Number(priceScore.toFixed(1)), weight: weights.price },
        capacity: { score: Number(capacityScore.toFixed(1)), weight: weights.capacity },
        deliveryReliability: { score: Number(deliveryScore.toFixed(1)), weight: weights.deliveryReliability, note: hasHistory ? 'Based on completed deliveries' : 'Insufficient history (neutral baseline)' },
        sustainabilityEvidence: { score: Number(sustainabilityScore.toFixed(1)), weight: weights.sustainabilityEvidence },
      },
      anomalyCheck: q.anomalyCheck,
      status: q.status,
    };
  });

  ranked.sort((a, b) => {
    if (a.isEligible !== b.isEligible) return a.isEligible ? -1 : 1;
    return b.totalScore - a.totalScore;
  });

  return {
    weights,
    rankedQuotations: ranked,
  };
};
