import Supplier from '../models/Supplier.js';
import SupplierCapacityRecord from '../models/SupplierCapacityRecord.js';
import { ApiError } from '../utils/ApiError.js';

export const getPeriodKey = (dateInput = new Date()) => {
  const d = new Date(dateInput);
  const year = d.getUTCFullYear();
  const month = String(d.getUTCMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
};

export const getOrCreateCapacityRecord = async (supplierId, periodKey = getPeriodKey()) => {
  let record = await SupplierCapacityRecord.findOne({ supplierId, periodKey });
  if (!record) {
    const supplier = await Supplier.findById(supplierId).lean();
    if (!supplier) throw new ApiError(404, 'Supplier not found.');
    const total = Math.max(0, Number(supplier.totalMonthlyCapacity) || 1000);
    record = await SupplierCapacityRecord.create({
      supplierId,
      periodKey,
      totalMonthlyCapacity: total,
      reservedCapacity: 0,
      availableCapacity: total,
      allocations: [],
    });
  }
  return record;
};

export const checkSupplierCapacity = async ({ supplierId, requiredQuantity, targetDate = new Date() }) => {
  const periodKey = getPeriodKey(targetDate);
  const record = await getOrCreateCapacityRecord(supplierId, periodKey);
  return {
    periodKey,
    totalMonthlyCapacity: record.totalMonthlyCapacity,
    reservedCapacity: record.reservedCapacity,
    availableCapacity: record.availableCapacity,
    isSufficient: record.availableCapacity >= Number(requiredQuantity),
  };
};

export const syncSupplierSummaryCapacity = async (supplierId, periodKey = getPeriodKey()) => {
  const record = await SupplierCapacityRecord.findOne({ supplierId, periodKey }).lean();
  if (!record) return null;
  return Supplier.findByIdAndUpdate(
    supplierId,
    {
      totalMonthlyCapacity: record.totalMonthlyCapacity,
      availableMonthlyCapacity: record.availableCapacity,
      reservedMonthlyCapacity: record.reservedCapacity,
    },
    { new: true }
  );
};

export const reserveCapacityForPurchaseOrder = async ({
  supplierId,
  purchaseOrderId,
  productId,
  quantity,
  expectedCompletionDate = new Date(),
}) => {
  const qty = Math.max(1, Number(quantity));
  const periodKey = getPeriodKey(expectedCompletionDate);
  await getOrCreateCapacityRecord(supplierId, periodKey);

  // Prevent duplicate reservation for the same PurchaseOrder and atomically ensure sufficient capacity
  const updated = await SupplierCapacityRecord.findOneAndUpdate(
    {
      supplierId,
      periodKey,
      availableCapacity: { $gte: qty },
      'allocations.purchaseOrderId': { $ne: purchaseOrderId },
    },
    {
      $inc: { reservedCapacity: qty, availableCapacity: -qty },
      $push: {
        allocations: {
          purchaseOrderId,
          productId,
          quantityReserved: qty,
          status: 'reserved',
          expectedCompletionDate,
          reservedAt: new Date(),
        },
      },
    },
    { new: true }
  );

  if (!updated) {
    const existing = await SupplierCapacityRecord.findOne({
      supplierId,
      periodKey,
      'allocations.purchaseOrderId': purchaseOrderId,
    }).lean();
    if (existing) {
      throw new ApiError(409, 'Capacity is already allocated for this purchase order.');
    }
    throw new ApiError(
      400,
      `Insufficient supplier monthly capacity in ${periodKey} to reserve ${qty} units.`
    );
  }

  await syncSupplierSummaryCapacity(supplierId, periodKey);
  return updated;
};

export const releaseCapacityForPurchaseOrder = async ({ supplierId, purchaseOrderId }) => {
  const records = await SupplierCapacityRecord.find({
    supplierId,
    'allocations.purchaseOrderId': purchaseOrderId,
  });

  for (const record of records) {
    const alloc = record.allocations.find(
      (a) => String(a.purchaseOrderId) === String(purchaseOrderId) && a.status === 'reserved'
    );
    if (alloc) {
      const releaseQty = alloc.quantityReserved;
      alloc.status = 'released';
      alloc.releasedAt = new Date();
      record.reservedCapacity = Math.max(0, record.reservedCapacity - releaseQty);
      record.availableCapacity = Math.min(
        record.totalMonthlyCapacity,
        record.availableCapacity + releaseQty
      );
      await record.save();
      await syncSupplierSummaryCapacity(supplierId, record.periodKey);
    }
  }
};

export const completeCapacityForPurchaseOrder = async ({ supplierId, purchaseOrderId }) => {
  const records = await SupplierCapacityRecord.find({
    supplierId,
    'allocations.purchaseOrderId': purchaseOrderId,
  });

  for (const record of records) {
    const alloc = record.allocations.find(
      (a) => String(a.purchaseOrderId) === String(purchaseOrderId) && a.status === 'reserved'
    );
    if (alloc) {
      alloc.status = 'completed';
      alloc.releasedAt = new Date();
      record.reservedCapacity = Math.max(0, record.reservedCapacity - alloc.quantityReserved);
      record.availableCapacity = Math.min(
        record.totalMonthlyCapacity,
        record.availableCapacity + alloc.quantityReserved
      );
      await record.save();
      await syncSupplierSummaryCapacity(supplierId, record.periodKey);
    }
  }
};
