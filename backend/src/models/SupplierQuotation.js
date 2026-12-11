import mongoose from 'mongoose';

const quotationVersionSchema = new mongoose.Schema(
  {
    version: { type: Number, required: true },
    unitPrice: { type: Number, required: true },
    quantityOffered: { type: Number, required: true },
    customizationChargePerUnit: { type: Number, default: 0 },
    packagingChargePerUnit: { type: Number, default: 0 },
    deliveryCharge: { type: Number, default: 0 },
    productionDurationDays: { type: Number, required: true },
    estimatedDeliveryDate: { type: Date, required: true },
    validUntil: { type: Date, required: true },
    totalAmount: { type: Number, required: true },
    notes: { type: String, default: '' },
    updatedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const supplierQuotationSchema = new mongoose.Schema(
  {
    quotationRequestId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'QuotationRequest',
      required: true,
      index: true,
    },
    companyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true, index: true },
    supplierId: { type: mongoose.Schema.Types.ObjectId, ref: 'Supplier', required: true, index: true },
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    unitPrice: { type: Number, required: true, min: 0 },
    quantityOffered: { type: Number, required: true, min: 1 },
    customizationChargePerUnit: { type: Number, default: 0, min: 0 },
    packagingChargePerUnit: { type: Number, default: 0, min: 0 },
    deliveryCharge: { type: Number, default: 0, min: 0 },
    taxRate: { type: Number, default: 0.18, min: 0 },
    taxAmount: { type: Number, default: 0, min: 0 },
    subtotalAmount: { type: Number, required: true, min: 0 },
    totalAmount: { type: Number, required: true, min: 0 },
    productionDurationDays: { type: Number, required: true, min: 1 },
    estimatedDeliveryDate: { type: Date, required: true },
    validUntil: { type: Date, required: true, index: true },
    materialDetails: { type: String, trim: true, default: '' },
    sustainabilityEvidenceSummary: { type: String, trim: true, default: '' },
    sustainabilityStatusSnapshot: { type: String, default: 'supplier_declared' },
    sampleRequired: { type: Boolean, default: false },
    notes: { type: String, trim: true, default: '' },
    status: {
      type: String,
      enum: ['submitted', 'revised', 'withdrawn', 'accepted', 'rejected', 'expired'],
      default: 'submitted',
      index: true,
    },
    isLocked: { type: Boolean, default: false },
    currentVersion: { type: Number, default: 1 },
    versionHistory: [quotationVersionSchema],
    anomalyCheck: {
      isFlagged: { type: Boolean, default: false },
      anomalyScore: { type: Number, default: null },
      label: { type: String, enum: ['normal', 'unusual', 'insufficient_data'], default: 'insufficient_data' },
      reason: { type: String, default: '' },
      reviewedByAdmin: { type: Boolean, default: false },
      adminReviewNote: { type: String, default: '' },
    },
    isDemoData: { type: Boolean, default: false },
  },
  { timestamps: true }
);

supplierQuotationSchema.index({ quotationRequestId: 1, supplierId: 1, productId: 1 });

export default mongoose.model('SupplierQuotation', supplierQuotationSchema);
