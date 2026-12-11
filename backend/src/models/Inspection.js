import mongoose from 'mongoose';

const inspectionSchema = new mongoose.Schema(
  {
    masterOrderId: { type: mongoose.Schema.Types.ObjectId, ref: 'MasterOrder', required: true, index: true },
    purchaseOrderId: { type: mongoose.Schema.Types.ObjectId, ref: 'PurchaseOrder', required: true, index: true },
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    supplierId: { type: mongoose.Schema.Types.ObjectId, ref: 'Supplier', required: true, index: true },
    expectedQuantity: { type: Number, required: true, min: 1 },
    receivedQuantity: { type: Number, required: true, min: 0 },
    passedQuantity: { type: Number, required: true, min: 0 },
    failedQuantity: { type: Number, default: 0, min: 0 },
    result: {
      type: String,
      enum: ['passed', 'rework_required', 'replacement_required', 'failed'],
      required: true,
      index: true,
    },
    qualityNotes: { type: String, trim: true, default: '' },
    evidenceImages: [{ type: String }],
    inspectionDate: { type: Date, default: Date.now },
    inspectorUserId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    inspectorName: { type: String, required: true },
    isDemoData: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export default mongoose.model('Inspection', inspectionSchema);
