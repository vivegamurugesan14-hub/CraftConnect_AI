import CompanyApproval from '../models/CompanyApproval.js';
import MasterOrder from '../models/MasterOrder.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { recordAuditLog } from '../services/auditService.js';

export const listCompanyApprovals = asyncHandler(async (req, res) => {
  const filter = req.user.role === 'admin' ? {} : { companyId: req.user.companyId };
  const approvals = await CompanyApproval.find(filter)
    .populate('masterOrderId', 'orderNumber totalAmount status expectedDeliveryDate')
    .populate('requestedByUserId', 'fullName email')
    .sort({ createdAt: -1 })
    .lean();

  res.json({ success: true, data: approvals });
});

export const decideCompanyApproval = asyncHandler(async (req, res) => {
  const { status, rejectionReason = '' } = req.body;
  if (!['approved', 'rejected'].includes(status)) {
    throw new ApiError(400, 'Status must be "approved" or "rejected".');
  }

  const approval = await CompanyApproval.findById(req.params.id);
  if (!approval) throw new ApiError(404, 'Company approval record not found.');

  if (req.user.role !== 'admin') {
    if (String(approval.companyId) !== String(req.user.companyId)) {
      throw new ApiError(403, 'Unauthorized.');
    }
    if (!['company_admin', 'authorized_approver'].includes(req.user.companyRole)) {
      throw new ApiError(403, 'Only Company Administrators or Authorized Approvers can approve threshold orders.');
    }
  }

  if (status === 'rejected' && !rejectionReason.trim()) {
    throw new ApiError(400, 'Rejection reason is required.');
  }

  approval.status = status;
  approval.approverUserId = req.user._id;
  approval.approverName = req.user.fullName;
  approval.decisionTimestamp = new Date();
  approval.rejectionReason = status === 'rejected' ? rejectionReason : '';
  approval.history.push({
    action: status,
    actorUserId: req.user._id,
    notes: status === 'rejected' ? rejectionReason : 'Approved within corporate governance workflow.',
  });
  await approval.save();

  const masterOrder = await MasterOrder.findById(approval.masterOrderId);
  if (masterOrder) {
    masterOrder.companyApprovalStatus = status;
    if (status === 'approved' && masterOrder.status === 'Quotation Approved') {
      masterOrder.status = 'Supplier Orders Sent';
    } else if (status === 'rejected') {
      masterOrder.status = 'Cancelled';
    }
    masterOrder.statusHistory.push({
      status: masterOrder.status,
      changedBy: req.user._id,
      reason: `Company approval ${status} by ${req.user.fullName}`,
    });
    await masterOrder.save();
  }

  await recordAuditLog({
    actorUserId: req.user._id,
    actorRole: req.user.role,
    action: `COMPANY_APPROVAL_${status.toUpperCase()}`,
    entityType: 'CompanyApproval',
    entityId: approval._id,
    summary: `Corporate threshold approval ${status} for order ${masterOrder?.orderNumber || approval.masterOrderId}.`,
  });

  res.json({ success: true, message: `Company approval ${status}.`, data: approval });
});
