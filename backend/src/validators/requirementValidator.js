import { z } from 'zod';

export const structuredRequirementSchema = z.object({
  language: z.enum(['en', 'ta']).optional().default('en'),
  occasion: z.string().trim().min(2, 'Occasion is required').max(180),
  quantity: z.coerce.number().int().min(1, 'Quantity must be at least 1').max(1000000),
  budgetPerHamper: z.coerce.number().min(50, 'Budget per hamper must be at least 50'),
  deliveryDeadline: z.string().refine((val) => !Number.isNaN(Date.parse(val)), {
    message: 'Valid delivery deadline date is required',
  }),
  preferredCategories: z.array(z.string().trim()).optional().default([]),
  preferredMaterials: z.array(z.string().trim()).optional().default([]),
  packagingPreferences: z.string().trim().max(500).optional().default(''),
  customizationRequirements: z.string().trim().max(500).optional().default(''),
  sustainabilityRequirements: z
    .object({
      requireVerifiedEvidence: z.boolean().optional().default(false),
      recycledRequired: z.boolean().optional().default(false),
      reusableRequired: z.boolean().optional().default(false),
      biodegradableRequired: z.boolean().optional().default(false),
      organicRequired: z.boolean().optional().default(false),
      plasticFreePackagingRequired: z.boolean().optional().default(false),
      notes: z.string().trim().optional().default(''),
    })
    .optional()
    .default({}),
  additionalInstructions: z.string().trim().max(1500).optional().default(''),
});

export const naturalLanguageRequirementSchema = z.object({
  prompt: z.string().trim().min(10, 'Please describe your gifting requirement in at least 10 characters').max(2500),
  language: z.enum(['en', 'ta']).optional().default('en'),
});
