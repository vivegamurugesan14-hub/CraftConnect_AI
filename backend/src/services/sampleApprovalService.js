import SampleApproval from '../models/SampleApproval.js';
import PurchaseOrder from '../models/PurchaseOrder.js';
import MasterOrder from '../models/MasterOrder.js';
import Supplier from '../models/Supplier.js';
import { ApiError } from '../utils/ApiError.js';
import { createNotification } from './notificationService.js';
import { recordAuditLog } from './auditService.js';

export const submitSampleForPurchaseOrder = async ({
  user,
  supplier,
  purchaseOrderId,
  sampleNotes = '',
  sampleImages = [],
}) => {
  const po = await PurchaseOrder.findById(purchaseOrderId);
  if (!po) throw new ApiError(404, 'Purchase order not found.');
  if (String(po.supplierId) !== String(supplier._id)) {
    throw new ApiError(403, 'You can only submit samples for your own purchase orders.');
  }

  const sample = await SampleApproval.create({
    masterOrderId: po.masterOrderId,
    purchaseOrderId: po._id,
    productId: po.productId,
    supplierId: po.supplierId,
    companyId: po.companyId,
    sampleNotes,
    sampleImages,
    status: 'pending_review',
    history: [
      {
        status: 'pending_review',
        actorUserId: user._id,
        notes: sampleNotes || 'Sample submitted by supplier for review.',
      },
    ],
  });

  po.status = 'Sample Pending';
  po.statusHistory.push({
    status: 'Sample Pending',
    changedBy: user._id,
    reason: 'Pre-production sample submitted for approval.',
  });
  await po.save();

  const masterOrder = await MasterOrder.findById(po.masterOrderId).lean();
  if (masterOrder) {
    await createNotification({
      recipientUserId: masterOrder.customerUserId,
      recipientRole: 'customer',
      type: 'SAMPLE_APPROVAL_REQUIRED',
      title: `Sample Ready for Review (${po.poNumber})`,
      message: `${supplier.businessName} submitted a sample for ${po.productNameSnapshot}.`,
      entityType: 'SampleApproval',
      entityId: sample._id,
      actionUrl: `/customer/orders/${masterOrder._id}`,
    });
  }

  await recordAuditLog({
    actorUserId: user._id,
    actorRole: user.role,
    action: 'SAMPLE_SUBMITTED',
    entityType: 'SampleApproval',
    entityId: sample._id,
    summary: `Sample submitted for PO ${po.poNumber}.`,
  });

  return sample;
};

export const reviewSampleApproval = async ({
  user,
  sampleId,
  status,
  rejectionReason = '',
}) => {
  if (!['approved', 'rejected'].includes(status)) {
    throw new ApiError(400, 'Sample review status must be "approved" or "rejected".');
  }
  if (status === 'rejected' && (!rejectionReason || rejectionReason.trim().length < 3)) {
    throw new ApiError(400, 'A rejection reason is required when rejecting a sample.');
  }

  const sample = await SampleApproval.findById(sampleId);
  if (!sample) throw new ApiError(404, 'Sample approval record not found.');

  if (user.role === 'customer' && String(sample.companyId) !== String(user.companyId)) {
    throw new ApiError(403, 'Unauthorized to review samples for another company.');
  }

  sample.status = status;
  sample.reviewedBy = user._id;
  sample.reviewedAt = new Date();
  sample.rejectionReason = status === 'rejected' ? rejectionReason : '';
  sample.history.push({
    status,
    actorUserId: user._id,
    notes: status === 'rejected' ? rejectionReason : 'Sample approved for bulk production.',
  });
  await sample.save();

  const po = await PurchaseOrder.findById(sample.purchaseOrderId);
  if (po) {
    if (status === 'approved') {
      po.sampleApproved = true;
      po.status = 'Sample Approved';
      po.statusHistory.push({
        status: 'Sample Approved',
        changedBy: user._id,
        reason: 'Sample approved.',
      });
    } else {
      po.sampleApproved = false;
      po.status = 'Rework Required';
      po.statusHistory.push({
        status: 'Rework Required',
        changedBy: user._id,
        reason: `Sample rejected: ${rejectionReason}`,
      });
    }
    await po.save();
  }

  const supplier = await Supplier.findById(sample.supplierId).lean();
  if (supplier) {
    await createNotification({
      recipientUserId: supplier.userId,
      recipientRole: 'supplier',
      type: 'SAMPLE_APPROVAL_RESULT',
      title: `Sample ${status === 'approved' ? 'Approved' : 'Rejected'} (${po?.poNumber || ''})`,
      message:
        status === 'approved'
          ? 'Your sample has been approved. You may proceed to bulk production.'
          : `Sample rejected: ${rejectionReason}`,
      entityType: 'SampleApproval',
      entityId: sample._id,
      actionUrl: '/supplier/orders',
    });
  }

  await recordAuditLog({
    actorUserId: user._id,
    actorRole: user.role,
    action: status === 'approved' ? 'SAMPLE_APPROVED' : 'SAMPLE_REJECTED',
    entityType: 'SampleApproval',
    entityId: sample._id,
    summary: `Sample ${status} for PO ${po?.poNumber || sample.purchaseOrderId}.`,
  });

  return sample;
};
