import Inspection from '../models/Inspection.js';
import PurchaseOrder from '../models/PurchaseOrder.js';
import MasterOrder from '../models/MasterOrder.js';
import Supplier from '../models/Supplier.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { deriveMasterOrderStatus, recalculateSupplierPerformance } from '../services/orderService.js';
import { completeCapacityForPurchaseOrder } from '../services/capacityService.js';
import { createNotification, notifyAdmins } from '../services/notificationService.js';
import { recordAuditLog } from '../services/auditService.js';

export const createInspection = asyncHandler(async (req, res) => {
  const data = req.body;
  const po = await PurchaseOrder.findById(data.purchaseOrderId);
  if (!po) throw new ApiError(404, 'Purchase order not found.');

  const masterOrder = await MasterOrder.findById(data.masterOrderId || po.masterOrderId);
  if (!masterOrder) throw new ApiError(404, 'Master order not found.');

  if (req.user.role === 'customer' && String(masterOrder.companyId) !== String(req.user.companyId)) {
    throw new ApiError(403, 'Unauthorized.');
  }

  const inspection = await Inspection.create({
    masterOrderId: masterOrder._id,
    purchaseOrderId: po._id,
    productId: po.productId,
    supplierId: po.supplierId,
    expectedQuantity: po.allocatedQuantity,
    receivedQuantity: data.receivedQuantity,
    passedQuantity: data.passedQuantity,
    failedQuantity: data.failedQuantity ?? Math.max(0, data.receivedQuantity - data.passedQuantity),
    result: data.result,
    qualityNotes: data.qualityNotes || '',
    evidenceImages: data.evidenceImages || [],
    inspectorUserId: req.user._id,
    inspectorName: req.user.fullName,
  });

  // Update PO status based on inspection outcome
  let nextPoStatus = 'Completed';
  if (data.result === 'rework_required') nextPoStatus = 'Rework Required';
  else if (data.result === 'replacement_required' || data.result === 'failed') nextPoStatus = 'Replacement Required';

  po.deliveredQuantity = data.passedQuantity;
  po.status = nextPoStatus;
  if (nextPoStatus === 'Completed') {
    po.actualCompletedDate = new Date();
    await completeCapacityForPurchaseOrder({ supplierId: po.supplierId, purchaseOrderId: po._id });
  }
  po.statusHistory.push({
    status: nextPoStatus,
    changedBy: req.user._id,
    reason: `Quality inspection result: ${data.result}. ${data.qualityNotes || ''}`,
  });
  await po.save();

  const allPOs = await PurchaseOrder.find({ masterOrderId: masterOrder._id });
  masterOrder.status = deriveMasterOrderStatus(masterOrder, allPOs);
  masterOrder.statusHistory.push({
    status: masterOrder.status,
    changedBy: req.user._id,
    reason: `Inspection recorded for ${po.poNumber}: ${data.result}`,
  });
  await masterOrder.save();

  const supplier = await Supplier.findById(po.supplierId).lean();
  if (supplier) {
    await createNotification({
      recipientUserId: supplier.userId,
      recipientRole: 'supplier',
      type: 'INSPECTION_RESULT',
      title: `Quality Inspection ${data.result.toUpperCase()} (${po.poNumber})`,
      message: `Passed: ${data.passedQuantity}/${po.allocatedQuantity}. Notes: ${data.qualityNotes || 'None'}`,
      entityType: 'Inspection',
      entityId: inspection._id,
      actionUrl: '/supplier/orders',
    });
  }

  if (data.result !== 'passed') {
    await notifyAdmins({
      type: 'INSPECTION_FAILURE',
      title: `Quality Inspection Issue (${po.poNumber})`,
      message: `Inspection marked "${data.result}" for ${po.productNameSnapshot}.`,
      entityType: 'Inspection',
      entityId: inspection._id,
      actionUrl: '/admin/orders',
    });
  }

  await recalculateSupplierPerformance(po.supplierId);

  await recordAuditLog({
    actorUserId: req.user._id,
    actorRole: req.user.role,
    action: 'QUALITY_INSPECTION_RECORDED',
    entityType: 'Inspection',
    entityId: inspection._id,
    summary: `Inspection for PO ${po.poNumber} resulted in "${data.result}".`,
  });

  res.status(201).json({
    success: true,
    message: 'Quality inspection recorded.',
    data: { inspection, purchaseOrder: po, masterOrder },
  });
});

export const getInspectionsByOrder = asyncHandler(async (req, res) => {
  const inspections = await Inspection.find({ masterOrderId: req.params.orderId })
    .populate('productId', 'name')
    .populate('supplierId', 'businessName')
    .sort({ inspectionDate: -1 })
    .lean();

  res.json({ success: true, data: inspections });
});
