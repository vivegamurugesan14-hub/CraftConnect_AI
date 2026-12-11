import env from '../config/env.js';
import PurchaseOrder from '../models/PurchaseOrder.js';
import SupplierQuotation from '../models/SupplierQuotation.js';
import { checkSupplierCapacity } from './capacityService.js';

export const checkQuotationAnomaly = async ({
  unitPrice,
  category,
  quantity,
  customizationChargePerUnit = 0,
  packagingChargePerUnit = 0,
  deliveryCharge = 0,
  productId,
}) => {
  // Attempt optional Python Isolation Forest ML Service first
  if (env.mlServiceUrl) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), env.mlServiceTimeoutMs);
    try {
      const res = await fetch(`${env.mlServiceUrl}/detect-anomaly`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          unit_price: unitPrice,
          category,
          quantity,
          customization_charge: customizationChargePerUnit,
          packaging_charge: packagingChargePerUnit,
          delivery_charge: deliveryCharge,
        }),
        signal: controller.signal,
      });
      if (res.ok) {
        const data = await res.json();
        return {
          isFlagged: Boolean(data.is_anomalous),
          anomalyScore: data.anomaly_score ?? null,
          label: data.is_anomalous ? 'unusual' : 'normal',
          reason: data.reason || 'Evaluated by Isolation Forest ML service (human review advised if unusual).',
        };
      }
    } catch {
      // Fallback to statistical baseline check below
    } finally {
      clearTimeout(timeout);
    }
  }

  // Statistical peer baseline check against real historical quotes for the product/category
  const peerQuotes = await SupplierQuotation.find({
    productId,
    status: { $in: ['submitted', 'revised', 'accepted'] },
  })
    .select('unitPrice')
    .limit(50)
    .lean();

  if (peerQuotes.length < 3) {
    return {
      isFlagged: false,
      anomalyScore: null,
      label: 'insufficient_data',
      reason: 'Insufficient historical quotation baseline for automated anomaly comparison.',
    };
  }

  const prices = peerQuotes.map((q) => q.unitPrice).sort((a, b) => a - b);
  const median = prices[Math.floor(prices.length / 2)];
  const deviationRatio = median > 0 ? Math.abs(unitPrice - median) / median : 0;

  if (deviationRatio > 0.45) {
    return {
      isFlagged: true,
      anomalyScore: Number(deviationRatio.toFixed(3)),
      label: 'unusual',
      reason: `Unit price (₹${unitPrice}) deviates by ${(deviationRatio * 100).toFixed(0)}% from peer median (₹${median}). Flagged for human review.`,
    };
  }

  return {
    isFlagged: false,
    anomalyScore: Number(deviationRatio.toFixed(3)),
    label: 'normal',
    reason: 'Within expected peer quotation range.',
  };
};

export const predictSupplierDeliveryRisk = async ({
  supplier,
  requestedQuantity,
  requestedDays,
  availableCapacity,
}) => {
  const metrics = supplier?.performanceMetrics || {};
  const activeOrdersCount = await PurchaseOrder.countDocuments({
    supplierId: supplier._id,
    status: { $in: ['Sent', 'Accepted', 'Sample Pending', 'Sample Approved', 'Production In Progress'] },
  });

  const capacityUtil =
    supplier.totalMonthlyCapacity > 0
      ? (supplier.totalMonthlyCapacity - availableCapacity) / supplier.totalMonthlyCapacity
      : 0;

  if (env.mlServiceUrl) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), env.mlServiceTimeoutMs);
    try {
      const res = await fetch(`${env.mlServiceUrl}/predict-delivery-risk`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          previous_orders: metrics.completedOrderCount || 0,
          on_time_rate: metrics.onTimeDeliveryRate ?? 50,
          avg_production_days: supplier.defaultLeadTimeDays || 14,
          pending_orders: activeOrdersCount,
          capacity_utilization: capacityUtil,
          cancellation_rate: metrics.cancellationRate ?? 0,
          order_quantity: requestedQuantity,
          requested_delivery_days: requestedDays,
        }),
        signal: controller.signal,
      });
      if (res.ok) {
        const data = await res.json();
        return {
          delayProbability: data.delay_probability,
          riskCategory: data.risk_category,
          topFactors: data.top_factors || [],
          source: data.model_status === 'untrained_demo_heuristic' ? 'ml_service_untrained_fallback' : 'xgboost_ml_service',
        };
      }
    } catch {
      // Deterministic rule fallback below
    } finally {
      clearTimeout(timeout);
    }
  }

  const factors = [];
  let riskPoints = 0;

  if (capacityUtil > 0.8) {
    riskPoints += 30;
    factors.push('High monthly capacity utilization (>80%)');
  }
  if (requestedDays < (supplier.defaultLeadTimeDays || 14)) {
    riskPoints += 35;
    factors.push('Requested delivery window is shorter than supplier default lead time');
  }
  if (activeOrdersCount >= 5) {
    riskPoints += 15;
    factors.push(`Supplier has ${activeOrdersCount} concurrent active purchase orders`);
  }
  if (metrics.hasSufficientHistory && metrics.onTimeDeliveryRate !== null && metrics.onTimeDeliveryRate < 80) {
    riskPoints += 25;
    factors.push(`Historical on-time delivery rate is ${metrics.onTimeDeliveryRate}%`);
  }

  const riskCategory = riskPoints >= 50 ? 'high' : riskPoints >= 25 ? 'medium' : 'low';

  return {
    delayProbability: Number(Math.min(0.95, riskPoints / 100).toFixed(2)),
    riskCategory,
    topFactors: factors.length ? factors : ['No immediate schedule or capacity stress detected (deterministic rule check)'],
    source: 'deterministic_rule_baseline',
  };
};

