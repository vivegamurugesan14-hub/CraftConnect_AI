import Product from '../models/Product.js';
import Supplier from '../models/Supplier.js';
import {
  buildDeterministicEmbedding,
  cosineSimilarity,
  generateTextEmbedding,
} from './embeddingService.js';

export const checkSustainabilityConditions = (product, conditions = {}, attributeMatchMode = 'all') => {
  if (!conditions) return true;
  if (conditions.requireVerifiedEvidence && product.sustainabilityStatus !== 'verified') {
    return false;
  }
  const flags = product.sustainabilityFlags || {};
  if (conditions.plasticFreePackagingRequired && !flags.plasticFreePackaging) return false;

  const requestedAttrs = [];
  if (conditions.recycledRequired) requestedAttrs.push(Boolean(flags.recycled));
  if (conditions.reusableRequired) requestedAttrs.push(Boolean(flags.reusable));
  if (conditions.biodegradableRequired) requestedAttrs.push(Boolean(flags.biodegradable));
  if (conditions.organicRequired) requestedAttrs.push(Boolean(flags.organic));

  if (requestedAttrs.length === 0) return true;
  if (attributeMatchMode === 'any') {
    return requestedAttrs.some(Boolean);
  }
  return requestedAttrs.every(Boolean);
};

export const searchProductsSemantic = async ({
  query = '',
  category = '',
  minPrice = null,
  maxPrice = null,
  material = '',
  sustainabilityStatus = '',
  supplierId = '',
  sustainabilityConditions = null,
  attributeMatchMode = 'all',
  limit = 20,
}) => {
  const approvedSuppliers = await Supplier.find({ verificationStatus: 'approved' })
    .select('_id businessName category verificationStatus location sustainabilityVerificationStatus')
    .lean();
  const approvedSupplierMap = new Map(approvedSuppliers.map((s) => [String(s._id), s]));

  const mongoFilter = {
    approvalStatus: 'approved',
    isActive: true,
    supplierId: { $in: approvedSuppliers.map((s) => s._id) },
  };

  if (category) mongoFilter.category = category;
  if (supplierId) mongoFilter.supplierId = supplierId;
  if (sustainabilityStatus) mongoFilter.sustainabilityStatus = sustainabilityStatus;
  if (minPrice !== null || maxPrice !== null) {
    mongoFilter.basePrice = {};
    if (minPrice !== null && minPrice !== '') mongoFilter.basePrice.$gte = Number(minPrice);
    if (maxPrice !== null && maxPrice !== '') mongoFilter.basePrice.$lte = Number(maxPrice);
  }
  if (material) {
    mongoFilter.materialComposition = { $regex: material, $options: 'i' };
  }

  const candidates = await Product.find(mongoFilter).lean();
  const filteredCandidates = candidates.filter((product) =>
    checkSustainabilityConditions(product, sustainabilityConditions, attributeMatchMode)
  );

  if (!query || !query.trim()) {
    return {
      products: filteredCandidates.slice(0, limit).map((p) => ({
        ...p,
        supplier: approvedSupplierMap.get(String(p.supplierId)) || null,
        relevanceScore: 1,
      })),
      searchMetadata: {
        mode: 'filtered_catalog',
        totalMatches: filteredCandidates.length,
      },
    };
  }

  const { embedding: queryVec, model, usedFallback } = await generateTextEmbedding(query, 'query');
  const queryLower = query.toLowerCase();
  const queryTerms = queryLower.split(/\s+/).filter((t) => t.length > 1);

  const scored = filteredCandidates.map((product) => {
    let semanticScore = 0;

    if (!usedFallback && Array.isArray(product.embedding) && product.embedding.length === queryVec.length) {
      semanticScore = Math.max(0, cosineSimilarity(queryVec, product.embedding));
    } else {
      const productText = `${product.name} ${product.nameTa || ''} ${product.description} ${product.descriptionTa || ''} ${product.materialComposition} ${(product.tags || []).join(' ')}`;
      const fallbackProdVec = buildDeterministicEmbedding(`passage: ${productText}`);
      semanticScore = Math.max(0, cosineSimilarity(buildDeterministicEmbedding(`query: ${query}`), fallbackProdVec));
    }

    // Keyword/category hybrid boost
    const searchable = `${product.name} ${product.nameTa || ''} ${product.description} ${product.descriptionTa || ''} ${product.materialComposition} ${product.category} ${(product.tags || []).join(' ')}`.toLowerCase();
    let keywordHits = 0;
    for (const term of queryTerms) {
      if (searchable.includes(term)) keywordHits += 1;
    }
    const keywordScore = queryTerms.length > 0 ? keywordHits / queryTerms.length : 0;

    const relevanceScore = Number((semanticScore * 0.65 + keywordScore * 0.35).toFixed(4));

    return {
      ...product,
      supplier: approvedSupplierMap.get(String(product.supplierId)) || null,
      relevanceScore,
    };
  });

  scored.sort((a, b) => b.relevanceScore - a.relevanceScore);

  return {
    products: scored.slice(0, limit),
    searchMetadata: {
      mode: usedFallback ? 'hybrid_semantic_fallback' : 'multilingual_e5_semantic',
      model,
      usedFallback,
      totalMatches: scored.length,
    },
  };
};
