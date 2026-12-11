import mongoose from 'mongoose';

const sustainabilityEvidenceSchema = new mongoose.Schema(
  {
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', default: null, index: true },
    supplierId: { type: mongoose.Schema.Types.ObjectId, ref: 'Supplier', required: true, index: true },
    title: { type: String, required: true, trim: true },
    claimType: {
      type: String,
      enum: [
        'recycled_content',
        'organic_certification',
        'biodegradable',
        'reusable',
        'eco_packaging',
        'artisan_origin',
        'other',
      ],
      required: true,
    },
    issuer: { type: String, trim: true, default: 'Supplier Self-Declaration' },
    certificateNumber: { type: String, trim: true, default: '' },
    validUntil: { type: Date, default: null },
    documentUrl: { type: String, trim: true, default: '' },
    description: { type: String, trim: true, default: '' },
    status: {
      type: String,
      enum: ['verified', 'pending_verification', 'supplier_declared', 'unverified', 'rejected'],
      default: 'pending_verification',
      index: true,
    },
    aiExtractedSummary: { type: String, trim: true, default: '' },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    reviewedAt: { type: Date, default: null },
    reviewNotes: { type: String, trim: true, default: '' },
    isDemoData: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export default mongoose.model('SustainabilityEvidence', sustainabilityEvidenceSchema);
