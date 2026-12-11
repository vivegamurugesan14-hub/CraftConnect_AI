const roundCurrency = (amount) => Math.round((Number(amount) + Number.EPSILON) * 100) / 100;

export const calculateLinePricing = ({
  unitPrice = 0,
  quantity = 0,
  customizationChargePerUnit = 0,
  packagingChargePerUnit = 0,
  deliveryCharge = 0,
  discountAmount = 0,
  taxRate = 0.18,
}) => {
  const qty = Math.max(0, Number(quantity) || 0);
  const baseTotal = roundCurrency(Number(unitPrice) * qty);
  const customizationTotal = roundCurrency(Number(customizationChargePerUnit) * qty);
  const packagingTotal = roundCurrency(Number(packagingChargePerUnit) * qty);
  const logisticsTotal = roundCurrency(Number(deliveryCharge) || 0);
  const grossSubtotal = roundCurrency(baseTotal + customizationTotal + packagingTotal + logisticsTotal);
  const discount = roundCurrency(Math.min(grossSubtotal, Math.max(0, Number(discountAmount) || 0)));
  const taxableAmount = roundCurrency(grossSubtotal - discount);
  const taxAmount = roundCurrency(taxableAmount * Number(taxRate));
  const grandTotal = roundCurrency(taxableAmount + taxAmount);

  return {
    quantity: qty,
    unitPrice: roundCurrency(unitPrice),
    baseTotal,
    customizationTotal,
    packagingTotal,
    logisticsTotal,
    discount,
    taxableAmount,
    taxRate: Number(taxRate),
    taxAmount,
    grandTotal,
  };
};

export const calculateHamperPricing = (items = [], hamperQuantity = 1, packagingChargePerHamper = 0) => {
  const qty = Math.max(1, Number(hamperQuantity) || 1);
  let perHamperCost = 0;

  const normalizedItems = items.map((item) => {
    const itemQtyPerHamper = Math.max(1, Number(item.quantityPerHamper) || 1);
    const unitPrice = roundCurrency(item.unitPrice || 0);
    const customizationCharge = item.isCustomized ? roundCurrency(item.customizationCharge || 0) : 0;
    const linePerHamper = roundCurrency((unitPrice + customizationCharge) * itemQtyPerHamper);
    perHamperCost = roundCurrency(perHamperCost + linePerHamper);

    return {
      ...item,
      quantityPerHamper: itemQtyPerHamper,
      totalProductQuantity: itemQtyPerHamper * qty,
      unitPrice,
      customizationCharge,
      lineCostPerHamper: linePerHamper,
      lineTotalCost: roundCurrency(linePerHamper * qty),
    };
  });

  const packagingPerHamper = roundCurrency(packagingChargePerHamper);
  const costPerHamper = roundCurrency(perHamperCost + packagingPerHamper);
  const estimatedTotalCost = roundCurrency(costPerHamper * qty);

  return {
    items: normalizedItems,
    hamperQuantity: qty,
    packagingPerHamper,
    costPerHamper,
    estimatedTotalCost,
  };
};

export const roundMoney = roundCurrency;
