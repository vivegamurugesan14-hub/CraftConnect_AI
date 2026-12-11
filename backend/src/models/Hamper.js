import mongoose from 'mongoose';

const hamperItemSchema = new mongoose.Schema(
  {
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    supplierId: { type: mongoose.Schema.Types.ObjectId, ref: 'Supplier', required: true },
    productNameSnapshot: { type: String, required: true },
    categorySnapshot: { type: String, default: '' },
    imageSnapshot: { type: String, default: '' },
    quantityPerHamper: { type: Number, required: true, min: 1, default: 1 },
    totalProductQuantity: { type: Number, required: true, min: 1 },
    unitPriceSnapshot: { type: Number, required: true, min: 0 },
    isCustomized: { type: Boolean, default: false },
    customizationChargeSnapshot: { type: Number, default: 0, min: 0 },
    lineCostPerHamper: { type: Number, required: true, min: 0 },
    lineTotalCost: { type: Number, required: true, min: 0 },
    sustainabilityStatusSnapshot: { type: String, default: 'supplier_declared' },
    stockSufficient: { type: Boolean, default: true },
    moqMet: { type: Boolean, default: true },
    capacitySufficient: { type: Boolean, default: true },
  },
  { _id: true }
);

const hamperSchema = new mongoose.Schema(
  {
    requirementId: { type: mongoose.Schema.Types.ObjectId, ref: 'Requirement', required: true, index: true },
    companyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true, index: true },
    customerUserId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    name: { type: String, required: true, trim: true },
    theme: { type: String, trim: true, default: '' },
    hamperQuantity: { type: Number, required: true, min: 1 },
    items: [hamperItemSchema],
    packagingDescription: { type: String, trim: true, default: 'Eco-friendly recyclable craft box' },
    packagingChargePerHamper: { type: Number, default: 0, min: 0 },
    costPerHamper: { type: Number, required: true, min: 0 },
    estimatedTotalCost: { type: Number, required: true, min: 0 },
    budgetPerHamper: { type: Number, required: true, min: 0 },
    budgetStatus: {
      type: String,
      enum: ['within_budget', 'near_limit', 'over_budget'],
      default: 'within_budget',
    },
    validationWarnings: [{ type: String }],
    sustainabilitySummary: { type: String, trim: true, default: '' },
    recommendationExplanation: { type: String, trim: true, default: '' },
    generationSource: {
      type: String,
      enum: ['gemini_semantic', 'deterministic_semantic', 'manual_custom'],
      default: 'deterministic_semantic',
    },
    isSaved: { type: Boolean, default: true },
    isSelectedForProcurement: { type: Boolean, default: false },
    isDemoData: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export default mongoose.model('Hamper', hamperSchema);
