import mongoose from 'mongoose';

const capacityAllocationSchema = new mongoose.Schema(
  {
    purchaseOrderId: { type: mongoose.Schema.Types.ObjectId, ref: 'PurchaseOrder', required: true },
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    quantityReserved: { type: Number, required: true, min: 1 },
    status: { type: String, enum: ['reserved', 'completed', 'released'], default: 'reserved' },
    expectedCompletionDate: { type: Date, default: null },
    reservedAt: { type: Date, default: Date.now },
    releasedAt: { type: Date, default: null },
  },
  { _id: true }
);

const supplierCapacityRecordSchema = new mongoose.Schema(
  {
    supplierId: { type: mongoose.Schema.Types.ObjectId, ref: 'Supplier', required: true, index: true },
    periodKey: { type: String, required: true, index: true }, // e.g. '2026-12'
    totalMonthlyCapacity: { type: Number, required: true, min: 0 },
    reservedCapacity: { type: Number, default: 0, min: 0 },
    availableCapacity: { type: Number, required: true, min: 0 },
    allocations: [capacityAllocationSchema],
    notes: { type: String, default: '' },
    isDemoData: { type: Boolean, default: false },
  },
  { timestamps: true }
);

supplierCapacityRecordSchema.index({ supplierId: 1, periodKey: 1 }, { unique: true });

export default mongoose.model('SupplierCapacityRecord', supplierCapacityRecordSchema);
