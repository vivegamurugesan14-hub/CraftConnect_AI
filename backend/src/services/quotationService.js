import crypto from 'crypto';
import Product from '../models/Product.js';
import Requirement from '../models/Requirement.js';
import Supplier from '../models/Supplier.js';
import QuotationRequest from '../models/QuotationRequest.js';
import SupplierQuotation from '../models/SupplierQuotation.js';
import PlatformConfig from '../models/PlatformConfig.js';
import { ApiError } from '../utils/ApiError.js';
import { calculateLinePricing } from '../utils/priceCalculator.js';
import { findEligibleSuppliersForProductLine } from './supplierMatchingService.js';
import { rankSupplierQuotations } from './supplierRankingService.js';
import { checkQuotationAnomaly, evaluateProcurementRisks } from './riskEngineService.js';
import { createNotification, notifyAdmins } from './notificationService.js';
import { recordAuditLog } from './auditService.js';

const generateRfqNumber = () => {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const rand = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `RFQ-${datePart}-${rand}`;
};

export const createQuotationRequest = async ({ user, payload }) => {
  const requirement = await Requirement.findById(payload.requirementId).lean();
  if (!requirement) throw new ApiError(404, 'Requirement not found.');
  if (user.role !== 'admin' && String(requirement.companyId) !== String(user.companyId)) {
    throw new ApiError(403, 'Unauthorized access to this requirement.');
  }

  const deliveryDeadline = payload.deliveryDeadline
    ? new Date(payload.deliveryDeadline)
    : new Date(requirement.deliveryDeadline);
  const expiresAt = new Date(Date.now() + (payload.expiresInDays || 7) * 24 * 60 * 60 * 1000);

  const rfqItems = [];
  const invitedSuppliersMap = new Map();

  for (const item of payload.items) {
    const product = await Product.findById(item.productId).lean();
    if (!product || product.approvalStatus !== 'approved' || !product.isActive) {
      throw new ApiError(400, `Product ${item.productId} is not available for procurement.`);
    }

    const matches = await findEligibleSuppliersForProductLine({
      productId: product._id,
      requiredQuantity: item.requiredQuantity,
      deliveryDeadline,
      sustainabilityConditions: requirement.sustainabilityRequirements,
    });

    const explicitSupplierIds = item.supplierIds?.length
      ? item.supplierIds
      : matches.map((m) => String(m.supplierId));

    const uniqueSuppliers = [...new Set(explicitSupplierIds)];
    if (uniqueSuppliers.length === 0) {
      uniqueSuppliers.push(String(product.supplierId));
    }

    rfqItems.push({
      productId: product._id,
      productName: product.name,
      requiredQuantity: item.requiredQuantity,
      customizationRequested: Boolean(item.customizationRequested),
      customizationNotes: item.customizationNotes || '',
      packagingNotes: item.packagingNotes || '',
      matchedSupplierIds: uniqueSuppliers,
    });

    for (const supId of uniqueSuppliers) {
      const key = `${supId}:${String(product._id)}`;
      if (!invitedSuppliersMap.has(key)) {
        invitedSuppliersMap.set(key, {
          supplierId: supId,
          productId: product._id,
          status: 'pending',
        });
      }
    }
  }

  const rfq = await QuotationRequest.create({
    rfqNumber: generateRfqNumber(),
    companyId: requirement.companyId,
    customerUserId: user._id,
    requirementId: requirement._id,
    hamperId: payload.hamperId || null,
    title: payload.title || `RFQ for ${requirement.occasion} (${requirement.quantity} hampers)`,
    deliveryLocation: payload.deliveryLocation,
    deliveryDeadline,
    sustainabilityConditions: {
      requireVerifiedEvidence: Boolean(requirement.sustainabilityRequirements?.requireVerifiedEvidence),
      notes: requirement.sustainabilityRequirements?.notes || '',
    },
    items: rfqItems,
    invitedSuppliers: Array.from(invitedSuppliersMap.values()),
    expiresAt,
  });

  await Requirement.findByIdAndUpdate(requirement._id, { status: 'rfq_sent' });

  // Notify invited verified suppliers
  const supplierIds = [...new Set(rfq.invitedSuppliers.map((i) => String(i.supplierId)))];
  const suppliers = await Supplier.find({ _id: { $in: supplierIds }, verificationStatus: 'approved' }).lean();
  await Promise.all(
    suppliers.map((s) =>
      createNotification({
        recipientUserId: s.userId,
        recipientRole: 'supplier',
        type: 'NEW_RFQ',
        title: `New RFQ Received: ${rfq.rfqNumber}`,
        message: `Corporate buyer requested quotation for ${rfq.title}. Deadline: ${deliveryDeadline.toDateString()}.`,
        entityType: 'QuotationRequest',
        entityId: rfq._id,
        actionUrl: '/supplier/rfqs',
      })
    )
  );

  await recordAuditLog({
    actorUserId: user._id,
    actorRole: user.role,
    action: 'RFQ_CREATED',
    entityType: 'QuotationRequest',
    entityId: rfq._id,
    summary: `Created RFQ ${rfq.rfqNumber} inviting ${suppliers.length} verified suppliers.`,
  });

  return rfq;
};

