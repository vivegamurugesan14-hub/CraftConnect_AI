import Hamper from '../models/Hamper.js';
import Product from '../models/Product.js';
import Requirement from '../models/Requirement.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { calculateHamperPricing } from '../utils/priceCalculator.js';

const buildValidatedHamperPayload = async ({ itemsInput, hamperQuantity, packagingChargePerHamper, budgetPerHamper }) => {
  const productIds = itemsInput.map((i) => i.productId);
  const products = await Product.find({
    _id: { $in: productIds },
    approvalStatus: 'approved',
    isActive: true,
  }).lean();
  const productMap = new Map(products.map((p) => [String(p._id), p]));

  const resolved = [];
  for (const item of itemsInput) {
    const product = productMap.get(String(item.productId));
    if (!product) {
      throw new ApiError(400, `Product ${item.productId} is invalid or not approved.`);
    }
    const qtyPerHamper = Math.max(1, Number(item.quantityPerHamper) || 1);
    const totalReq = qtyPerHamper * hamperQuantity;
    const isCustomized = Boolean(item.isCustomized && product.customizationAvailable);

    resolved.push({
      productId: product._id,
      supplierId: product.supplierId,
      productNameSnapshot: product.name,
      categorySnapshot: product.category,
      imageSnapshot: product.images?.[0]?.url || '',
      quantityPerHamper: qtyPerHamper,
      unitPrice: product.basePrice,
      isCustomized,
      customizationCharge: isCustomized ? product.customizationCharge || 0 : 0,
      sustainabilityStatusSnapshot: product.sustainabilityStatus,
      stockSufficient: product.availableStock >= totalReq,
      moqMet: totalReq >= product.moq,
      capacitySufficient: product.monthlyProductionCapacity >= totalReq,
    });
  }

  const pricing = calculateHamperPricing(resolved, hamperQuantity, packagingChargePerHamper || 0);
  const ratio = budgetPerHamper > 0 ? pricing.costPerHamper / budgetPerHamper : 1;
  const budgetStatus = ratio <= 1.0 ? 'within_budget' : ratio <= 1.15 ? 'near_limit' : 'over_budget';

  const warnings = [];
  if (budgetStatus === 'over_budget') {
    warnings.push(`Cost per hamper (₹${pricing.costPerHamper}) exceeds budget (₹${budgetPerHamper}).`);
  }
  pricing.items.forEach((i) => {
    if (!i.moqMet) warnings.push(`${i.productNameSnapshot}: below MOQ.`);
    if (!i.capacitySufficient) warnings.push(`${i.productNameSnapshot}: exceeds monthly supplier capacity.`);
  });

  return { pricing, budgetStatus, warnings };
};

export const createHamper = asyncHandler(async (req, res) => {
  const {
    requirementId,
    name,
    theme = 'Custom Corporate Hamper',
    hamperQuantity,
    items,
    packagingDescription = 'Eco-friendly recyclable box',
    packagingChargePerHamper = 0,
  } = req.body;

  const requirement = await Requirement.findById(requirementId).lean();
  if (!requirement) throw new ApiError(404, 'Requirement not found.');
  if (req.user.role !== 'admin' && String(requirement.companyId) !== String(req.user.companyId)) {
    throw new ApiError(403, 'Unauthorized.');
  }

  const qty = Number(hamperQuantity || requirement.quantity);
  const { pricing, budgetStatus, warnings } = await buildValidatedHamperPayload({
    itemsInput: items,
    hamperQuantity: qty,
    packagingChargePerHamper,
    budgetPerHamper: requirement.budgetPerHamper,
  });

  const hamper = await Hamper.create({
    requirementId: requirement._id,
    companyId: requirement.companyId,
    customerUserId: req.user._id,
    name: name || `${requirement.occasion} Custom Hamper`,
    theme,
    hamperQuantity: qty,
    items: pricing.items.map((i) => ({
      productId: i.productId,
      supplierId: i.supplierId,
      productNameSnapshot: i.productNameSnapshot,
      categorySnapshot: i.categorySnapshot,
      imageSnapshot: i.imageSnapshot,
      quantityPerHamper: i.quantityPerHamper,
      totalProductQuantity: i.totalProductQuantity,
      unitPriceSnapshot: i.unitPrice,
      isCustomized: i.isCustomized,
      customizationChargeSnapshot: i.customizationCharge,
      lineCostPerHamper: i.lineCostPerHamper,
      lineTotalCost: i.lineTotalCost,
      sustainabilityStatusSnapshot: i.sustainabilityStatusSnapshot,
      stockSufficient: i.stockSufficient,
      moqMet: i.moqMet,
      capacitySufficient: i.capacitySufficient,
    })),
    packagingDescription,
    packagingChargePerHamper,
    costPerHamper: pricing.costPerHamper,
    estimatedTotalCost: pricing.estimatedTotalCost,
    budgetPerHamper: requirement.budgetPerHamper,
    budgetStatus,
    validationWarnings: warnings,
    generationSource: 'manual_custom',
    isSaved: true,
  });

  res.status(201).json({ success: true, data: hamper });
});

