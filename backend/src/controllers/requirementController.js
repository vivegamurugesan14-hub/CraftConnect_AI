import Requirement from '../models/Requirement.js';
import Hamper from '../models/Hamper.js';
import MasterOrder from '../models/MasterOrder.js';
import QuotationRequest from '../models/QuotationRequest.js';
import Notification from '../models/Notification.js';
import Product from '../models/Product.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { roundMoney } from '../utils/priceCalculator.js';

export const createStructuredRequirement = asyncHandler(async (req, res) => {
  const data = req.body;
  const totalBudget = roundMoney(Number(data.quantity) * Number(data.budgetPerHamper));

  const requirement = await Requirement.create({
    companyId: req.user.companyId,
    customerUserId: req.user._id,
    inputMode: 'structured',
    language: data.language || req.user.preferredLanguage || 'en',
    occasion: data.occasion,
    quantity: data.quantity,
    budgetPerHamper: data.budgetPerHamper,
    totalBudget,
    deliveryDeadline: new Date(data.deliveryDeadline),
    preferredCategories: data.preferredCategories || [],
    preferredMaterials: data.preferredMaterials || [],
    packagingPreferences: data.packagingPreferences || '',
    customizationRequirements: data.customizationRequirements || '',
    sustainabilityRequirements: data.sustainabilityRequirements || {},
    additionalInstructions: data.additionalInstructions || '',
    status: 'analyzed',
  });

  res.status(201).json({
    success: true,
    message: 'Gifting requirement saved.',
    data: requirement,
  });
});

export const listMyRequirements = asyncHandler(async (req, res) => {
  const filter = req.user.role === 'admin' ? {} : { companyId: req.user.companyId };
  const requirements = await Requirement.find(filter).sort({ createdAt: -1 }).lean();
  res.json({ success: true, data: requirements });
});

export const getRequirementById = asyncHandler(async (req, res) => {
  const requirement = await Requirement.findById(req.params.id).lean();
  if (!requirement) throw new ApiError(404, 'Requirement not found.');
  if (req.user.role !== 'admin' && String(requirement.companyId) !== String(req.user.companyId)) {
    throw new ApiError(403, 'Unauthorized access to this requirement.');
  }

  const hampers = await Hamper.find({ requirementId: requirement._id }).sort({ createdAt: -1 }).lean();
  res.json({ success: true, data: { requirement, hampers } });
});

export const getCustomerDashboard = asyncHandler(async (req, res) => {
  const companyId = req.user.companyId;
  const [
    totalRequirements,
    rfqs,
    orders,
    notifications,
    recommendedProducts,
  ] = await Promise.all([
    Requirement.countDocuments({ companyId }),
    QuotationRequest.find({ companyId }).sort({ createdAt: -1 }).lean(),
    MasterOrder.find({ companyId }).sort({ createdAt: -1 }).lean(),
    Notification.find({ recipientUserId: req.user._id }).sort({ createdAt: -1 }).limit(8).lean(),
    Product.find({ approvalStatus: 'approved', isActive: true })
      .populate('supplierId', 'businessName verificationStatus')
      .sort({ createdAt: -1 })
      .limit(6)
      .lean(),
  ]);

  const pendingQuotations = rfqs.filter((r) => ['open', 'partially_quoted', 'quoted'].includes(r.status)).length;
  const activeOrders = orders.filter((o) => !['Completed', 'Cancelled'].includes(o.status));
  const completedOrders = orders.filter((o) => o.status === 'Completed');

  // Monthly procurement spend chart from real DB orders
  const monthlyMap = new Map();
  for (const ord of orders) {
    if (ord.status === 'Cancelled') continue;
    const d = new Date(ord.createdAt);
    const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
    const current = monthlyMap.get(key) || { month: key, spend: 0, orders: 0 };
    current.spend = roundMoney(current.spend + ord.totalAmount);
    current.orders += 1;
    monthlyMap.set(key, current);
  }

  res.json({
    success: true,
    data: {
      stats: {
        totalRequirements,
        pendingQuotations,
        activeOrdersCount: activeOrders.length,
        completedOrdersCount: completedOrders.length,
        totalProcurementSpend: roundMoney(
          orders.filter((o) => o.status !== 'Cancelled').reduce((s, o) => s + o.totalAmount, 0)
        ),
      },
      recentOrders: orders.slice(0, 5),
      recentRfqs: rfqs.slice(0, 5),
      notifications,
      recommendedProducts,
      procurementChart: Array.from(monthlyMap.values()).sort((a, b) => a.month.localeCompare(b.month)),
    },
  });
});