export const submitSupplierQuotation = async ({ user, supplier, payload }) => {
  const rfq = await QuotationRequest.findById(payload.quotationRequestId);
  if (!rfq) throw new ApiError(404, 'Quotation request not found.');
  if (['closed', 'cancelled', 'selected'].includes(rfq.status)) {
    throw new ApiError(400, `Cannot submit quotation because RFQ is ${rfq.status}.`);
  }

  // Verify supplier was invited or owns the product
  const product = await Product.findById(payload.productId).lean();
  if (!product) throw new ApiError(404, 'Product not found.');

  const isInvited = rfq.invitedSuppliers.some(
    (inv) => String(inv.supplierId) === String(supplier._id)
  );
  if (!isInvited && String(product.supplierId) !== String(supplier._id)) {
    throw new ApiError(403, 'You are not invited or authorized to quote for this RFQ item.');
  }

  const existing = await SupplierQuotation.findOne({
    quotationRequestId: rfq._id,
    supplierId: supplier._id,
    productId: product._id,
    status: { $nin: ['withdrawn', 'rejected'] },
  });
  if (existing) {
    throw new ApiError(409, 'You already have an active quotation for this RFQ item. Please revise it instead.');
  }

  const config = await PlatformConfig.findOne({ key: 'default' }).lean();
  const taxRate = config?.defaultTaxRate ?? 0.18;

  const pricing = calculateLinePricing({
    unitPrice: payload.unitPrice,
    quantity: payload.quantityOffered,
    customizationChargePerUnit: payload.customizationChargePerUnit || 0,
    packagingChargePerUnit: payload.packagingChargePerUnit || 0,
    deliveryCharge: payload.deliveryCharge || 0,
    taxRate,
  });

  const anomalyCheck = await checkQuotationAnomaly({
    unitPrice: payload.unitPrice,
    category: product.category,
    quantity: payload.quantityOffered,
    customizationChargePerUnit: payload.customizationChargePerUnit,
    packagingChargePerUnit: payload.packagingChargePerUnit,
    deliveryCharge: payload.deliveryCharge,
    productId: product._id,
  });

  const versionEntry = {
    version: 1,
    unitPrice: pricing.unitPrice,
    quantityOffered: pricing.quantity,
    customizationChargePerUnit: payload.customizationChargePerUnit || 0,
    packagingChargePerUnit: payload.packagingChargePerUnit || 0,
    deliveryCharge: payload.deliveryCharge || 0,
    productionDurationDays: payload.productionDurationDays,
    estimatedDeliveryDate: new Date(payload.estimatedDeliveryDate),
    validUntil: new Date(payload.validUntil),
    totalAmount: pricing.grandTotal,
    notes: payload.notes || '',
  };

  const quotation = await SupplierQuotation.create({
    quotationRequestId: rfq._id,
    companyId: rfq.companyId,
    supplierId: supplier._id,
    productId: product._id,
    unitPrice: pricing.unitPrice,
    quantityOffered: pricing.quantity,
    customizationChargePerUnit: payload.customizationChargePerUnit || 0,
    packagingChargePerUnit: payload.packagingChargePerUnit || 0,
    deliveryCharge: payload.deliveryCharge || 0,
    taxRate: pricing.taxRate,
    taxAmount: pricing.taxAmount,
    subtotalAmount: pricing.taxableAmount,
    totalAmount: pricing.grandTotal,
    productionDurationDays: payload.productionDurationDays,
    estimatedDeliveryDate: new Date(payload.estimatedDeliveryDate),
    validUntil: new Date(payload.validUntil),
    materialDetails: payload.materialDetails || product.materialComposition,
    sustainabilityEvidenceSummary: payload.sustainabilityEvidenceSummary || product.sustainabilityDetails,
    sustainabilityStatusSnapshot: product.sustainabilityStatus,
    sampleRequired: Boolean(payload.sampleRequired || product.sampleRequiredByDefault),
    notes: payload.notes || '',
    status: 'submitted',
    currentVersion: 1,
    versionHistory: [versionEntry],
    anomalyCheck,
  });

  // Update RFQ invitation status
  rfq.invitedSuppliers.forEach((inv) => {
    if (String(inv.supplierId) === String(supplier._id)) {
      inv.status = 'quoted';
      inv.respondedAt = new Date();
    }
  });
  rfq.status = 'partially_quoted';
  await rfq.save();

  await createNotification({
    recipientUserId: rfq.customerUserId,
    recipientRole: 'customer',
    type: 'NEW_QUOTATION',
    title: `Quotation Received for ${rfq.rfqNumber}`,
    message: `${supplier.businessName} submitted a quotation for ${product.name} (Total: ₹${pricing.grandTotal}).`,
    entityType: 'SupplierQuotation',
    entityId: quotation._id,
    actionUrl: `/customer/rfqs/${rfq._id}`,
  });

  if (anomalyCheck.isFlagged) {
    await notifyAdmins({
      type: 'ANOMALOUS_QUOTATION_FLAGGED',
      title: `Unusual Quotation Flagged (${rfq.rfqNumber})`,
      message: `${supplier.businessName}'s quote for ${product.name}: ${anomalyCheck.reason}`,
      entityType: 'SupplierQuotation',
      entityId: quotation._id,
      actionUrl: '/admin/analytics',
    });
  }

  await recordAuditLog({
    actorUserId: user._id,
    actorRole: user.role,
    action: 'QUOTATION_SUBMITTED',
    entityType: 'SupplierQuotation',
    entityId: quotation._id,
    summary: `Supplier ${supplier.businessName} submitted quote v1 for RFQ ${rfq.rfqNumber}.`,
  });

  return quotation;
};