export const getHamperById = asyncHandler(async (req, res) => {
  const hamper = await Hamper.findById(req.params.id).lean();
  if (!hamper) throw new ApiError(404, 'Hamper not found.');
  if (req.user.role !== 'admin' && String(hamper.companyId) !== String(req.user.companyId)) {
    throw new ApiError(403, 'Unauthorized access to hamper.');
  }
  res.json({ success: true, data: hamper });
});

export const updateHamper = asyncHandler(async (req, res) => {
  const hamper = await Hamper.findById(req.params.id);
  if (!hamper) throw new ApiError(404, 'Hamper not found.');
  if (req.user.role !== 'admin' && String(hamper.companyId) !== String(req.user.companyId)) {
    throw new ApiError(403, 'Unauthorized access to hamper.');
  }

  const nextQty = Number(req.body.hamperQuantity || hamper.hamperQuantity);
  const nextPackCharge = req.body.packagingChargePerHamper ?? hamper.packagingChargePerHamper;
  const nextItems = req.body.items || hamper.items;

  const { pricing, budgetStatus, warnings } = await buildValidatedHamperPayload({
    itemsInput: nextItems,
    hamperQuantity: nextQty,
    packagingChargePerHamper: nextPackCharge,
    budgetPerHamper: hamper.budgetPerHamper,
  });

  if (req.body.name) hamper.name = req.body.name;
  if (req.body.packagingDescription) hamper.packagingDescription = req.body.packagingDescription;
  if (req.body.isSaved !== undefined) hamper.isSaved = Boolean(req.body.isSaved);
  if (req.body.isSelectedForProcurement !== undefined) {
    hamper.isSelectedForProcurement = Boolean(req.body.isSelectedForProcurement);
  }

  hamper.hamperQuantity = nextQty;
  hamper.packagingChargePerHamper = nextPackCharge;
  hamper.items = pricing.items.map((i) => ({
    productId: i.productId,
    supplierId: i.supplierId,
    productNameSnapshot: i.productNameSnapshot,
    categorySnapshot: i.categorySnapshot,
    imageSnapshot: i.imageSnapshot,
    quantityPerHamper: i.quantityPerHamper,
    totalProductQuantity: i.totalProductQuantity,
    unitPriceSnapshot: i.unitPrice,
    isCustomized: i.isCustomized,
    customizationChargeSnapshot: i.customizationCharge,
    lineCostPerHamper: i.lineCostPerHamper,
    lineTotalCost: i.lineTotalCost,
    sustainabilityStatusSnapshot: i.sustainabilityStatusSnapshot,
    stockSufficient: i.stockSufficient,
    moqMet: i.moqMet,
    capacitySufficient: i.capacitySufficient,
  }));
  hamper.costPerHamper = pricing.costPerHamper;
  hamper.estimatedTotalCost = pricing.estimatedTotalCost;
  hamper.budgetStatus = budgetStatus;
  hamper.validationWarnings = warnings;

  await hamper.save();
  res.json({ success: true, message: 'Hamper updated.', data: hamper });
});
