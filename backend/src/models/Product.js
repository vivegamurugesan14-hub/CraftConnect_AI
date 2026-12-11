import mongoose from 'mongoose';

const productSchema = new mongoose.Schema(
  {
    supplierId: { type: mongoose.Schema.Types.ObjectId, ref: 'Supplier', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 180, index: true },
    nameTa: { type: String, trim: true, default: '' },
    description: { type: String, required: true, trim: true, maxlength: 3000 },
    descriptionTa: { type: String, trim: true, default: '' },
    category: {
      type: String,
      enum: [
        'handicraft',
        'eco_friendly',
        'sustainable_lifestyle',
        'organic',
        'sustainable_packaging',
        'stationery',
        'drinkware',
        'wellness',
        'food_beverages',
        'gift_packaging',
      ],
      required: true,
      index: true,
    },
    tags: [{ type: String, trim: true, lowercase: true }],
    images: [
      {
        url: { type: String, required: true },
        publicId: { type: String, default: '' },
        alt: { type: String, default: '' },
      },
    ],
    basePrice: { type: Number, required: true, min: 0, index: true },
    currency: { type: String, default: 'INR' },
    materialComposition: { type: String, required: true, trim: true },
    sustainabilityDetails: { type: String, trim: true, default: '' },
    sustainabilityFlags: {
      recycled: { type: Boolean, default: false },
      reusable: { type: Boolean, default: false },
      biodegradable: { type: Boolean, default: false },
      organic: { type: Boolean, default: false },
      plasticFreePackaging: { type: Boolean, default: false },
    },
    sustainabilityStatus: {
      type: String,
      enum: ['verified', 'pending_verification', 'supplier_declared', 'unverified', 'rejected'],
      default: 'supplier_declared',
      index: true,
    },
    availableStock: { type: Number, required: true, min: 0, default: 0 },
    moq: { type: Number, required: true, min: 1, default: 10 },
    maxCapacity: { type: Number, required: true, min: 1, default: 1000 },
    monthlyProductionCapacity: { type: Number, required: true, min: 1, default: 1000 },
    productionTimeDays: { type: Number, required: true, min: 1, default: 10 },
    customizationAvailable: { type: Boolean, default: false },
    customizationCharge: { type: Number, min: 0, default: 0 },
    packagingDetails: { type: String, trim: true, default: '' },
    supportingDocuments: [
      {
        title: { type: String, trim: true },
        url: { type: String, trim: true },
      },
    ],
    approvalStatus: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
      index: true,
    },
    approvalNotes: { type: String, trim: true, default: '' },
    approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    approvedAt: { type: Date, default: null },
    isActive: { type: Boolean, default: true, index: true },
    sampleRequiredByDefault: { type: Boolean, default: false },
    embedding: { type: [Number], default: [] },
    embeddingModel: { type: String, default: '' },
    averageRating: { type: Number, default: null },
    reviewCount: { type: Number, default: 0 },
    isDemoData: { type: Boolean, default: false },
  },
  { timestamps: true }
);

productSchema.index({ name: 'text', nameTa: 'text', description: 'text', descriptionTa: 'text', materialComposition: 'text', tags: 'text' });

export default mongoose.model('Product', productSchema);
