import mongoose from 'mongoose';

const materialRecordSchema = new mongoose.Schema(
  {
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true, index: true },
    supplierId: { type: mongoose.Schema.Types.ObjectId, ref: 'Supplier', required: true, index: true },
    materialName: { type: String, required: true, trim: true },
    percentage: { type: Number, min: 0, max: 100, default: 100 },
    sourceOrigin: { type: String, trim: true, default: '' },
    isRecycled: { type: Boolean, default: false },
    isOrganic: { type: Boolean, default: false },
    isBiodegradable: { type: Boolean, default: false },
    isReusable: { type: Boolean, default: false },
    notes: { type: String, trim: true, default: '' },
    isDemoData: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export default mongoose.model('MaterialRecord', materialRecordSchema);
