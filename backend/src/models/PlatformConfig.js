import mongoose from 'mongoose';

const platformConfigSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true, default: 'default' },
    rankingWeights: {
      quality: { type: Number, default: 30, min: 0, max: 100 },
      price: { type: Number, default: 25, min: 0, max: 100 },
      capacity: { type: Number, default: 20, min: 0, max: 100 },
      deliveryReliability: { type: Number, default: 15, min: 0, max: 100 },
      sustainabilityEvidence: { type: Number, default: 10, min: 0, max: 100 },
    },
    defaultTaxRate: { type: Number, default: 0.18, min: 0, max: 0.5 },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

export default mongoose.model('PlatformConfig', platformConfigSchema);
