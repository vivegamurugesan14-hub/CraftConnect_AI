import mongoose from 'mongoose';

const rfqItemSchema = new mongoose.Schema(
  {
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    productName: { type: String, required: true },
    requiredQuantity: { type: Number, required: true, min: 1 },
    customizationRequested: { type: Boolean, default: false },
    customizationNotes: { type: String, default: '' },
    packagingNotes: { type: String, default: '' },
    matchedSupplierIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Supplier' }],
  },
  { _id: true }
);

const supplierInvitationSchema = new mongoose.Schema(
  {
    supplierId: { type: mongoose.Schema.Types.ObjectId, ref: 'Supplier', required: true },
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    status: {
      type: String,
      enum: ['pending', 'accepted', 'rejected', 'quoted', 'expired'],
      default: 'pending',
    },
    responseNotes: { type: String, default: '' },
    respondedAt: { type: Date, default: null },
  },
  { _id: true }
);

const quotationRequestSchema = new mongoose.Schema(
  {
    rfqNumber: { type: String, required: true, unique: true },
    companyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true, index: true },
    customerUserId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    requirementId: { type: mongoose.Schema.Types.ObjectId, ref: 'Requirement', required: true, index: true },
    hamperId: { type: mongoose.Schema.Types.ObjectId, ref: 'Hamper', default: null },
    title: { type: String, required: true, trim: true },
    deliveryLocation: { type: String, trim: true, default: '' },
    deliveryDeadline: { type: Date, required: true },
    sustainabilityConditions: {
      requireVerifiedEvidence: { type: Boolean, default: false },
      notes: { type: String, default: '' },
    },
    items: [rfqItemSchema],
    invitedSuppliers: [supplierInvitationSchema],
    status: {
      type: String,
      enum: ['open', 'partially_quoted', 'quoted', 'selected', 'closed', 'cancelled'],
      default: 'open',
      index: true,
    },
    expiresAt: { type: Date, required: true },
    isDemoData: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export default mongoose.model('QuotationRequest', quotationRequestSchema);
