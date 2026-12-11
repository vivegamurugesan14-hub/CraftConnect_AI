import PDFDocument from 'pdfkit';

export const generateMasterOrderPdfBuffer = ({ order, company, purchaseOrders = [] }) => {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 45, size: 'A4' });
    const chunks = [];

    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', (err) => reject(err));

    // Header
    doc.fillColor('#14532d').fontSize(20).text('CraftConnect AI', { align: 'left' });
    doc.fillColor('#4b5563').fontSize(10).text('Sustainable Corporate Gifting & Intelligent Procurement Platform');
    doc.moveDown(0.5);
    doc.moveTo(45, doc.y).lineTo(550, doc.y).strokeColor('#d1fae5').stroke();
    doc.moveDown(0.8);

    doc.fillColor('#111827').fontSize(15).text(`Consolidated Corporate Quotation & Order Summary`);
    doc.fontSize(10).fillColor('#374151');
    doc.text(`Order Number: ${order.orderNumber}`);
    doc.text(`Status: ${order.status}`);
    doc.text(`Issue Date: ${new Date(order.createdAt).toLocaleDateString('en-IN')}`);
    doc.text(`Expected Delivery: ${new Date(order.expectedDeliveryDate).toLocaleDateString('en-IN')}`);
    doc.moveDown(0.8);

    // Company details
    doc.fillColor('#14532d').fontSize(12).text('Corporate Buyer Details');
    doc.fillColor('#111827').fontSize(10);
    doc.text(`Company: ${company?.name || 'Corporate Customer'}`);
    if (company?.gstNumber) doc.text(`GSTIN: ${company.gstNumber}`);
    doc.text(`Delivery Address: ${order.deliveryAddress}`);
    doc.moveDown(0.8);

    // Line items
    doc.fillColor('#14532d').fontSize(12).text('Selected Supplier Product Lines');
    doc.moveDown(0.4);

    order.lines.forEach((line, idx) => {
      doc.fillColor('#111827').fontSize(10).text(
        `${idx + 1}. ${line.productName} — Supplier: ${line.supplierName}`
      );
      doc.fillColor('#4b5563').fontSize(9).text(
        `   Qty: ${line.quantity} | Unit Price: INR ${line.unitPrice} | Custom+Pack+Logistics: INR ${(line.customizationTotal + line.packagingTotal + line.logisticsTotal).toFixed(2)} | Tax: INR ${line.taxAmount.toFixed(2)} | Line Total: INR ${line.lineGrandTotal.toFixed(2)}`
      );
      doc.moveDown(0.3);
    });

    if (purchaseOrders.length > 0) {
      doc.moveDown(0.5);
      doc.fillColor('#14532d').fontSize(12).text('Purchase Order Allocation Summary');
      purchaseOrders.forEach((po) => {
        doc.fillColor('#374151').fontSize(9).text(
          `• ${po.poNumber}: ${po.productNameSnapshot} (${po.allocatedQuantity} units) — Status: ${po.status}`
        );
      });
    }

    doc.moveDown(1);
    doc.moveTo(45, doc.y).lineTo(550, doc.y).strokeColor('#e5e7eb').stroke();
    doc.moveDown(0.5);

    // Financial Totals
    doc.fillColor('#111827').fontSize(11);
    doc.text(`Subtotal: INR ${order.subtotalAmount.toFixed(2)}`, { align: 'right' });
    if (order.discountAmount > 0) {
      doc.text(`Discount: -INR ${order.discountAmount.toFixed(2)}`, { align: 'right' });
    }
    doc.text(`Applicable Taxes: INR ${order.taxAmount.toFixed(2)}`, { align: 'right' });
    doc.fillColor('#14532d').fontSize(13).text(`Grand Total: INR ${order.totalAmount.toFixed(2)}`, { align: 'right' });

    doc.moveDown(1.2);
    doc.fillColor('#6b7280').fontSize(8).text(`Terms & Conditions: ${order.termsAndConditions}`);
    doc.end();
  });
};
