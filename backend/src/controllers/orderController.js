import MasterOrder from '../models/MasterOrder.js';
import PurchaseOrder from '../models/PurchaseOrder.js';
import Company from '../models/Company.js';
import Inspection from '../models/Inspection.js';
import SampleApproval from '../models/SampleApproval.js';
import Payment from '../models/Payment.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  createBulkCorporateOrder,
  deriveMasterOrderStatus,
  findAlternativeSuppliersForFailedPO,
  replaceFailedPurchaseOrderSupplier,
  transitionPurchaseOrderStatus,
} from '../services/orderService.js';
import { releaseCapacityForPurchaseOrder } from '../services/capacityService.js';
import { generateMasterOrderPdfBuffer } from '../services/pdfService.js';
import { recordAuditLog } from '../services/auditService.js';

export const createOrder = asyncHandler(async (req, res) => {
  const result = await createBulkCorporateOrder({ user: req.user, payload: req.body });
  res.status(201).json({
    success: true,
    message: 'Master order and supplier purchase orders created.',
    data: result,
  });
});

export const listOrders = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.user.role === 'customer') {
    filter.companyId = req.user.companyId;
  } else if (req.user.role === 'supplier') {
    const pos = await PurchaseOrder.find({ supplierId: req.user.supplierId })
      .select('masterOrderId')
      .lean();
    filter._id = { $in: pos.map((p) => p.masterOrderId) };
  }

  const orders = await MasterOrder.find(filter).sort({ createdAt: -1 }).lean();
  res.json({ success: true, data: orders });
});

export const getOrderById = asyncHandler(async (req, res) => {
  const order = await MasterOrder.findById(req.params.id).lean();
  if (!order) throw new ApiError(404, 'Master order not found.');

  if (req.user.role === 'customer' && String(order.companyId) !== String(req.user.companyId)) {
    throw new ApiError(403, 'Unauthorized access to this corporate order.');
  }

  const poFilter = { masterOrderId: order._id };
  if (req.user.role === 'supplier') {
    poFilter.supplierId = req.user.supplierId;
  }

  const [purchaseOrders, inspections, samples, payments] = await Promise.all([
    PurchaseOrder.find(poFilter)
      .populate('supplierId', 'businessName category location verificationStatus')
      .populate('productId', 'name category')
      .lean(),
    Inspection.find({ masterOrderId: order._id }).sort({ inspectionDate: -1 }).lean(),
    SampleApproval.find({ masterOrderId: order._id }).sort({ createdAt: -1 }).lean(),
    req.user.role === 'supplier'
      ? Promise.resolve([])
      : Payment.find({ masterOrderId: order._id }).sort({ createdAt: -1 }).lean(),
  ]);

  if (req.user.role === 'supplier' && purchaseOrders.length === 0) {
    throw new ApiError(403, 'Unauthorized access to this order.');
  }

  res.json({
    success: true,
    data: {
      order,
      purchaseOrders,
      inspections,
      samples,
      payments,
    },
  });
});

export const listPurchaseOrders = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.user.role === 'supplier') filter.supplierId = req.user.supplierId;
  else if (req.user.role === 'customer') filter.companyId = req.user.companyId;
  if (req.query.masterOrderId) filter.masterOrderId = req.query.masterOrderId;

  const purchaseOrders = await PurchaseOrder.find(filter)
    .populate('masterOrderId', 'orderNumber status deliveryAddress expectedDeliveryDate')
    .populate('supplierId', 'businessName verificationStatus')
    .populate('productId', 'name category')
    .sort({ createdAt: -1 })
    .lean();

  res.json({ success: true, data: purchaseOrders });
});

export const updatePurchaseOrderStatus = asyncHandler(async (req, res) => {
  const { status, reason, expectedCompletionDate, dispatchDetails, deliveredQuantity } = req.body;
  const result = await transitionPurchaseOrderStatus({
    user: req.user,
    purchaseOrderId: req.params.id,
    nextStatus: status,
    reason,
    expectedCompletionDate,
    dispatchDetails,
    deliveredQuantity,
  });

  res.json({
    success: true,
    message: `Purchase order updated to "${status}".`,
    data: result,
  });
});

