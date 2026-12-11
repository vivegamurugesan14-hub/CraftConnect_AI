import crypto from 'crypto';
import MasterOrder from '../models/MasterOrder.js';
import PurchaseOrder from '../models/PurchaseOrder.js';
import QuotationRequest from '../models/QuotationRequest.js';
import SupplierQuotation from '../models/SupplierQuotation.js';
import Company from '../models/Company.js';
import CompanyApproval from '../models/CompanyApproval.js';
import Supplier from '../models/Supplier.js';
import Product from '../models/Product.js';
import Inspection from '../models/Inspection.js';
import Review from '../models/Review.js';
import Requirement from '../models/Requirement.js';
import { ApiError } from '../utils/ApiError.js';
import { calculateLinePricing, roundMoney } from '../utils/priceCalculator.js';
import {
  completeCapacityForPurchaseOrder,
  releaseCapacityForPurchaseOrder,
  reserveCapacityForPurchaseOrder,
} from './capacityService.js';
import { evaluateProcurementRisks } from './riskEngineService.js';
import { findEligibleSuppliersForProductLine } from './supplierMatchingService.js';
import { createNotification, notifyAdmins } from './notificationService.js';
import { recordAuditLog } from './auditService.js';

const generateOrderCode = (prefix) => {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const rand = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `${prefix}-${datePart}-${rand}`;
};

// Strict state transitions for Purchase Orders
export const ALLOWED_PO_TRANSITIONS = {
  Sent: ['Accepted', 'Rejected', 'Cancelled'],
  Accepted: ['Sample Pending', 'Production In Progress', 'Cancelled'],
  'Sample Pending': ['Sample Approved', 'Rework Required', 'Cancelled'],
  'Sample Approved': ['Production In Progress', 'Cancelled'],
  'Production In Progress': ['Ready For Collection', 'Dispatched', 'Rework Required', 'Cancelled'],
  'Ready For Collection': ['Collected', 'Dispatched', 'Quality Inspection'],
  Collected: ['Quality Inspection'],
  'Quality Inspection': ['Completed', 'Rework Required', 'Replacement Required'],
  'Rework Required': ['Sample Pending', 'Production In Progress', 'Replacement Required', 'Cancelled'],
  'Replacement Required': ['Cancelled'],
  Dispatched: ['Delivered', 'Quality Inspection'],
  Delivered: ['Completed', 'Quality Inspection'],
  Completed: [],
  Rejected: [],
  Cancelled: [],
};

export const deriveMasterOrderStatus = (masterOrder, purchaseOrders) => {
  if (!purchaseOrders || purchaseOrders.length === 0) return masterOrder.status;
  if (masterOrder.status === 'Cancelled') return 'Cancelled';

  const activePOs = purchaseOrders.filter((po) => po.status !== 'Cancelled' && po.status !== 'Rejected');
  if (activePOs.length === 0) return 'Replacement Required';

  const statuses = activePOs.map((po) => po.status);

  if (statuses.some((s) => s === 'Replacement Required')) return 'Replacement Required';
  if (statuses.some((s) => s === 'Rework Required')) return 'Rework Required';
  if (statuses.every((s) => s === 'Completed')) {
    if (masterOrder.fulfillmentMode === 'hamper_assembly' && masterOrder.hamperAssemblyStatus !== 'completed') {
      return masterOrder.hamperAssemblyStatus === 'in_progress' ? 'Hamper Assembly' : 'Quality Inspection';
    }
    return 'Completed';
  }
  if (statuses.every((s) => ['Delivered', 'Completed'].includes(s))) {
    if (masterOrder.fulfillmentMode === 'hamper_assembly' && masterOrder.hamperAssemblyStatus !== 'completed') {
      return 'Hamper Assembly';
    }
    return 'Delivered';
  }
  if (statuses.every((s) => ['Dispatched', 'Delivered', 'Completed'].includes(s))) return 'Dispatched';
  if (statuses.some((s) => s === 'Quality Inspection')) return 'Quality Inspection';
  if (statuses.every((s) => ['Collected', 'Quality Inspection', 'Dispatched', 'Delivered', 'Completed'].includes(s))) {
    return 'Products Collected';
  }
  if (statuses.some((s) => ['Production In Progress', 'Ready For Collection', 'Collected'].includes(s))) {
    return 'Production In Progress';
  }
  if (statuses.every((s) => ['Accepted', 'Sample Pending', 'Sample Approved'].includes(s))) {
    return 'Suppliers Accepted';
  }
  if (statuses.some((s) => s === 'Sent')) return 'Supplier Orders Sent';
  return masterOrder.status;
};

