import mongoose from 'mongoose';

const requirementSchema = new mongoose.Schema(
  {
    companyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true, index: true },
    customerUserId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    inputMode: { type: String, enum: ['natural_language', 'structured'], required: true },
    rawPrompt: { type: String, trim: true, default: '' },
    language: { type: String, enum: ['en', 'ta'], default: 'en' },
    occasion: { type: String, required: true, trim: true },
    quantity: { type: Number, required: true, min: 1 },
    budgetPerHamper: { type: Number, required: true, min: 1 },
    totalBudget: { type: Number, required: true, min: 1 },
    deliveryDeadline: { type: Date, required: true },
    preferredCategories: [{ type: String, trim: true }],
    preferredMaterials: [{ type: String, trim: true }],
    packagingPreferences: { type: String, trim: true, default: '' },
    customizationRequirements: { type: String, trim: true, default: '' },
    sustainabilityRequirements: {
      requireVerifiedEvidence: { type: Boolean, default: false },
      recycledRequired: { type: Boolean, default: false },
      reusableRequired: { type: Boolean, default: false },
      biodegradableRequired: { type: Boolean, default: false },
      organicRequired: { type: Boolean, default: false },
      plasticFreePackagingRequired: { type: Boolean, default: false },
      notes: { type: String, trim: true, default: '' },
    },
    additionalInstructions: { type: String, trim: true, default: '' },
    aiExtractionMetadata: {
      modelUsed: { type: String, default: '' },
      extractedAt: { type: Date, default: null },
      confidenceNote: { type: String, default: '' },
      usedFallback: { type: Boolean, default: false },
    },
    status: {
      type: String,
      enum: ['draft', 'analyzed', 'hampers_generated', 'rfq_sent', 'ordered', 'archived'],
      default: 'analyzed',
      index: true,
    },
    isDemoData: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export default mongoose.model('Requirement', requirementSchema);
