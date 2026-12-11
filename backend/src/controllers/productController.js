import Product from '../models/Product.js';
import Supplier from '../models/Supplier.js';
import MaterialRecord from '../models/MaterialRecord.js';
import SustainabilityEvidence from '../models/SustainabilityEvidence.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { storeUploadedFile } from '../middleware/uploadMiddleware.js';
import { buildProductSearchableText, generateTextEmbedding } from '../services/embeddingService.js';
import { extractSustainabilityInsights } from '../services/geminiService.js';
import { searchProductsSemantic } from '../services/productSearchService.js';
import { notifyAdmins } from '../services/notificationService.js';
import { recordAuditLog } from '../services/auditService.js';

export const listProducts = asyncHandler(async (req, res) => {
  const {
    q = '',
    category = '',
    minPrice = null,
    maxPrice = null,
    material = '',
    sustainabilityStatus = '',
    supplierId = '',
    mine = '',
    limit = 30,
  } = req.query;

  // Supplier viewing their own products (including pending/rejected)
  if (mine === 'true' && req.user?.role === 'supplier') {
    const myProducts = await Product.find({ supplierId: req.user.supplierId })
      .sort({ createdAt: -1 })
      .lean();
    return res.json({ success: true, data: { products: myProducts } });
  }

  const result = await searchProductsSemantic({
    query: q,
    category,
    minPrice,
    maxPrice,
    material,
    sustainabilityStatus,
    supplierId,
    limit: Math.min(100, Number(limit) || 30),
  });

  res.json({ success: true, data: result });
});

export const getProductById = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id).lean();
  if (!product) throw new ApiError(404, 'Product not found.');

  const isOwner = req.user?.role === 'supplier' && String(product.supplierId) === String(req.user.supplierId);
  const isAdmin = req.user?.role === 'admin';

  if (!isOwner && !isAdmin && (product.approvalStatus !== 'approved' || !product.isActive)) {
    throw new ApiError(404, 'Product is not publicly available.');
  }

  const [supplier, materials, evidence] = await Promise.all([
    Supplier.findById(product.supplierId).lean(),
    MaterialRecord.find({ productId: product._id }).lean(),
    SustainabilityEvidence.find({ productId: product._id }).lean(),
  ]);

  res.json({
    success: true,
    data: {
      product,
      supplier,
      materials,
      sustainabilityEvidence: evidence,
    },
  });
});

export const createProduct = asyncHandler(async (req, res) => {
  const data = req.body;
  const supplier = await Supplier.findById(req.user.supplierId).lean();
  if (!supplier) throw new ApiError(404, 'Supplier profile not found.');

  const searchable = buildProductSearchableText(data);
  const { embedding, model } = await generateTextEmbedding(searchable, 'passage');

  const product = await Product.create({
    supplierId: supplier._id,
    name: data.name,
    nameTa: data.nameTa || '',
    description: data.description,
    descriptionTa: data.descriptionTa || '',
    category: data.category,
    tags: data.tags || [],
    images: data.images || [],
    basePrice: data.basePrice,
    materialComposition: data.materialComposition,
    sustainabilityDetails: data.sustainabilityDetails || '',
    sustainabilityFlags: data.sustainabilityFlags || {},
    sustainabilityStatus: 'supplier_declared',
    availableStock: data.availableStock,
    moq: data.moq,
    maxCapacity: data.maxCapacity,
    monthlyProductionCapacity: data.monthlyProductionCapacity,
    productionTimeDays: data.productionTimeDays,
    customizationAvailable: Boolean(data.customizationAvailable),
    customizationCharge: data.customizationCharge || 0,
    packagingDetails: data.packagingDetails || '',
    sampleRequiredByDefault: Boolean(data.sampleRequiredByDefault),
    approvalStatus: 'pending',
    isActive: true,
    embedding,
    embeddingModel: model,
  });

  if (Array.isArray(data.materials) && data.materials.length > 0) {
    await MaterialRecord.insertMany(
      data.materials.map((m) => ({
        ...m,
        productId: product._id,
        supplierId: supplier._id,
      }))
    );
  } else {
    await MaterialRecord.create({
      productId: product._id,
      supplierId: supplier._id,
      materialName: data.materialComposition,
      percentage: 100,
      isRecycled: Boolean(data.sustainabilityFlags?.recycled),
      isOrganic: Boolean(data.sustainabilityFlags?.organic),
      isBiodegradable: Boolean(data.sustainabilityFlags?.biodegradable),
      isReusable: Boolean(data.sustainabilityFlags?.reusable),
    });
  }

  await notifyAdmins({
    type: 'PRODUCT_PENDING_APPROVAL',
    title: `New Product Pending Approval: ${product.name}`,
    message: `${supplier.businessName} submitted "${product.name}" for marketplace approval.`,
    entityType: 'Product',
    entityId: product._id,
    actionUrl: '/admin/products',
  });

  await recordAuditLog({
    actorUserId: req.user._id,
    actorRole: req.user.role,
    action: 'PRODUCT_CREATED',
    entityType: 'Product',
    entityId: product._id,
    summary: `Supplier ${supplier.businessName} created product "${product.name}" (Pending Admin Approval).`,
  });

  res.status(201).json({
    success: true,
    message: 'Product created and submitted for Admin approval.',
    data: product,
  });
});