export const recalculateSupplierPerformance = async (supplierId) => {
  const completedPOs = await PurchaseOrder.find({
    supplierId,
    status: { $in: ['Completed', 'Delivered', 'Cancelled', 'Rejected'] },
  }).lean();

  const finishedCount = completedPOs.filter((po) => ['Completed', 'Delivered'].includes(po.status)).length;

  if (finishedCount < 2) {
    return Supplier.findByIdAndUpdate(
      supplierId,
      {
        performanceMetrics: {
          hasSufficientHistory: false,
          completedOrderCount: finishedCount,
          onTimeDeliveryRate: null,
          orderCompletionRate: null,
          qualityInspectionPassRate: null,
          averageRating: null,
          cancellationRate: null,
          lastCalculatedAt: new Date(),
        },
      },
      { new: true }
    );
  }

  const totalHandled = completedPOs.length;
  const onTimeCount = completedPOs.filter((po) => {
    if (!['Completed', 'Delivered'].includes(po.status)) return false;
    const completedAt = po.actualCompletedDate || po.dispatchDetails?.deliveredAt || po.updatedAt;
    return new Date(completedAt) <= new Date(po.productionDeadline);
  }).length;

  const cancelledCount = completedPOs.filter((po) => ['Cancelled', 'Rejected'].includes(po.status)).length;

  const inspections = await Inspection.find({ supplierId }).lean();
  const passRate =
    inspections.length > 0
      ? (inspections.filter((i) => i.result === 'passed').length / inspections.length) * 100
      : 100;

  const reviews = await Review.find({ supplierId }).lean();
  const avgRating =
    reviews.length > 0
      ? reviews.reduce((acc, r) => acc + r.supplierRating, 0) / reviews.length
      : null;

  return Supplier.findByIdAndUpdate(
    supplierId,
    {
      performanceMetrics: {
        hasSufficientHistory: true,
        completedOrderCount: finishedCount,
        onTimeDeliveryRate: Number(((onTimeCount / finishedCount) * 100).toFixed(1)),
        orderCompletionRate: Number(((finishedCount / totalHandled) * 100).toFixed(1)),
        qualityInspectionPassRate: Number(passRate.toFixed(1)),
        averageRating: avgRating !== null ? Number(avgRating.toFixed(2)) : null,
        cancellationRate: Number(((cancelledCount / totalHandled) * 100).toFixed(1)),
        lastCalculatedAt: new Date(),
      },
    },
    { new: true }
  );
};

