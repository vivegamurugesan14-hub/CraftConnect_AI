import { z } from 'zod';

export const PRODUCT_CATEGORIES = [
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
];

export const createProductSchema = z.object({
  name: z.string().trim().min(2).max(180),
  nameTa: z.string().trim().max(240).optional().default(''),
  description: z.string().trim().min(10).max(3000),
  descriptionTa: z.string().trim().max(3500).optional().default(''),
  category: z.enum(PRODUCT_CATEGORIES),
  tags: z.array(z.string().trim().min(1)).optional().default([]),
  images: z
    .array(
      z.object({
        url: z.string().trim().min(1),
        publicId: z.string().optional().default(''),
        alt: z.string().optional().default(''),
      })
    )
    .optional()
    .default([]),
  basePrice: z.coerce.number().min(1, 'Base price must be positive'),
  materialComposition: z.string().trim().min(2, 'Material composition is required'),
  sustainabilityDetails: z.string().trim().optional().default(''),
  sustainabilityFlags: z
    .object({
      recycled: z.boolean().optional().default(false),
      reusable: z.boolean().optional().default(false),
      biodegradable: z.boolean().optional().default(false),
      organic: z.boolean().optional().default(false),
      plasticFreePackaging: z.boolean().optional().default(false),
    })
    .optional()
    .default({}),
  availableStock: z.coerce.number().int().min(0),
  moq: z.coerce.number().int().min(1),
  maxCapacity: z.coerce.number().int().min(1),
  monthlyProductionCapacity: z.coerce.number().int().min(1),
  productionTimeDays: z.coerce.number().int().min(1).max(180),
  customizationAvailable: z.boolean().optional().default(false),
  customizationCharge: z.coerce.number().min(0).optional().default(0),
  packagingDetails: z.string().trim().optional().default(''),
  sampleRequiredByDefault: z.boolean().optional().default(false),
  materials: z
    .array(
      z.object({
        materialName: z.string().trim().min(1),
        percentage: z.coerce.number().min(0).max(100).optional().default(100),
        sourceOrigin: z.string().trim().optional().default(''),
        isRecycled: z.boolean().optional().default(false),
        isOrganic: z.boolean().optional().default(false),
        isBiodegradable: z.boolean().optional().default(false),
        isReusable: z.boolean().optional().default(false),
      })
    )
    .optional()
    .default([]),
});

export const updateProductSchema = createProductSchema.partial();

export const sustainabilityEvidenceSchema = z.object({
  productId: z.string().optional(),
  title: z.string().trim().min(2).max(200),
  claimType: z.enum([
    'recycled_content',
    'organic_certification',
    'biodegradable',
    'reusable',
    'eco_packaging',
    'artisan_origin',
    'other',
  ]),
  issuer: z.string().trim().optional().default('Supplier Self-Declaration'),
  certificateNumber: z.string().trim().optional().default(''),
  validUntil: z.string().optional(),
  documentUrl: z.string().trim().optional().default(''),
  description: z.string().trim().optional().default(''),
});
