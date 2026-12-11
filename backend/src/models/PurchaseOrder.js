import mongoose from 'mongoose';

export const PURCHASE_ORDER_STATUSES = [
  'Sent',
  'Accepted',
  'Rejected',
  'Sample Pending',
  'Sample Approved',
  'Production In Progress',
  'Ready For Collection',
  'Collected',
  'Quality Inspection',
  'Rework Required',
  'Replacement Required',
  'Dispatched',
  'Delivered',
  'Completed',
  'Cancelled',
];

const purchaseOrderSchema = new mongoose.Schema(
  {
    poNumber: { type: String, required: true, unique: true },
    masterOrderId: { type: mongoose.Schema.Types.ObjectId, ref: 'MasterOrder', required: true, index: true },
    companyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true, index: true },
    supplierId: { type: mongoose.Schema.Types.ObjectId, ref: 'Supplier', required: true, index: true },
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    quotationId: { type: mongoose.Schema.Types.ObjectId, ref: 'SupplierQuotation', required: true },
    productNameSnapshot: { type: String, required: true },
    allocatedQuantity: { type: Number, required: true, min: 1 },
    deliveredQuantity: { type: Number, default: 0, min: 0 },
    pricingSnapshot: {
      unitPrice: { type: Number, required: true },
      customizationChargePerUnit: { type: Number, default: 0 },
      packagingChargePerUnit: { type: Number, default: 0 },
      deliveryCharge: { type: Number, default: 0 },
      taxAmount: { type: Number, default: 0 },
      totalAmount: { type: Number, required: true },
    },
    isCollaborative: { type: Boolean, default: false },
    isLeadSupplier: { type: Boolean, default: true },
    leadSupplierId: { type: mongoose.Schema.Types.ObjectId, ref: 'Supplier', default: null },
    sampleApprovalRequired: { type: Boolean, default: false },
    sampleApproved: { type: Boolean, default: false },
    capacityReserved: { type: Number, default: 0, min: 0 },
    productionDeadline: { type: Date, required: true },
    expectedCompletionDate: { type: Date, default: null },
    actualCompletedDate: { type: Date, default: null },
    dispatchDetails: {
      carrier: { type: String, default: '' },
      trackingNumber: { type: String, default: '' },
      dispatchedAt: { type: Date, default: null },
      deliveredAt: { type: Date, default: null },
      notes: { type: String, default: '' },
    },
    status: {
      type: String,
      enum: PURCHASE_ORDER_STATUSES,
      default: 'Sent',
      index: true,
    },
    replacedByPurchaseOrderId: { type: mongoose.Schema.Types.ObjectId, ref: 'PurchaseOrder', default: null },
    replacesPurchaseOrderId: { type: mongoose.Schema.Types.ObjectId, ref: 'PurchaseOrder', default: null },
    statusHistory: [
      {
        status: { type: String, required: true },
        changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        reason: { type: String, default: '' },
        changedAt: { type: Date, default: Date.now },
      },
    ],
    isDemoData: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export default mongoose.model('PurchaseOrder', purchaseOrderSchema);