export const createBulkCorporateOrder = async ({ user, payload }) => {
  const rfq = await QuotationRequest.findById(payload.quotationRequestId).populate('requirementId');
  if (!rfq) throw new ApiError(404, 'Quotation request not found.');
  if (user.role !== 'admin' && String(rfq.companyId) !== String(user.companyId)) {
    throw new ApiError(403, 'Unauthorized access to this quotation request.');
  }
  if (rfq.status === 'selected' || rfq.status === 'closed') {
    throw new ApiError(400, 'An order has already been created from this RFQ.');
  }

  const company = await Company.findById(rfq.companyId).lean();
  if (!company) throw new ApiError(404, 'Corporate company profile not found.');

  // Validate product-line selections & collaborative fulfillment explicit flag
  const productAllocations = new Map();
  for (const sel of payload.selections) {
    const list = productAllocations.get(sel.productId) || [];
    list.push(sel);
    productAllocations.set(sel.productId, list);
  }

  for (const [productId, sels] of productAllocations.entries()) {
    if (sels.length > 1 && !sels.every((s) => s.isCollaborative)) {
      throw new ApiError(
        400,
        `Multiple suppliers for product ${productId} require explicit collaborative fulfillment approval.`
      );
    }
    if (sels.length > 1) {
      const leadCount = sels.filter((s) => s.isLeadSupplier).length;
      if (leadCount !== 1) {
        throw new ApiError(400, 'Collaborative fulfillment requires exactly one designated lead supplier.');
      }
    }
  }

  const masterLines = [];
  const poBlueprints = [];
  let subtotalAmount = 0;
  let taxAmount = 0;
  let maxDeliveryDate = new Date(rfq.deliveryDeadline);

  for (const sel of payload.selections) {
    const quotation = await SupplierQuotation.findById(sel.quotationId);
    if (!quotation) throw new ApiError(404, `Quotation ${sel.quotationId} not found.`);
    if (String(quotation.quotationRequestId) !== String(rfq._id)) {
      throw new ApiError(400, 'Quotation does not belong to this RFQ.');
    }

    const supplier = await Supplier.findById(quotation.supplierId).lean();
    const product = await Product.findById(quotation.productId).lean();
    if (!supplier || !product) throw new ApiError(404, 'Supplier or product missing.');

    const rfqItem = rfq.items.find((i) => String(i.productId) === String(sel.productId));
    const allocatedQuantity = sel.allocatedQuantity || rfqItem?.requiredQuantity || quotation.quantityOffered;

    if (allocatedQuantity > quotation.quantityOffered) {
      throw new ApiError(
        400,
        `Allocated quantity (${allocatedQuantity}) exceeds supplier offered quantity (${quotation.quantityOffered}).`
      );
    }

    // Run mandatory procurement risk & eligibility validation
    const riskEval = await evaluateProcurementRisks({
      quotation,
      supplier,
      product,
      requirement: rfq.requirementId,
      allocatedQuantity,
    });

    if (!riskEval.canProceed) {
      throw new ApiError(
        400,
        `Quotation ${quotation._id} failed mandatory procurement checks: ${riskEval.blockingIssues
          .map((b) => b.message)
          .join('; ')}`
      );
    }

    const pricing = calculateLinePricing({
      unitPrice: quotation.unitPrice,
      quantity: allocatedQuantity,
      customizationChargePerUnit: quotation.customizationChargePerUnit,
      packagingChargePerUnit: quotation.packagingChargePerUnit,
      deliveryCharge: quotation.deliveryCharge,
      taxRate: quotation.taxRate,
    });

    subtotalAmount = roundMoney(subtotalAmount + pricing.taxableAmount);
    taxAmount = roundMoney(taxAmount + pricing.taxAmount);

    if (new Date(quotation.estimatedDeliveryDate) > maxDeliveryDate) {
      maxDeliveryDate = new Date(quotation.estimatedDeliveryDate);
    }

    masterLines.push({
      productId: product._id,
      productName: product.name,
      supplierId: supplier._id,
      supplierName: supplier.businessName,
      quotationId: quotation._id,
      quantity: allocatedQuantity,
      unitPrice: pricing.unitPrice,
      customizationTotal: pricing.customizationTotal,
      packagingTotal: pricing.packagingTotal,
      logisticsTotal: pricing.logisticsTotal,
      taxAmount: pricing.taxAmount,
      lineGrandTotal: pricing.grandTotal,
    });

    const groupSels = productAllocations.get(sel.productId) || [];
    const leadSel = groupSels.find((s) => s.isLeadSupplier) || sel;
    let leadSupplierId = supplier._id;
    if (groupSels.length > 1) {
      const leadQuote = await SupplierQuotation.findById(leadSel.quotationId).lean();
      if (leadQuote) leadSupplierId = leadQuote.supplierId;
    }

    poBlueprints.push({
      quotation,
      supplier,
      product,
      allocatedQuantity,
      pricing,
      isCollaborative: groupSels.length > 1,
      isLeadSupplier: sel.isLeadSupplier !== false,
      leadSupplierId,
    });
  }

  const discount = roundMoney(Math.min(subtotalAmount, Math.max(0, Number(payload.discountAmount) || 0)));
  const totalAmount = roundMoney(subtotalAmount - discount + taxAmount);

  // Check optional Company Approval threshold
  const requiresCompanyApproval = Boolean(
    company.approvalSettings?.requireApprovalAboveThreshold &&
      totalAmount > (company.approvalSettings?.approvalThresholdAmount || 0)
  );

  const uniqueSuppliers = new Set(poBlueprints.map((b) => String(b.supplier._id)));
  const fulfillmentMode =
    payload.fulfillmentMode ||
    (poBlueprints.some((b) => b.isCollaborative)
      ? 'collaborative'
      : masterLines.length > 1 || uniqueSuppliers.size > 1
        ? 'hamper_assembly'
        : 'direct_single');

  const initialMasterStatus = requiresCompanyApproval ? 'Quotation Approved' : 'Supplier Orders Sent';

  const masterOrder = await MasterOrder.create({
    orderNumber: generateOrderCode('ORD'),
    companyId: company._id,
    customerUserId: user._id,
    requirementId: rfq.requirementId?._id || rfq.requirementId || null,
    hamperId: rfq.hamperId || null,
    quotationRequestId: rfq._id,
    lines: masterLines,
    subtotalAmount,
    discountAmount: discount,
    taxAmount,
    totalAmount,
    deliveryAddress: payload.deliveryAddress,
    fulfillmentMode,
    hamperAssemblyStatus: fulfillmentMode === 'direct_single' ? 'not_required' : 'pending',
    expectedDeliveryDate: maxDeliveryDate,
    requiresCompanyApproval,
    companyApprovalStatus: requiresCompanyApproval ? 'pending' : 'not_required',
    status: initialMasterStatus,
    statusHistory: [
      {
        status: initialMasterStatus,
        changedBy: user._id,
        reason: requiresCompanyApproval
          ? 'Awaiting authorized company approver sign-off due to budget threshold.'
          : 'Bulk order created and purchase orders dispatched to selected suppliers.',
      },
    ],
  });

  if (requiresCompanyApproval) {
    await CompanyApproval.create({
      companyId: company._id,
      masterOrderId: masterOrder._id,
      requestedByUserId: user._id,
      orderAmount: totalAmount,
      configuredThreshold: company.approvalSettings.approvalThresholdAmount,
      status: 'pending',
      history: [
        {
          action: 'requested',
          actorUserId: user._id,
          notes: `Order total ₹${totalAmount} exceeds company threshold ₹${company.approvalSettings.approvalThresholdAmount}.`,
        },
      ],
    });
  }

  // Create individual Purchase Orders & reserve supplier capacity atomically
  const createdPOs = [];
  for (const bp of poBlueprints) {
    const po = await PurchaseOrder.create({
      poNumber: generateOrderCode('PO'),
      masterOrderId: masterOrder._id,
      companyId: company._id,
      supplierId: bp.supplier._id,
      productId: bp.product._id,
      quotationId: bp.quotation._id,
      productNameSnapshot: bp.product.name,
      allocatedQuantity: bp.allocatedQuantity,
      pricingSnapshot: {
        unitPrice: bp.pricing.unitPrice,
        customizationChargePerUnit: bp.quotation.customizationChargePerUnit,
        packagingChargePerUnit: bp.quotation.packagingChargePerUnit,
        deliveryCharge: bp.quotation.deliveryCharge,
        taxAmount: bp.pricing.taxAmount,
        totalAmount: bp.pricing.grandTotal,
      },
      isCollaborative: bp.isCollaborative,
      isLeadSupplier: bp.isLeadSupplier,
      leadSupplierId: bp.leadSupplierId,
      sampleApprovalRequired: Boolean(bp.quotation.sampleRequired || bp.product.sampleRequiredByDefault),
      sampleApproved: false,
      capacityReserved: bp.allocatedQuantity,
      productionDeadline: bp.quotation.estimatedDeliveryDate,
      expectedCompletionDate: bp.quotation.estimatedDeliveryDate,
      status: 'Sent',
      statusHistory: [
        {
          status: 'Sent',
          changedBy: user._id,
          reason: 'Purchase order created from approved supplier quotation.',
        },
      ],
    });

    try {
      await reserveCapacityForPurchaseOrder({
        supplierId: bp.supplier._id,
        purchaseOrderId: po._id,
        productId: bp.product._id,
        quantity: bp.allocatedQuantity,
        expectedCompletionDate: bp.quotation.estimatedDeliveryDate,
      });
    } catch (capErr) {
      // Rollback created POs and master order if capacity reservation fails
      await Promise.all(
        createdPOs.map((prevPo) =>
          releaseCapacityForPurchaseOrder({ supplierId: prevPo.supplierId, purchaseOrderId: prevPo._id })
        )
      );
      await PurchaseOrder.deleteMany({ masterOrderId: masterOrder._id });
      await MasterOrder.findByIdAndDelete(masterOrder._id);
      throw capErr;
    }

    // Lock accepted quotation
    bp.quotation.status = 'accepted';
    bp.quotation.isLocked = true;
    await bp.quotation.save();

    createdPOs.push(po);

    await createNotification({
      recipientUserId: bp.supplier.userId,
      recipientRole: 'supplier',
      type: 'PURCHASE_ORDER_RECEIVED',
      title: `New Purchase Order: ${po.poNumber}`,
      message: `You received a bulk PO for ${bp.allocatedQuantity} units of ${bp.product.name}.`,
      entityType: 'PurchaseOrder',
      entityId: po._id,
      actionUrl: '/supplier/orders',
    });
  }

  // Reject unselected competing quotes for this RFQ
  const selectedIds = payload.selections.map((s) => s.quotationId);
  await SupplierQuotation.updateMany(
    {
      quotationRequestId: rfq._id,
      _id: { $nin: selectedIds },
      status: { $in: ['submitted', 'revised'] },
    },
    { $set: { status: 'rejected' } }
  );

  rfq.status = 'selected';
  await rfq.save();
  if (rfq.requirementId) {
    await Requirement.findByIdAndUpdate(rfq.requirementId._id || rfq.requirementId, { status: 'ordered' });
  }

  await recordAuditLog({
    actorUserId: user._id,
    actorRole: user.role,
    action: 'MASTER_ORDER_CREATED',
    entityType: 'MasterOrder',
    entityId: masterOrder._id,
    summary: `Created Master Order ${masterOrder.orderNumber} with ${createdPOs.length} Purchase Orders (Total ₹${totalAmount}).`,
  });

  return { masterOrder, purchaseOrders: createdPOs };
};

