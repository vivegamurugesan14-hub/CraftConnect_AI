import QuotationRequest from '../models/QuotationRequest.js';
import SupplierQuotation from '../models/SupplierQuotation.js';
import Supplier from '../models/Supplier.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  compareQuotationsForRequest,
  createQuotationRequest,
  reviseSupplierQuotation,
  submitSupplierQuotation,
  withdrawSupplierQuotation,
} from '../services/quotationService.js';
import { createBulkCorporateOrder } from '../services/orderService.js';

export const requestQuotations = asyncHandler(async (req, res) => {
  const rfq = await createQuotationRequest({ user: req.user, payload: req.body });
  res.status(201).json({ success: true, message: 'RFQ created and sent to matched suppliers.', data: rfq });
});

export const listQuotationRequests = asyncHandler(async (req, res) => {
  if (req.user.role === 'customer') {
    const rfqs = await QuotationRequest.find({ companyId: req.user.companyId })
      .sort({ createdAt: -1 })
      .lean();
    return res.json({ success: true, data: rfqs });
  }

  if (req.user.role === 'supplier') {
    const rfqs = await QuotationRequest.find({
      'invitedSuppliers.supplierId': req.user.supplierId,
    })
      .sort({ createdAt: -1 })
      .lean();

    // Never expose other suppliers' invitations or quotations!
    const myQuotes = await SupplierQuotation.find({ supplierId: req.user.supplierId }).lean();
    const quoteMap = new Map(
      myQuotes.map((q) => [`${String(q.quotationRequestId)}:${String(q.productId)}`, q])
    );

    const sanitized = rfqs.map((rfq) => ({
      ...rfq,
      invitedSuppliers: rfq.invitedSuppliers.filter(
        (inv) => String(inv.supplierId) === String(req.user.supplierId)
      ),
      myQuotations: rfq.items
        .map((it) => quoteMap.get(`${String(rfq._id)}:${String(it.productId)}`))
        .filter(Boolean),
    }));

    return res.json({ success: true, data: sanitized });
  }

  const allRfqs = await QuotationRequest.find({}).sort({ createdAt: -1 }).lean();
  res.json({ success: true, data: allRfqs });
});

export const getQuotationRequestById = asyncHandler(async (req, res) => {
  const rfq = await QuotationRequest.findById(req.params.id).populate('requirementId').lean();
  if (!rfq) throw new ApiError(404, 'Quotation request not found.');

  if (req.user.role === 'customer' && String(rfq.companyId) !== String(req.user.companyId)) {
    throw new ApiError(403, 'Unauthorized access.');
  }

  if (req.user.role === 'supplier') {
    const invited = rfq.invitedSuppliers.some(
      (inv) => String(inv.supplierId) === String(req.user.supplierId)
    );
    if (!invited) throw new ApiError(403, 'Unauthorized access to this RFQ.');

    const myQuotations = await SupplierQuotation.find({
      quotationRequestId: rfq._id,
      supplierId: req.user.supplierId,
    }).lean();

    return res.json({
      success: true,
      data: {
        rfq: {
          ...rfq,
          invitedSuppliers: rfq.invitedSuppliers.filter(
            (inv) => String(inv.supplierId) === String(req.user.supplierId)
          ),
        },
        quotations: myQuotations,
      },
    });
  }

  const quotations = await SupplierQuotation.find({ quotationRequestId: rfq._id })
    .populate('supplierId', 'businessName verificationStatus location category')
    .populate('productId', 'name category')
    .lean();

  res.json({ success: true, data: { rfq, quotations } });
});

export const respondToRfq = asyncHandler(async (req, res) => {
  const { status, responseNotes = '' } = req.body;
  if (!['accepted', 'rejected'].includes(status)) {
    throw new ApiError(400, 'Status must be "accepted" or "rejected".');
  }

  const rfq = await QuotationRequest.findById(req.params.id);
  if (!rfq) throw new ApiError(404, 'RFQ not found.');

  let found = false;
  rfq.invitedSuppliers.forEach((inv) => {
    if (String(inv.supplierId) === String(req.user.supplierId)) {
      inv.status = status;
      inv.responseNotes = responseNotes;
      inv.respondedAt = new Date();
      found = true;
    }
  });

  if (!found) throw new ApiError(403, 'Supplier was not invited to this RFQ.');
  await rfq.save();

  res.json({ success: true, message: `RFQ invitation ${status}.`, data: rfq });
});

export const submitQuotation = asyncHandler(async (req, res) => {
  const supplier = req.supplier || (await Supplier.findById(req.user.supplierId).lean());
  const quotation = await submitSupplierQuotation({
    user: req.user,
    supplier,
    payload: req.body,
  });
  res.status(201).json({ success: true, message: 'Quotation submitted.', data: quotation });
});

export const reviseQuotation = asyncHandler(async (req, res) => {
  const supplier = req.supplier || (await Supplier.findById(req.user.supplierId).lean());
  const updated = await reviseSupplierQuotation({
    user: req.user,
    supplier,
    quotationId: req.params.id,
    payload: req.body,
  });
  res.json({ success: true, message: 'Quotation revised.', data: updated });
});

export const withdrawQuotation = asyncHandler(async (req, res) => {
  const supplier = req.supplier || (await Supplier.findById(req.user.supplierId).lean());
  const updated = await withdrawSupplierQuotation({
    user: req.user,
    supplier,
    quotationId: req.params.id,
  });
  res.json({ success: true, message: 'Quotation withdrawn.', data: updated });
});

export const compareQuotations = asyncHandler(async (req, res) => {
  const comparison = await compareQuotationsForRequest({
    user: req.user,
    requestId: req.params.requestId,
  });
  res.json({ success: true, data: comparison });
});

export const selectQuotationsAndCreateOrder = asyncHandler(async (req, res) => {
  const result = await createBulkCorporateOrder({
    user: req.user,
    payload: req.body,
  });
  res.status(201).json({
    success: true,
    message: 'Suppliers selected and corporate order created.',
    data: result,
  });
});