export const updateHamperAssemblyStatus = asyncHandler(async (req, res) => {
  const { hamperAssemblyStatus } = req.body;
  if (!['pending', 'in_progress', 'completed'].includes(hamperAssemblyStatus)) {
    throw new ApiError(400, 'Invalid assembly status.');
  }
  const order = await MasterOrder.findById(req.params.id);
  if (!order) throw new ApiError(404, 'Master order not found.');

  order.hamperAssemblyStatus = hamperAssemblyStatus;
  const pos = await PurchaseOrder.find({ masterOrderId: order._id });
  const derived = deriveMasterOrderStatus(order, pos);
  order.status = hamperAssemblyStatus === 'in_progress' ? 'Hamper Assembly' : derived;
  order.statusHistory.push({
    status: order.status,
    changedBy: req.user._id,
    reason: `Hamper assembly status updated to ${hamperAssemblyStatus}.`,
  });
  await order.save();

  res.json({ success: true, data: order });
});

export const downloadOrderPdf = asyncHandler(async (req, res) => {
  const order = await MasterOrder.findById(req.params.id).lean();
  if (!order) throw new ApiError(404, 'Order not found.');
  if (req.user.role === 'customer' && String(order.companyId) !== String(req.user.companyId)) {
    throw new ApiError(403, 'Unauthorized.');
  }

  const [company, purchaseOrders] = await Promise.all([
    Company.findById(order.companyId).lean(),
    PurchaseOrder.find({ masterOrderId: order._id }).lean(),
  ]);

  const pdfBuffer = await generateMasterOrderPdfBuffer({ order, company, purchaseOrders });
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${order.orderNumber}-quotation-summary.pdf"`);
  res.send(pdfBuffer);
});

export const addOrderException = asyncHandler(async (req, res) => {
  const { type, description } = req.body;
  if (!type || !description) {
    throw new ApiError(400, 'Exception type and description are required.');
  }
  const order = await MasterOrder.findById(req.params.id);
  if (!order) throw new ApiError(404, 'Master order not found.');

  if (req.user.role === 'customer' && String(order.companyId) !== String(req.user.companyId)) {
    throw new ApiError(403, 'Unauthorized.');
  }

  order.exceptions.push({
    type,
    description,
    initiatedBy: req.user._id,
    status: 'open',
  });
  await order.save();

  await recordAuditLog({
    actorUserId: req.user._id,
    actorRole: req.user.role,
    action: 'ORDER_EXCEPTION_LOGGED',
    entityType: 'MasterOrder',
    entityId: order._id,
    summary: `Exception (${type}) recorded on ${order.orderNumber}: ${description}`,
  });

  res.status(201).json({ success: true, message: 'Order exception recorded.', data: order });
});

export const getAlternativeSuppliers = asyncHandler(async (req, res) => {
  const result = await findAlternativeSuppliersForFailedPO({
    purchaseOrderId: req.params.poId,
  });
  res.json({ success: true, data: result });
});

export const approveSupplierReplacement = asyncHandler(async (req, res) => {
  const { replacementSupplierId, replacementProductId, reason } = req.body;
  if (!replacementSupplierId) throw new ApiError(400, 'replacementSupplierId is required.');

  const result = await replaceFailedPurchaseOrderSupplier({
    user: req.user,
    failedPurchaseOrderId: req.params.poId,
    replacementSupplierId,
    replacementProductId,
    reason,
  });

  res.status(201).json({
    success: true,
    message: 'Replacement supplier purchase order created and capacity updated.',
    data: result,
  });
});

export const cancelOrder = asyncHandler(async (req, res) => {
  const { reason = 'Cancelled by authorized request' } = req.body;
  const order = await MasterOrder.findById(req.params.id);
  if (!order) throw new ApiError(404, 'Order not found.');

  if (req.user.role === 'customer' && String(order.companyId) !== String(req.user.companyId)) {
    throw new ApiError(403, 'Unauthorized.');
  }
  if (['Completed', 'Cancelled'].includes(order.status)) {
    throw new ApiError(400, `Cannot cancel order in "${order.status}" state.`);
  }

  order.status = 'Cancelled';
  order.statusHistory.push({
    status: 'Cancelled',
    changedBy: req.user._id,
    reason,
  });
  await order.save();

  const pos = await PurchaseOrder.find({ masterOrderId: order._id });
  for (const po of pos) {
    if (!['Completed', 'Cancelled'].includes(po.status)) {
      po.status = 'Cancelled';
      po.statusHistory.push({ status: 'Cancelled', changedBy: req.user._id, reason });
      await po.save();
      await releaseCapacityForPurchaseOrder({ supplierId: po.supplierId, purchaseOrderId: po._id });
    }
  }

  await recordAuditLog({
    actorUserId: req.user._id,
    actorRole: req.user.role,
    action: 'ORDER_CANCELLED',
    entityType: 'MasterOrder',
    entityId: order._id,
    summary: `Master order ${order.orderNumber} cancelled: ${reason}`,
  });

  res.json({ success: true, message: 'Order cancelled and reserved capacities released.', data: order });
});
