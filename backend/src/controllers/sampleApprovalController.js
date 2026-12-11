import SampleApproval from '../models/SampleApproval.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { reviewSampleApproval, submitSampleForPurchaseOrder } from '../services/sampleApprovalService.js';

export const createSampleSubmission = asyncHandler(async (req, res) => {
  const { purchaseOrderId, sampleNotes = '', sampleImages = [] } = req.body;
  if (!purchaseOrderId) throw new ApiError(400, 'purchaseOrderId is required.');

  const sample = await submitSampleForPurchaseOrder({
    user: req.user,
    supplier: req.supplier,
    purchaseOrderId,
    sampleNotes,
    sampleImages,
  });

  res.status(201).json({ success: true, message: 'Sample submitted for review.', data: sample });
});

export const listSampleApprovals = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.user.role === 'customer') filter.companyId = req.user.companyId;
  else if (req.user.role === 'supplier') filter.supplierId = req.user.supplierId;
  if (req.query.masterOrderId) filter.masterOrderId = req.query.masterOrderId;

  const samples = await SampleApproval.find(filter)
    .populate('productId', 'name')
    .populate('supplierId', 'businessName')
    .sort({ createdAt: -1 })
    .lean();

  res.json({ success: true, data: samples });
});

export const updateSampleStatus = asyncHandler(async (req, res) => {
  const { status, rejectionReason = '' } = req.body;
  const updated = await reviewSampleApproval({
    user: req.user,
    sampleId: req.params.id,
    status,
    rejectionReason,
  });

  res.json({ success: true, message: `Sample ${status}.`, data: updated });
});