export const updateProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) throw new ApiError(404, 'Product not found.');

  if (req.user.role !== 'admin' && String(product.supplierId) !== String(req.user.supplierId)) {
    throw new ApiError(403, 'You can only update your own products.');
  }

  const data = req.body;
  Object.assign(product, data);

  const searchable = buildProductSearchableText(product);
  const { embedding, model } = await generateTextEmbedding(searchable, 'passage');
  product.embedding = embedding;
  product.embeddingModel = model;

  await product.save();
  res.json({ success: true, message: 'Product updated.', data: product });
});

export const deleteProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) throw new ApiError(404, 'Product not found.');

  if (req.user.role !== 'admin' && String(product.supplierId) !== String(req.user.supplierId)) {
    throw new ApiError(403, 'You can only delete your own products.');
  }

  product.isActive = false;
  await product.save();
  res.json({ success: true, message: 'Product deactivated.' });
});

export const uploadMedia = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new ApiError(400, 'No file uploaded.');
  }
  const folder = req.body.folder || 'craftconnect-media';
  const uploaded = await storeUploadedFile(req.file, folder);
  res.status(201).json({ success: true, data: uploaded });
});

export const submitSustainabilityEvidence = asyncHandler(async (req, res) => {
  const data = req.body;
  const aiExtractedSummary = await extractSustainabilityInsights({
    title: data.title,
    description: data.description,
    claimType: data.claimType,
  });

  const evidence = await SustainabilityEvidence.create({
    productId: data.productId || null,
    supplierId: req.user.supplierId,
    title: data.title,
    claimType: data.claimType,
    issuer: data.issuer || 'Supplier Self-Declaration',
    certificateNumber: data.certificateNumber || '',
    validUntil: data.validUntil ? new Date(data.validUntil) : null,
    documentUrl: data.documentUrl || '',
    description: data.description || '',
    status: 'pending_verification',
    aiExtractedSummary,
  });

  if (data.productId) {
    await Product.findOneAndUpdate(
      { _id: data.productId, supplierId: req.user.supplierId },
      { sustainabilityStatus: 'pending_verification' }
    );
  }

  await notifyAdmins({
    type: 'SUSTAINABILITY_EVIDENCE_SUBMITTED',
    title: `Sustainability Evidence Submitted: ${evidence.title}`,
    message: 'New sustainability evidence awaits Admin verification.',
    entityType: 'SustainabilityEvidence',
    entityId: evidence._id,
    actionUrl: '/admin/sustainability',
  });

  res.status(201).json({
    success: true,
    message: 'Sustainability evidence submitted for Admin review.',
    data: evidence,
  });
});

export const listProductEvidence = asyncHandler(async (req, res) => {
  const evidence = await SustainabilityEvidence.find({ productId: req.params.id })
    .sort({ createdAt: -1 })
    .lean();
  res.json({ success: true, data: evidence });
});