export const reviseSupplierQuotation = async ({ user, supplier, quotationId, payload }) => {
  const quotation = await SupplierQuotation.findById(quotationId);
  if (!quotation) throw new ApiError(404, 'Quotation not found.');
  if (String(quotation.supplierId) !== String(supplier._id)) {
    throw new ApiError(403, 'You can only revise your own quotations.');
  }
  if (quotation.isLocked || quotation.status === 'accepted') {
    throw new ApiError(400, 'Accepted quotations are locked and cannot be silently modified.');
  }
  if (['withdrawn', 'rejected', 'expired'].includes(quotation.status)) {
    throw new ApiError(400, `Cannot revise a quotation with status "${quotation.status}".`);
  }

  const nextUnitPrice = payload.unitPrice ?? quotation.unitPrice;
  const nextQty = payload.quantityOffered ?? quotation.quantityOffered;
  const nextCustom = payload.customizationChargePerUnit ?? quotation.customizationChargePerUnit;
  const nextPack = payload.packagingChargePerUnit ?? quotation.packagingChargePerUnit;
  const nextDelivery = payload.deliveryCharge ?? quotation.deliveryCharge;

  const pricing = calculateLinePricing({
    unitPrice: nextUnitPrice,
    quantity: nextQty,
    customizationChargePerUnit: nextCustom,
    packagingChargePerUnit: nextPack,
    deliveryCharge: nextDelivery,
    taxRate: quotation.taxRate,
  });

  const nextVersion = quotation.currentVersion + 1;
  quotation.unitPrice = pricing.unitPrice;
  quotation.quantityOffered = pricing.quantity;
  quotation.customizationChargePerUnit = nextCustom;
  quotation.packagingChargePerUnit = nextPack;
  quotation.deliveryCharge = nextDelivery;
  quotation.taxAmount = pricing.taxAmount;
  quotation.subtotalAmount = pricing.taxableAmount;
  quotation.totalAmount = pricing.grandTotal;
  if (payload.productionDurationDays) quotation.productionDurationDays = payload.productionDurationDays;
  if (payload.estimatedDeliveryDate) quotation.estimatedDeliveryDate = new Date(payload.estimatedDeliveryDate);
  if (payload.validUntil) quotation.validUntil = new Date(payload.validUntil);
  if (payload.notes !== undefined) quotation.notes = payload.notes;
  quotation.status = 'revised';
  quotation.currentVersion = nextVersion;

  quotation.versionHistory.push({
    version: nextVersion,
    unitPrice: quotation.unitPrice,
    quantityOffered: quotation.quantityOffered,
    customizationChargePerUnit: quotation.customizationChargePerUnit,
    packagingChargePerUnit: quotation.packagingChargePerUnit,
    deliveryCharge: quotation.deliveryCharge,
    productionDurationDays: quotation.productionDurationDays,
    estimatedDeliveryDate: quotation.estimatedDeliveryDate,
    validUntil: quotation.validUntil,
    totalAmount: quotation.totalAmount,
    notes: quotation.notes,
  });

  await quotation.save();

  await recordAuditLog({
    actorUserId: user._id,
    actorRole: user.role,
    action: 'QUOTATION_REVISED',
    entityType: 'SupplierQuotation',
    entityId: quotation._id,
    summary: `Supplier revised quotation to v${nextVersion} (Total ₹${quotation.totalAmount}).`,
  });

  return quotation;
};

