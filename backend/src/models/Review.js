import mongoose from 'mongoose';

const reviewSchema = new mongoose.Schema(
  {
    masterOrderId: { type: mongoose.Schema.Types.ObjectId, ref: 'MasterOrder', required: true, index: true },
    purchaseOrderId: { type: mongoose.Schema.Types.ObjectId, ref: 'PurchaseOrder', required: true },
    companyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true },
    customerUserId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    supplierId: { type: mongoose.Schema.Types.ObjectId, ref: 'Supplier', required: true, index: true },
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true, index: true },
    productRating: { type: Number, required: true, min: 1, max: 5 },
    supplierRating: { type: Number, required: true, min: 1, max: 5 },
    qualityRating: { type: Number, min: 1, max: 5, default: 5 },
    timelinessRating: { type: Number, min: 1, max: 5, default: 5 },
    comment: { type: String, trim: true, maxlength: 1500, default: '' },
    isDemoData: { type: Boolean, default: false },
  },
  { timestamps: true }
);

reviewSchema.index({ masterOrderId: 1, productId: 1, customerUserId: 1 }, { unique: true });

export default mongoose.model('Review', reviewSchema);
