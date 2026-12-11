import Supplier from '../models/Supplier.js';
import SupplierCapacityRecord from '../models/SupplierCapacityRecord.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  checkSupplierCapacity,
  getOrCreateCapacityRecord,
  getPeriodKey,
  syncSupplierSummaryCapacity,
} from '../services/capacityService.js';

export const getCapacity = asyncHandler(async (req, res) => {
  const supplierId = req.user.role === 'admin' && req.query.supplierId
    ? req.query.supplierId
    : req.user.supplierId;

  if (!supplierId) throw new ApiError(400, 'Supplier ID is required.');
  const periodKey = req.query.periodKey || getPeriodKey();
  const record = await getOrCreateCapacityRecord(supplierId, periodKey);

  const history = await SupplierCapacityRecord.find({ supplierId })
    .sort({ periodKey: -1 })
    .limit(6)
    .lean();

  res.json({ success: true, data: { current: record, history } });
});

export const updateCapacity = asyncHandler(async (req, res) => {
  const supplierId = req.user.supplierId;
  const periodKey = req.body.periodKey || getPeriodKey();
  const newTotal = Number(req.body.totalMonthlyCapacity);

  if (Number.isNaN(newTotal) || newTotal < 0) {
    throw new ApiError(400, 'Valid totalMonthlyCapacity is required.');
  }

  const record = await getOrCreateCapacityRecord(supplierId, periodKey);
  if (newTotal < record.reservedCapacity) {
    throw new ApiError(
      400,
      `Cannot reduce total capacity below currently reserved commitments (${record.reservedCapacity}).`
    );
  }

  record.totalMonthlyCapacity = newTotal;
  record.availableCapacity = newTotal - record.reservedCapacity;
  if (req.body.notes !== undefined) record.notes = String(req.body.notes);
  await record.save();

  await Supplier.findByIdAndUpdate(supplierId, { totalMonthlyCapacity: newTotal });
  await syncSupplierSummaryCapacity(supplierId, periodKey);

  res.json({ success: true, message: 'Capacity updated.', data: record });
});

export const checkAvailability = asyncHandler(async (req, res) => {
  const { supplierId, quantity = 1, targetDate } = req.query;
  const targetSupplier = supplierId || req.user.supplierId;
  if (!targetSupplier) throw new ApiError(400, 'supplierId is required.');

  const result = await checkSupplierCapacity({
    supplierId: targetSupplier,
    requiredQuantity: Number(quantity),
    targetDate: targetDate || new Date(),
  });
  res.json({ success: true, data: result });
});
