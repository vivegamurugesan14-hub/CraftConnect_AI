import { z } from 'zod';
import { SUPPLIER_CATEGORIES } from '../models/Supplier.js';

export const registerCustomerSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name must be at least 2 characters').max(120),
  email: z.string().trim().email('Valid email is required').toLowerCase(),
  password: z.string().min(8, 'Password must be at least 8 characters').max(100),
  phone: z.string().trim().min(7, 'Phone number is required').max(25),
  companyName: z.string().trim().min(2, 'Company name is required').max(180),
  gstNumber: z.string().trim().max(30).optional().default(''),
  industry: z.string().trim().max(100).optional().default(''),
  companyAddress: z
    .object({
      street: z.string().trim().optional().default(''),
      city: z.string().trim().optional().default(''),
      state: z.string().trim().optional().default(''),
      postalCode: z.string().trim().optional().default(''),
      country: z.string().trim().optional().default('India'),
    })
    .optional()
    .default({}),
  preferredLanguage: z.enum(['en', 'ta']).optional().default('en'),
});

export const registerSupplierSchema = z.object({
  ownerName: z.string().trim().min(2, 'Owner or contact name is required').max(120),
  businessName: z.string().trim().min(2, 'Business name is required').max(180),
  email: z.string().trim().email('Valid email is required').toLowerCase(),
  password: z.string().min(8, 'Password must be at least 8 characters').max(100),
  phone: z.string().trim().min(7, 'Phone number is required').max(25),
  category: z.enum(SUPPLIER_CATEGORIES),
  address: z.string().trim().min(5, 'Business address is required').max(400),
  location: z
    .object({
      city: z.string().trim().optional().default(''),
      state: z.string().trim().optional().default(''),
      country: z.string().trim().optional().default('India'),
    })
    .optional()
    .default({}),
  description: z.string().trim().min(10, 'Business description must be at least 10 characters').max(2000),
  sustainabilityEvidenceSummary: z.string().trim().max(1500).optional().default(''),
  totalMonthlyCapacity: z.coerce.number().int().min(10).max(1000000).optional().default(1000),
  defaultLeadTimeDays: z.coerce.number().int().min(1).max(180).optional().default(14),
  verificationDocuments: z
    .array(
      z.object({
        title: z.string().trim().min(1),
        url: z.string().trim().min(1),
        documentType: z.string().trim().optional().default('verification'),
      })
    )
    .optional()
    .default([]),
  preferredLanguage: z.enum(['en', 'ta']).optional().default('en'),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Valid email is required').toLowerCase(),
  password: z.string().min(1, 'Password is required'),
});
