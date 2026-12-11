import mongoose from 'mongoose';

export const SUPPLIER_CATEGORIES = [
  'handicraft',
  'eco_friendly',
  'sustainable_lifestyle',
  'organic',
  'sustainable_packaging',
];

const documentSubSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    url: { type: String, required: true, trim: true },
    documentType: { type: String, trim: true, default: 'verification' },
    uploadedAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const supplierSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    ownerName: { type: String, required: true, trim: true },
    businessName: { type: String, required: true, trim: true, index: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, required: true, trim: true },
    category: {
      type: String,
      enum: SUPPLIER_CATEGORIES,
      required: true,
      index: true,
    },
    address: { type: String, required: true, trim: true },
    location: {
      city: { type: String, trim: true, default: '' },
      state: { type: String, trim: true, default: '' },
      country: { type: String, trim: true, default: 'India' },
    },
    description: { type: String, trim: true, default: '' },
    verificationStatus: {
      type: String,
      enum: ['pending_verification', 'approved', 'rejected', 'suspended'],
      default: 'pending_verification',
      index: true,
    },
    verificationNotes: { type: String, trim: true, default: '' },
    verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    verifiedAt: { type: Date, default: null },
    verificationDocuments: [documentSubSchema],
    sustainabilityEvidenceSummary: { type: String, trim: true, default: '' },
    sustainabilityVerificationStatus: {
      type: String,
      enum: ['verified', 'pending_verification', 'supplier_declared', 'unverified', 'rejected'],
      default: 'pending_verification',
    },
    totalMonthlyCapacity: { type: Number, default: 1000, min: 0 },
    availableMonthlyCapacity: { type: Number, default: 1000, min: 0 },
    reservedMonthlyCapacity: { type: Number, default: 0, min: 0 },
    defaultLeadTimeDays: { type: Number, default: 14, min: 1 },
    performanceMetrics: {
      hasSufficientHistory: { type: Boolean, default: false },
      completedOrderCount: { type: Number, default: 0 },
      onTimeDeliveryRate: { type: Number, default: null },
      orderCompletionRate: { type: Number, default: null },
      qualityInspectionPassRate: { type: Number, default: null },
      averageRating: { type: Number, default: null },
      cancellationRate: { type: Number, default: null },
      lastCalculatedAt: { type: Date, default: null },
    },
    isDemoData: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export default mongoose.model('Supplier', supplierSchema);
