import mongoose from 'mongoose';

const paymentSchema = new mongoose.Schema(
  {
    masterOrderId: { type: mongoose.Schema.Types.ObjectId, ref: 'MasterOrder', required: true, index: true },
    companyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true, index: true },
    initiatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    orderAmount: { type: Number, required: true, min: 0 },
    currency: { type: String, default: 'INR' },
    paymentMethod: {
      type: String,
      enum: ['corporate_invoice_simulated', 'bank_transfer_simulated', 'procurement_card_simulated'],
      default: 'corporate_invoice_simulated',
    },
    paymentStatus: {
      type: String,
      enum: ['pending', 'completed_simulated', 'failed', 'refund_requested', 'refunded_simulated'],
      default: 'completed_simulated',
      index: true,
    },
    transactionReference: { type: String, required: true, unique: true },
    paymentDate: { type: Date, default: Date.now },
    isSimulated: { type: Boolean, default: true },
    refundStatus: {
      type: String,
      enum: ['none', 'requested', 'approved', 'refunded'],
      default: 'none',
    },
    refundAmount: { type: Number, default: 0, min: 0 },
    refundReason: { type: String, default: '' },
    refundedAt: { type: Date, default: null },
    isDemoData: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export default mongoose.model('Payment', paymentSchema);
