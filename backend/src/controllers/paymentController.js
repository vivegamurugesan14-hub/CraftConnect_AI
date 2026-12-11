import crypto from 'crypto';
import Payment from '../models/Payment.js';
import MasterOrder from '../models/MasterOrder.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { recordAuditLog } from '../services/auditService.js';

export const createSimulatedPayment = asyncHandler(async (req, res) => {
  const { masterOrderId, paymentMethod = 'corporate_invoice_simulated' } = req.body;
  if (!masterOrderId) throw new ApiError(400, 'masterOrderId is required.');

  const order = await MasterOrder.findById(masterOrderId);
  if (!order) throw new ApiError(404, 'Master order not found.');
  if (req.user.role === 'customer' && String(order.companyId) !== String(req.user.companyId)) {
    throw new ApiError(403, 'Unauthorized.');
  }
  if (order.paymentStatus === 'paid_simulated') {
    throw new ApiError(409, 'Order payment has already been recorded.');
  }
  if (order.requiresCompanyApproval && order.companyApprovalStatus !== 'approved') {
    throw new ApiError(400, 'Company threshold approval is required before payment confirmation.');
  }

  const txRef = `SIM-TXN-${Date.now()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

  // Backend strictly uses order.totalAmount, never client-supplied amount
  const payment = await Payment.create({
    masterOrderId: order._id,
    companyId: order.companyId,
    initiatedBy: req.user._id,
    orderAmount: order.totalAmount,
    paymentMethod,
    paymentStatus: 'completed_simulated',
    transactionReference: txRef,
    isSimulated: true,
  });

  order.paymentStatus = 'paid_simulated';
  await order.save();

  await recordAuditLog({
    actorUserId: req.user._id,
    actorRole: req.user.role,
    action: 'SIMULATED_PAYMENT_RECORDED',
    entityType: 'Payment',
    entityId: payment._id,
    summary: `Simulated corporate payment ${txRef} recorded for ${order.orderNumber} (₹${order.totalAmount}).`,
  });

  res.status(201).json({
    success: true,
    message: 'Simulated corporate payment recorded.',
    data: payment,
  });
});

export const getPaymentById = asyncHandler(async (req, res) => {
  const payment = await Payment.findById(req.params.id).lean();
  if (!payment) throw new ApiError(404, 'Payment record not found.');
  if (req.user.role === 'customer' && String(payment.companyId) !== String(req.user.companyId)) {
    throw new ApiError(403, 'Unauthorized.');
  }
  res.json({ success: true, data: payment });
});

export const requestRefund = asyncHandler(async (req, res) => {
  const { reason = 'Order cancellation / quality dispute refund' } = req.body;
  const payment = await Payment.findById(req.params.id);
  if (!payment) throw new ApiError(404, 'Payment not found.');
  if (req.user.role === 'customer' && String(payment.companyId) !== String(req.user.companyId)) {
    throw new ApiError(403, 'Unauthorized.');
  }

  payment.refundStatus = req.user.role === 'admin' ? 'refunded' : 'requested';
  payment.refundAmount = payment.orderAmount;
  payment.refundReason = reason;
  if (req.user.role === 'admin') {
    payment.paymentStatus = 'refunded_simulated';
    payment.refundedAt = new Date();
  }
  await payment.save();

  await MasterOrder.findByIdAndUpdate(payment.masterOrderId, {
    paymentStatus: req.user.role === 'admin' ? 'refunded' : 'refund_pending',
  });

  res.json({ success: true, message: 'Refund record updated.', data: payment });
});