export const withdrawSupplierQuotation = async ({ user, supplier, quotationId }) => {
  const quotation = await SupplierQuotation.findById(quotationId);
  if (!quotation) throw new ApiError(404, 'Quotation not found.');
  if (String(quotation.supplierId) !== String(supplier._id)) {
    throw new ApiError(403, 'You can only withdraw your own quotations.');
  }
  if (quotation.isLocked || quotation.status === 'accepted') {
    throw new ApiError(400, 'Accepted quotations cannot be withdrawn.');
  }

  quotation.status = 'withdrawn';
  await quotation.save();

  await recordAuditLog({
    actorUserId: user._id,
    actorRole: user.role,
    action: 'QUOTATION_WITHDRAWN',
    entityType: 'SupplierQuotation',
    entityId: quotation._id,
    summary: `Supplier ${supplier.businessName} withdrew quotation.`,
  });

  return quotation;
};

export const compareQuotationsForRequest = async ({ user, requestId }) => {
  const rfq = await QuotationRequest.findById(requestId).populate('requirementId').lean();
  if (!rfq) throw new ApiError(404, 'Quotation request not found.');
  if (user.role === 'supplier') {
    throw new ApiError(403, 'Suppliers cannot view competing supplier quotations.');
  }
  if (user.role === 'customer' && String(rfq.companyId) !== String(user.companyId)) {
    throw new ApiError(403, 'Unauthorized access to this quotation request.');
  }

  // Mark expired quotes cleanly
  await SupplierQuotation.updateMany(
    {
      quotationRequestId: rfq._id,
      status: { $in: ['submitted', 'revised'] },
      validUntil: { $lt: new Date() },
    },
    { $set: { status: 'expired' } }
  );

  const quotations = await SupplierQuotation.find({ quotationRequestId: rfq._id })
    .populate('supplierId')
    .populate('productId')
    .lean();

  const itemComparisons = [];
  for (const item of rfq.items) {
    const lineQuotes = quotations.filter(
      (q) => String(q.productId?._id || q.productId) === String(item.productId)
    );

    const rankingResult = await rankSupplierQuotations({
      quotations: lineQuotes,
      requiredQuantity: item.requiredQuantity,
      deliveryDeadline: rfq.deliveryDeadline,
      requireVerifiedSustainability: rfq.sustainabilityConditions?.requireVerifiedEvidence,
    });

    const enrichedQuotes = await Promise.all(
      rankingResult.rankedQuotations.map(async (rq) => {
        const rawQuote = lineQuotes.find((q) => String(q._id) === String(rq.quotationId));
        const riskEval = await evaluateProcurementRisks({
          quotation: rawQuote,
          supplier: rawQuote.supplierId,
          product: rawQuote.productId,
          requirement: rfq.requirementId,
          allocatedQuantity: Math.min(item.requiredQuantity, rawQuote.quantityOffered),
        });
        return {
          ...rq,
          riskEvaluation: riskEval,
        };
      })
    );

    itemComparisons.push({
      productId: item.productId,
      productName: item.productName,
      requiredQuantity: item.requiredQuantity,
      weights: rankingResult.weights,
      quotations: enrichedQuotes,
    });
  }

  return {
    rfq,
    itemComparisons,
  };
};
