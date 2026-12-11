import mongoose from 'mongoose';

export const MASTER_ORDER_STATUSES = [
  'Quotation Approved',
  'Order Created',
  'Supplier Orders Sent',
  'Suppliers Accepted',
  'Production In Progress',
  'Products Collected',
  'Quality Inspection',
  'Rework Required',
  'Replacement Required',
  'Hamper Assembly',
  'Dispatched',
  'Delivered',
  'Completed',
  'Cancelled',
];

const consolidatedLineSchema = new mongoose.Schema(
  {
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    productName: { type: String, required: true },
    supplierId: { type: mongoose.Schema.Types.ObjectId, ref: 'Supplier', required: true },
    supplierName: { type: String, required: true },
    quotationId: { type: mongoose.Schema.Types.ObjectId, ref: 'SupplierQuotation', required: true },
    quantity: { type: Number, required: true, min: 1 },
    unitPrice: { type: Number, required: true },
    customizationTotal: { type: Number, default: 0 },
    packagingTotal: { type: Number, default: 0 },
    logisticsTotal: { type: Number, default: 0 },
    taxAmount: { type: Number, default: 0 },
    lineGrandTotal: { type: Number, required: true },
  },
  { _id: true }
);

const masterOrderSchema = new mongoose.Schema(
  {
    orderNumber: { type: String, required: true, unique: true },
    companyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true, index: true },
    customerUserId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    requirementId: { type: mongoose.Schema.Types.ObjectId, ref: 'Requirement', default: null },
    hamperId: { type: mongoose.Schema.Types.ObjectId, ref: 'Hamper', default: null },
    quotationRequestId: { type: mongoose.Schema.Types.ObjectId, ref: 'QuotationRequest', required: true },
    lines: [consolidatedLineSchema],
    subtotalAmount: { type: Number, required: true, min: 0 },
    discountAmount: { type: Number, default: 0, min: 0 },
    taxAmount: { type: Number, required: true, min: 0 },
    totalAmount: { type: Number, required: true, min: 0 },
    deliveryAddress: { type: String, required: true },
    fulfillmentMode: {
      type: String,
      enum: ['direct_single', 'hamper_assembly', 'collaborative'],
      default: 'hamper_assembly',
    },
    assemblyLocation: { type: String, default: 'CraftConnect Central Fulfillment Hub' },
    hamperAssemblyStatus: {
      type: String,
      enum: ['not_required', 'pending', 'in_progress', 'completed'],
      default: 'pending',
    },
    expectedDeliveryDate: { type: Date, required: true },
    requiresCompanyApproval: { type: Boolean, default: false },
    companyApprovalStatus: {
      type: String,
      enum: ['not_required', 'pending', 'approved', 'rejected'],
      default: 'not_required',
    },
    status: {
      type: String,
      enum: MASTER_ORDER_STATUSES,
      default: 'Quotation Approved',
      index: true,
    },
    statusHistory: [
      {
        status: { type: String, required: true },
        changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        reason: { type: String, default: '' },
        changedAt: { type: Date, default: Date.now },
      },
    ],
    exceptions: [
      {
        type: {
          type: String,
          enum: [
            'partial_fulfillment',
            'production_delay',
            'material_shortage',
            'rework',
            'product_replacement',
            'supplier_cancellation',
            'customer_cancellation_request',
            'delivery_failure',
            'dispute',
          ],
          required: true,
        },
        description: { type: String, required: true },
        initiatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
        status: { type: String, enum: ['open', 'in_review', 'resolved'], default: 'open' },
        resolutionNotes: { type: String, default: '' },
        createdAt: { type: Date, default: Date.now },
        resolvedAt: { type: Date, default: null },
      },
    ],
    paymentStatus: {
      type: String,
      enum: ['unpaid', 'paid_simulated', 'refund_pending', 'refunded'],
      default: 'unpaid',
    },
    termsAndConditions: {
      type: String,
      default: 'Standard CraftConnect AI sustainable corporate procurement terms apply.',
    },
    isDemoData: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export default mongoose.model('MasterOrder', masterOrderSchema);
