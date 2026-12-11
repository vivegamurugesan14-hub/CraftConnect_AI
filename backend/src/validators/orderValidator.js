import { z } from 'zod';
import { PURCHASE_ORDER_STATUSES } from '../models/PurchaseOrder.js';

export const createOrderSchema = z.object({
  quotationRequestId: z.string().min(1),
  selections: z
    .array(
      z.object({
        productId: z.string().min(1),
        quotationId: z.string().min(1),
        allocatedQuantity: z.coerce.number().int().min(1).optional(),
        isCollaborative: z.boolean().optional().default(false),
        isLeadSupplier: z.boolean().optional().default(true),
      })
    )
    .min(1),
  deliveryAddress: z.string().trim().min(5),
  fulfillmentMode: z.enum(['direct_single', 'hamper_assembly', 'collaborative']).optional(),
  discountAmount: z.coerce.number().min(0).optional().default(0),
});

export const updatePoStatusSchema = z.object({
  status: z.enum(PURCHASE_ORDER_STATUSES),
  reason: z.string().trim().max(500).optional().default(''),
  expectedCompletionDate: z.string().optional(),
  dispatchDetails: z
    .object({
      carrier: z.string().trim().optional(),
      trackingNumber: z.string().trim().optional(),
      notes: z.string().trim().optional(),
    })
    .optional(),
  deliveredQuantity: z.coerce.number().int().min(0).optional(),
});

export const createInspectionSchema = z.object({
  masterOrderId: z.string().min(1),
  purchaseOrderId: z.string().min(1),
  receivedQuantity: z.coerce.number().int().min(0),
  passedQuantity: z.coerce.number().int().min(0),
  failedQuantity: z.coerce.number().int().min(0).optional().default(0),
  result: z.enum(['passed', 'rework_required', 'replacement_required', 'failed']),
  qualityNotes: z.string().trim().max(1500).optional().default(''),
  evidenceImages: z.array(z.string().trim()).optional().default([]),
});

export const createReviewSchema = z.object({
  masterOrderId: z.string().min(1),
  purchaseOrderId: z.string().min(1),
  productRating: z.coerce.number().int().min(1).max(5),
  supplierRating: z.coerce.number().int().min(1).max(5),
  qualityRating: z.coerce.number().int().min(1).max(5).optional().default(5),
  timelinessRating: z.coerce.number().int().min(1).max(5).optional().default(5),
  comment: z.string().trim().max(1500).optional().default(''),
});