export const evaluateProcurementRisks = async ({
  quotation,
  supplier,
  product,
  requirement,
  allocatedQuantity,
}) => {
  const warnings = [];
  const blockingIssues = [];
  const qty = Number(allocatedQuantity || quotation.quantityOffered);

  if (supplier.verificationStatus !== 'approved') {
    blockingIssues.push({ code: 'SUPPLIER_UNVERIFIED', message: 'Supplier is not verified by Admin.' });
  }

  if (!product.isActive || product.approvalStatus !== 'approved') {
    blockingIssues.push({ code: 'PRODUCT_INACTIVE', message: 'Product is not approved or active.' });
  }

  if (new Date(quotation.validUntil) < new Date()) {
    blockingIssues.push({ code: 'EXPIRED_QUOTATION', message: 'Quotation validity date has expired.' });
  }

  const capInfo = await checkSupplierCapacity({
    supplierId: supplier._id,
    requiredQuantity: qty,
    targetDate: quotation.estimatedDeliveryDate,
  });

  if (!capInfo.isSufficient) {
    blockingIssues.push({
      code: 'INSUFFICIENT_CAPACITY',
      message: `Insufficient capacity: ${capInfo.availableCapacity} available, ${qty} required.`,
    });
  }

  if (requirement?.deliveryDeadline && new Date(quotation.estimatedDeliveryDate) > new Date(requirement.deliveryDeadline)) {
    warnings.push({
      code: 'DEADLINE_RISK',
      message: 'Supplier estimated delivery exceeds requested corporate deadline.',
    });
  }

  if (requirement?.budgetPerHamper && quotation.unitPrice > requirement.budgetPerHamper) {
    warnings.push({
      code: 'BUDGET_EXCEEDED',
      message: `Quoted unit price (₹${quotation.unitPrice}) exceeds per-hamper budget (₹${requirement.budgetPerHamper}).`,
    });
  }

  if (product.sustainabilityStatus !== 'verified') {
    if (requirement?.sustainabilityRequirements?.requireVerifiedEvidence) {
      blockingIssues.push({
        code: 'SUSTAINABILITY_MANDATORY_UNVERIFIED',
        message: 'Mandatory verified sustainability evidence is missing.',
      });
    } else {
      warnings.push({
        code: 'SUSTAINABILITY_EVIDENCE_PENDING',
        message: `Sustainability evidence is currently "${product.sustainabilityStatus}".`,
      });
    }
  }

  if (quotation.sampleRequired || product.sampleRequiredByDefault) {
    warnings.push({
      code: 'SAMPLE_APPROVAL_PENDING',
      message: 'Pre-production sample approval will be required before bulk production.',
    });
  }

  if (quotation.anomalyCheck?.isFlagged) {
    warnings.push({
      code: 'ANOMALOUS_QUOTATION',
      message: quotation.anomalyCheck.reason,
    });
  }

  const daysRequested = requirement?.deliveryDeadline
    ? Math.max(1, Math.ceil((new Date(requirement.deliveryDeadline) - new Date()) / (1000 * 60 * 60 * 24)))
    : quotation.productionDurationDays;

  const deliveryRisk = await predictSupplierDeliveryRisk({
    supplier,
    requestedQuantity: qty,
    requestedDays: daysRequested,
    availableCapacity: capInfo.availableCapacity,
  });

  if (deliveryRisk.riskCategory === 'high') {
    warnings.push({
      code: 'HIGH_DELIVERY_RISK',
      message: `High delivery risk flagged: ${deliveryRisk.topFactors.join('; ')}`,
    });
  }

  return {
    canProceed: blockingIssues.length === 0,
    blockingIssues,
    warnings,
    deliveryRisk,
    capacity: capInfo,
  };
};