export const transitionPurchaseOrderStatus = async ({
  user,
  purchaseOrderId,
  nextStatus,
  reason = '',
  expectedCompletionDate = null,
  dispatchDetails = null,
  deliveredQuantity = null,
}) => {
  const po = await PurchaseOrder.findById(purchaseOrderId);
  if (!po) throw new ApiError(404, 'Purchase order not found.');

  if (user.role === 'supplier' && String(po.supplierId) !== String(user.supplierId)) {
    throw new ApiError(403, 'Suppliers can only update their own purchase orders.');
  }

  const allowed = ALLOWED_PO_TRANSITIONS[po.status] || [];
  if (!allowed.includes(nextStatus)) {
    throw new ApiError(
      400,
      `Invalid status transition from "${po.status}" to "${nextStatus}". Allowed: ${allowed.join(', ') || 'none'}.`
    );
  }

  // Mandatory sample approval check before bulk production
  if (nextStatus === 'Production In Progress' && po.sampleApprovalRequired && !po.sampleApproved) {
    throw new ApiError(
      400,
      'Mandatory sample approval is required before starting bulk production.'
    );
  }

  const masterOrder = await MasterOrder.findById(po.masterOrderId);
  if (
    masterOrder?.requiresCompanyApproval &&
    masterOrder.companyApprovalStatus !== 'approved' &&
    nextStatus === 'Production In Progress'
  ) {
    throw new ApiError(400, 'Company threshold approval must be completed before production begins.');
  }

  po.status = nextStatus;
  if (expectedCompletionDate) po.expectedCompletionDate = new Date(expectedCompletionDate);
  if (deliveredQuantity !== null && deliveredQuantity !== undefined) {
    po.deliveredQuantity = Number(deliveredQuantity);
  }
  if (dispatchDetails) {
    po.dispatchDetails = {
      ...po.dispatchDetails,
      ...dispatchDetails,
      ...(nextStatus === 'Dispatched' ? { dispatchedAt: new Date() } : {}),
      ...(nextStatus === 'Delivered' ? { deliveredAt: new Date() } : {}),
    };
  }
  if (['Completed', 'Delivered'].includes(nextStatus) && !po.actualCompletedDate) {
    po.actualCompletedDate = new Date();
  }

  po.statusHistory.push({
    status: nextStatus,
    changedBy: user._id,
    reason,
  });
  await po.save();

  // Capacity lifecycle management
  if (['Cancelled', 'Rejected'].includes(nextStatus)) {
    await releaseCapacityForPurchaseOrder({ supplierId: po.supplierId, purchaseOrderId: po._id });
  } else if (nextStatus === 'Completed') {
    await completeCapacityForPurchaseOrder({ supplierId: po.supplierId, purchaseOrderId: po._id });
  }

  // Derive MasterOrder status
  if (masterOrder) {
    const allPOs = await PurchaseOrder.find({ masterOrderId: masterOrder._id });
    const derivedStatus = deriveMasterOrderStatus(masterOrder, allPOs);
    if (derivedStatus !== masterOrder.status) {
      masterOrder.status = derivedStatus;
      masterOrder.statusHistory.push({
        status: derivedStatus,
        changedBy: user._id,
        reason: `Derived from PO ${po.poNumber} -> ${nextStatus}`,
      });
      await masterOrder.save();
    }

    await createNotification({
      recipientUserId: masterOrder.customerUserId,
      recipientRole: 'customer',
      type: 'ORDER_MILESTONE_UPDATE',
      title: `Order ${masterOrder.orderNumber} Update`,
      message: `PO ${po.poNumber} (${po.productNameSnapshot}) moved to "${nextStatus}".`,
      entityType: 'MasterOrder',
      entityId: masterOrder._id,
      actionUrl: `/customer/orders/${masterOrder._id}`,
    });

    if (['Rejected', 'Replacement Required'].includes(nextStatus)) {
      await notifyAdmins({
        type: 'SUPPLIER_FAILURE_RECOVERY',
        title: `Supplier Recovery Needed (${po.poNumber})`,
        message: `PO ${po.poNumber} changed to ${nextStatus}. Reason: ${reason || 'N/A'}`,
        entityType: 'MasterOrder',
        entityId: masterOrder._id,
        actionUrl: '/admin/orders',
      });
    }
  }

  if (['Completed', 'Delivered', 'Cancelled', 'Rejected'].includes(nextStatus)) {
    await recalculateSupplierPerformance(po.supplierId);
  }

  await recordAuditLog({
    actorUserId: user._id,
    actorRole: user.role,
    action: 'PO_STATUS_UPDATED',
    entityType: 'PurchaseOrder',
    entityId: po._id,
    summary: `PO ${po.poNumber} transitioned to ${nextStatus}.`,
    metadata: { reason },
  });

  return { purchaseOrder: po, masterOrder };
};

