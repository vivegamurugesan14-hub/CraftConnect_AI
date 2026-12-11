import { z } from 'zod';

export const createRfqSchema = z.object({
  requirementId: z.string().min(1),
  hamperId: z.string().optional(),
  title: z.string().trim().min(3).max(200).optional(),
  deliveryLocation: z.string().trim().min(2, 'Delivery location is required').max(300),
  deliveryDeadline: z.string().optional(),
  expiresInDays: z.coerce.number().int().min(1).max(60).optional().default(7),
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        requiredQuantity: z.coerce.number().int().min(1),
        customizationRequested: z.boolean().optional().default(false),
        customizationNotes: z.string().trim().optional().default(''),
        packagingNotes: z.string().trim().optional().default(''),
        supplierIds: z.array(z.string()).optional(),
      })
    )
    .min(1, 'At least one product item is required'),
});

export const submitQuotationSchema = z.object({
  quotationRequestId: z.string().min(1),
  productId: z.string().min(1),
  unitPrice: z.coerce.number().positive('Unit price must be greater than 0'),
  quantityOffered: z.coerce.number().int().min(1),
  customizationChargePerUnit: z.coerce.number().min(0).optional().default(0),
  packagingChargePerUnit: z.coerce.number().min(0).optional().default(0),
  deliveryCharge: z.coerce.number().min(0).optional().default(0),
  productionDurationDays: z.coerce.number().int().min(1).max(180),
  estimatedDeliveryDate: z.string().refine((val) => !Number.isNaN(Date.parse(val)), {
    message: 'Valid estimated delivery date is required',
  }),
  validUntil: z.string().refine((val) => !Number.isNaN(Date.parse(val)), {
    message: 'Valid quotation expiry date is required',
  }),
  materialDetails: z.string().trim().optional().default(''),
  sustainabilityEvidenceSummary: z.string().trim().optional().default(''),
  sampleRequired: z.boolean().optional().default(false),
  notes: z.string().trim().max(1500).optional().default(''),
});

export const reviseQuotationSchema = submitQuotationSchema
  .omit({ quotationRequestId: true, productId: true })
  .partial();

export const selectQuotationsSchema = z.object({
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
  deliveryAddress: z.string().trim().min(5, 'Delivery address is required'),
  fulfillmentMode: z.enum(['direct_single', 'hamper_assembly', 'collaborative']).optional(),
  discountAmount: z.coerce.number().min(0).optional().default(0),
});
