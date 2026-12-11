import Requirement from '../models/Requirement.js';
import Hamper from '../models/Hamper.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { roundMoney } from '../utils/priceCalculator.js';
import {
  explainHamperRecommendation,
  extractRequirementFromNaturalLanguage,
  generateHamperRecommendations,
} from '../services/geminiService.js';
import { searchProductsSemantic } from '../services/productSearchService.js';
import { recordAuditLog } from '../services/auditService.js';

export const analyzeRequirement = asyncHandler(async (req, res) => {
  const { prompt, language = 'en' } = req.body;
  const { extracted, modelUsed, usedFallback } = await extractRequirementFromNaturalLanguage({
    rawText: prompt,
    language,
  });

  const deadlineDate = new Date(Date.now() + extracted.deliveryDaysFromNow * 24 * 60 * 60 * 1000);
  const totalBudget = roundMoney(extracted.quantity * extracted.budgetPerHamper);

  const requirement = await Requirement.create({
    companyId: req.user.companyId,
    customerUserId: req.user._id,
    inputMode: 'natural_language',
    rawPrompt: prompt,
    language,
    occasion: extracted.occasion,
    quantity: extracted.quantity,
    budgetPerHamper: extracted.budgetPerHamper,
    totalBudget,
    deliveryDeadline: deadlineDate,
    preferredCategories: extracted.preferredCategories,
    preferredMaterials: extracted.preferredMaterials,
    packagingPreferences: extracted.packagingPreferences,
    customizationRequirements: extracted.customizationRequirements,
    sustainabilityRequirements: extracted.sustainabilityRequirements,
    additionalInstructions: extracted.additionalInstructions,
    aiExtractionMetadata: {
      modelUsed,
      extractedAt: new Date(),
      confidenceNote: usedFallback
        ? 'Extracted via deterministic fallback (GEMINI_API_KEY not configured or unavailable).'
        : 'Extracted and Zod-validated via Gemini API.',
      usedFallback,
    },
    status: 'analyzed',
  });

  await recordAuditLog({
    actorUserId: req.user._id,
    actorRole: req.user.role,
    action: 'AI_REQUIREMENT_ANALYZED',
    entityType: 'Requirement',
    entityId: requirement._id,
    summary: `Analyzed natural-language gifting requirement (${extracted.quantity} hampers, ₹${extracted.budgetPerHamper}/hamper).`,
    metadata: { modelUsed, usedFallback },
  });

  res.status(201).json({
    success: true,
    message: 'Requirement analyzed and saved.',
    data: { requirement, usedFallback, modelUsed },
  });
});

export const generateHampers = asyncHandler(async (req, res) => {
  const { requirementId, language = 'en' } = req.body;
  if (!requirementId) throw new ApiError(400, 'requirementId is required.');

  const requirement = await Requirement.findById(requirementId);
  if (!requirement) throw new ApiError(404, 'Requirement not found.');
  if (req.user.role !== 'admin' && String(requirement.companyId) !== String(req.user.companyId)) {
    throw new ApiError(403, 'Unauthorized access to this requirement.');
  }

  const searchQuery = [
    requirement.occasion,
    ...(requirement.preferredCategories || []),
    ...(requirement.preferredMaterials || []),
    requirement.packagingPreferences,
    requirement.rawPrompt,
  ]
    .filter(Boolean)
    .join(' ');

  const { products: semanticCandidates, searchMetadata } = await searchProductsSemantic({
    query: searchQuery,
    sustainabilityConditions: requirement.sustainabilityRequirements,
    attributeMatchMode: 'any',
    limit: 24,
  });

  if (semanticCandidates.length === 0) {
    return res.json({
      success: true,
      message: 'No approved sustainable products currently match all mandatory sustainability filters.',
      data: { hampers: [], searchMetadata },
    });
  }

  const { hampers: recommended, generationSource, usedFallback } = await generateHamperRecommendations({
    requirement,
    candidateProducts: semanticCandidates,
    language: language || requirement.language || 'en',
  });

  const savedHampers = await Hamper.insertMany(
    recommended.map((h) => ({
      ...h,
      requirementId: requirement._id,
      companyId: requirement.companyId,
      customerUserId: req.user._id,
      generationSource,
    }))
  );

  requirement.status = 'hampers_generated';
  await requirement.save();

  await recordAuditLog({
    actorUserId: req.user._id,
    actorRole: req.user.role,
    action: 'AI_HAMPERS_GENERATED',
    entityType: 'Requirement',
    entityId: requirement._id,
    summary: `Generated ${savedHampers.length} validated hampers using ${generationSource}.`,
    metadata: { searchMetadata, usedFallback },
  });

  res.status(201).json({
    success: true,
    data: {
      hampers: savedHampers,
      searchMetadata,
      generationSource,
      usedFallback,
    },
  });
});

export const semanticProductSearch = asyncHandler(async (req, res) => {
  const { query = '', category = '', maxPrice = null, material = '', limit = 20 } = req.body;
  const result = await searchProductsSemantic({
    query,
    category,
    maxPrice,
    material,
    limit: Math.min(50, Number(limit) || 20),
  });
  res.json({ success: true, data: result });
});

export const explainRecommendation = asyncHandler(async (req, res) => {
  const { hamperId, language = 'en' } = req.body;
  if (!hamperId) throw new ApiError(400, 'hamperId is required.');

  const hamper = await Hamper.findById(hamperId).lean();
  if (!hamper) throw new ApiError(404, 'Hamper not found.');
  if (req.user.role !== 'admin' && String(hamper.companyId) !== String(req.user.companyId)) {
    throw new ApiError(403, 'Unauthorized access to this hamper.');
  }

  const requirement = await Requirement.findById(hamper.requirementId).lean();
  const result = await explainHamperRecommendation({ hamper, requirement, language });

  res.json({ success: true, data: result });
});