export const findAlternativeSuppliersForFailedPO = async ({ purchaseOrderId }) => {
  const po = await PurchaseOrder.findById(purchaseOrderId).populate('masterOrderId').lean();
  if (!po) throw new ApiError(404, 'Purchase order not found.');

  const remainingQty = Math.max(1, po.allocatedQuantity - (po.deliveredQuantity || 0));
  const candidates = await findEligibleSuppliersForProductLine({
    productId: po.productId,
    requiredQuantity: remainingQty,
    deliveryDeadline: po.productionDeadline,
  });

  return {
    failedPurchaseOrder: po,
    remainingQuantity: remainingQty,
    alternatives: candidates.filter((c) => String(c.supplierId) !== String(po.supplierId)),
  };
};

export const replaceFailedPurchaseOrderSupplier = async ({
  user,
  failedPurchaseOrderId,
  replacementSupplierId,
  replacementProductId,
  reason = 'Supplier recovery replacement approved',
}) => {
  const failedPO = await PurchaseOrder.findById(failedPurchaseOrderId);
  if (!failedPO) throw new ApiError(404, 'Original purchase order not found.');

  const supplier = await Supplier.findById(replacementSupplierId).lean();
  if (!supplier || supplier.verificationStatus !== 'approved') {
    throw new ApiError(400, 'Replacement supplier must be verified and approved.');
  }

  const product = await Product.findById(replacementProductId || failedPO.productId).lean();
  if (!product || product.approvalStatus !== 'approved' || !product.isActive) {
    throw new ApiError(400, 'Replacement product must be active and approved.');
  }

  const remainingQuantity = Math.max(1, failedPO.allocatedQuantity - (failedPO.deliveredQuantity || 0));
  const pricing = calculateLinePricing({
    unitPrice: product.basePrice,
    quantity: remainingQuantity,
    customizationChargePerUnit: product.customizationAvailable ? product.customizationCharge : 0,
    taxRate: 0.18,
  });

  const newPO = await PurchaseOrder.create({
    poNumber: generateOrderCode('PO-REC'),
    masterOrderId: failedPO.masterOrderId,
    companyId: failedPO.companyId,
    supplierId: supplier._id,
    productId: product._id,
    quotationId: failedPO.quotationId,
    productNameSnapshot: product.name,
    allocatedQuantity: remainingQuantity,
    pricingSnapshot: {
      unitPrice: pricing.unitPrice,
      customizationChargePerUnit: product.customizationAvailable ? product.customizationCharge : 0,
      packagingChargePerUnit: 0,
      deliveryCharge: 0,
      taxAmount: pricing.taxAmount,
      totalAmount: pricing.grandTotal,
    },
    sampleApprovalRequired: product.sampleRequiredByDefault,
    capacityReserved: remainingQuantity,
    productionDeadline: failedPO.productionDeadline,
    expectedCompletionDate: new Date(Date.now() + product.productionTimeDays * 24 * 60 * 60 * 1000),
    status: 'Sent',
    replacesPurchaseOrderId: failedPO._id,
    statusHistory: [
      {
        status: 'Sent',
        changedBy: user._id,
        reason: `Replacement PO created: ${reason}`,
      },
    ],
  });

  await reserveCapacityForPurchaseOrder({
    supplierId: supplier._id,
    purchaseOrderId: newPO._id,
    productId: product._id,
    quantity: remainingQuantity,
    expectedCompletionDate: newPO.expectedCompletionDate,
  });

  // Cancel failed PO and release its capacity
  failedPO.status = 'Cancelled';
  failedPO.replacedByPurchaseOrderId = newPO._id;
  failedPO.statusHistory.push({
    status: 'Cancelled',
    changedBy: user._id,
    reason: `Replaced by ${newPO.poNumber}: ${reason}`,
  });
  await failedPO.save();
  await releaseCapacityForPurchaseOrder({ supplierId: failedPO.supplierId, purchaseOrderId: failedPO._id });

  const masterOrder = await MasterOrder.findById(failedPO.masterOrderId);
  if (masterOrder) {
    const allPOs = await PurchaseOrder.find({ masterOrderId: masterOrder._id });
    masterOrder.status = deriveMasterOrderStatus(masterOrder, allPOs);
    masterOrder.statusHistory.push({
      status: masterOrder.status,
      changedBy: user._id,
      reason: `Supplier replaced on ${failedPO.poNumber} -> ${newPO.poNumber}`,
    });
    await masterOrder.save();
  }

  await createNotification({
    recipientUserId: supplier.userId,
    recipientRole: 'supplier',
    type: 'PURCHASE_ORDER_RECEIVED',
    title: `Replacement Purchase Order: ${newPO.poNumber}`,
    message: `Assigned replacement PO for ${remainingQuantity} units of ${product.name}.`,
    entityType: 'PurchaseOrder',
    entityId: newPO._id,
    actionUrl: '/supplier/orders',
  });

  await recordAuditLog({
    actorUserId: user._id,
    actorRole: user.role,
    action: 'SUPPLIER_REPLACED',
    entityType: 'MasterOrder',
    entityId: failedPO.masterOrderId,
    summary: `Replaced supplier on PO ${failedPO.poNumber} with ${supplier.businessName} (${newPO.poNumber}).`,
    metadata: { reason, failedPOId: failedPO._id, newPOId: newPO._id },
  });

  return { failedPO, replacementPO: newPO, masterOrder };
};
