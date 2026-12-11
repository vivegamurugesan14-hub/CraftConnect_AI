import request from 'supertest';
import mongoose from 'mongoose';
import app from '../src/app.js';
import { connectDB, disconnectDB } from '../src/config/db.js';
import User from '../src/models/User.js';
import SupplierCapacityRecord from '../src/models/SupplierCapacityRecord.js';
import { getPeriodKey } from '../src/services/capacityService.js';

describe('CraftConnect AI — Complete End-to-End Procurement Workflow', () => {
  let adminToken;
  let customerToken;
  let supplier1Token;
  let supplier2Token;
  let supplier1Id;
  let supplier2Id;
  let product1Id;
  let product2Id;
  let requirementId;
  let hamperId;
  let rfqId;
  let quote1Id;
  let quote2Id;
  let masterOrderId;
  let po1Id;
  let sampleId;

  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    await connectDB();

    const adminUser = await User.create({
      fullName: 'Test Admin',
      email: 'admin@test.craftconnect.ai',
      passwordHash: await User.hashPassword('AdminPass#2026'),
      role: 'admin',
    });

    const loginRes = await request(app)
      .post('/api/auth/login')
      .send({ email: adminUser.email, password: 'AdminPass#2026' });
    adminToken = loginRes.body.data.token;
  });

  afterAll(async () => {
    await disconnectDB();
  });

  test('1. Customer and Suppliers register (Suppliers start as Pending Verification)', async () => {
    const custRes = await request(app)
      .post('/api/auth/register/customer')
      .send({
        fullName: 'Priya Menon',
        email: 'priya@acme-eco.in',
        password: 'Password#123',
        phone: '9876543210',
        companyName: 'Acme Eco Corp',
        gstNumber: '33ABCDE1234F1Z2',
      });
    expect(custRes.status).toBe(201);
    customerToken = custRes.body.data.token;

    const sup1Res = await request(app)
      .post('/api/auth/register/supplier')
      .send({
        ownerName: 'Arun Crafts',
        businessName: 'Arun Bamboo & Eco Works',
        email: 'arun@bamboo.in',
        password: 'Password#123',
        phone: '9876500001',
        category: 'sustainable_lifestyle',
        address: '10 Green Street, Coimbatore',
        description: 'Manufacturer of reusable bamboo bottles and eco-friendly office kits.',
        totalMonthlyCapacity: 2000,
      });
    expect(sup1Res.status).toBe(201);
    expect(sup1Res.body.data.supplier.verificationStatus).toBe('pending_verification');
    supplier1Token = sup1Res.body.data.token;
    supplier1Id = sup1Res.body.data.supplier._id;

    const sup2Res = await request(app)
      .post('/api/auth/register/supplier')
      .send({
        ownerName: 'Deepa Naturals',
        businessName: 'Deepa Organic Soaps',
        email: 'deepa@organics.in',
        password: 'Password#123',
        phone: '9876500002',
        category: 'organic',
        address: '22 Hill View, Ooty',
        description: 'Cold-pressed herbal soaps and natural corporate wellness boxes.',
        totalMonthlyCapacity: 1500,
      });
    expect(sup2Res.status).toBe(201);
    supplier2Token = sup2Res.body.data.token;
    supplier2Id = sup2Res.body.data.supplier._id;

    // Unverified supplier cannot create products
    const blockedProd = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${supplier1Token}`)
      .send({
        name: 'Blocked Bottle',
        description: 'Should fail before verification',
        category: 'sustainable_lifestyle',
        basePrice: 500,
        materialComposition: 'Stainless steel',
        availableStock: 100,
        moq: 10,
        maxCapacity: 500,
        monthlyProductionCapacity: 500,
        productionTimeDays: 7,
      });
    expect(blockedProd.status).toBe(403);
  });

  test('2. Admin verifies suppliers; suppliers list products; Admin approves products', async () => {
    const v1 = await request(app)
      .patch(`/api/admin/suppliers/${supplier1Id}/verification`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ verificationStatus: 'approved', verificationNotes: 'Verified KYC' });
    expect(v1.status).toBe(200);

    const v2 = await request(app)
      .patch(`/api/admin/suppliers/${supplier2Id}/verification`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ verificationStatus: 'approved', verificationNotes: 'Verified KYC' });
    expect(v2.status).toBe(200);

    const p1 = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${supplier1Token}`)
      .send({
        name: 'Bamboo Lid Reusable Flask',
        nameTa: 'மூங்கில் மூடி மறுபயன்பாட்டு பாட்டில்',
        description: 'Eco-friendly reusable stainless steel corporate gift bottle with bamboo cap.',
        category: 'sustainable_lifestyle',
        basePrice: 450,
        materialComposition: '304 Stainless Steel and Bamboo',
        sustainabilityFlags: { reusable: true, plasticFreePackaging: true },
        availableStock: 1000,
        moq: 20,
        maxCapacity: 2000,
        monthlyProductionCapacity: 2000,
        productionTimeDays: 10,
        customizationAvailable: true,
        customizationCharge: 30,
        sampleRequiredByDefault: true,
      });
    expect(p1.status).toBe(201);
    expect(p1.body.data.approvalStatus).toBe('pending');
    product1Id = p1.body.data._id;

    const p2 = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${supplier2Token}`)
      .send({
        name: 'Herbal Vetiver Organic Soap Set',
        nameTa: 'வெட்டிவேர் இயற்கை சோப்பு தொகுப்பு',
        description: 'Organic cold-pressed vetiver soap gift pack in recycled kraft box.',
        category: 'organic',
        basePrice: 280,
        materialComposition: 'Organic coconut oil, vetiver extract',
        sustainabilityFlags: { organic: true, biodegradable: true, plasticFreePackaging: true },
        availableStock: 800,
        moq: 20,
        maxCapacity: 1500,
        monthlyProductionCapacity: 1500,
        productionTimeDays: 7,
      });
    expect(p2.status).toBe(201);
    product2Id = p2.body.data._id;

    // Unapproved products must not appear in customer marketplace
    const hiddenCheck = await request(app).get('/api/products');
    expect(hiddenCheck.body.data.products.length).toBe(0);

    // Admin approves both products
    await request(app)
      .patch(`/api/admin/products/${product1Id}/approval`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ approvalStatus: 'approved' });
    await request(app)
      .patch(`/api/admin/products/${product2Id}/approval`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ approvalStatus: 'approved' });

    const visibleCheck = await request(app).get('/api/products?q=bamboo');
    expect(visibleCheck.status).toBe(200);
    expect(visibleCheck.body.data.products.length).toBeGreaterThanOrEqual(1);
  });

  test('3. Customer analyzes requirement (EN & Tamil) and generates + customizes AI hampers', async () => {
    const analyzeRes = await request(app)
      .post('/api/ai/analyze-requirement')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        prompt:
          'I need 200 eco-friendly corporate gift hampers for our annual company celebration. Budget is ₹1200 per hamper. Include reusable bottles and organic soaps. Delivery within 30 days.',
        language: 'en',
      });
    expect(analyzeRes.status).toBe(201);
    expect(analyzeRes.body.data.requirement.quantity).toBe(200);
    expect(analyzeRes.body.data.requirement.budgetPerHamper).toBe(1200);
    requirementId = analyzeRes.body.data.requirement._id;

    // Tamil requirement extraction also succeeds
    const tamilRes = await request(app)
      .post('/api/ai/analyze-requirement')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        prompt: 'எங்கள் நிறுவன ஆண்டு விழாவிற்கு 100 இயற்கை பரிசு கூடைகள் ₹1000 பட்ஜெட்டில் 20 நாட்கள் உள்ளே வேண்டும்.',
        language: 'ta',
      });
    expect(tamilRes.status).toBe(201);

    const genRes = await request(app)
      .post('/api/ai/generate-hamper')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ requirementId, language: 'en' });
    expect(genRes.status).toBe(201);
    expect(genRes.body.data.hampers.length).toBeGreaterThanOrEqual(1);

    const firstHamper = genRes.body.data.hampers[0];
    hamperId = firstHamper._id;

    // Validate backend-calculated real product IDs
    const validIds = new Set([String(product1Id), String(product2Id)]);
    firstHamper.items.forEach((it) => {
      expect(validIds.has(String(it.productId))).toBe(true);
    });

    // Customize hamper
    const customRes = await request(app)
      .put(`/api/hampers/${hamperId}`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        name: 'Annual Celebration Custom Eco Hamper',
        hamperQuantity: 200,
        items: [
          { productId: product1Id, quantityPerHamper: 1, isCustomized: true },
          { productId: product2Id, quantityPerHamper: 1, isCustomized: false },
        ],
      });
    expect(customRes.status).toBe(200);
    // Backend price: (450+30) + 280 = 760 per hamper
    expect(customRes.body.data.costPerHamper).toBe(760);
    expect(customRes.body.data.budgetStatus).toBe('within_budget');
  });

  test('4. RFQ dispatch, private supplier quotations, ranking comparison, and order + capacity reservation', async () => {
    const rfqRes = await request(app)
      .post('/api/quotations/request')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        requirementId,
        hamperId,
        deliveryLocation: 'Chennai Corporate Campus',
        items: [
          { productId: product1Id, requiredQuantity: 200, customizationRequested: true },
          { productId: product2Id, requiredQuantity: 200, customizationRequested: false },
        ],
      });
    expect(rfqRes.status).toBe(201);
    rfqId = rfqRes.body.data._id;

    const validUntil = new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString();
    const estDelivery = new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString();

    const q1Res = await request(app)
      .post('/api/quotations/submit')
      .set('Authorization', `Bearer ${supplier1Token}`)
      .send({
        quotationRequestId: rfqId,
        productId: product1Id,
        unitPrice: 440,
        quantityOffered: 200,
        customizationChargePerUnit: 25,
        packagingChargePerUnit: 15,
        deliveryCharge: 1200,
        productionDurationDays: 10,
        estimatedDeliveryDate: estDelivery,
        validUntil,
        sampleRequired: true,
      });
    expect(q1Res.status).toBe(201);
    quote1Id = q1Res.body.data._id;

    const q2Res = await request(app)
      .post('/api/quotations/submit')
      .set('Authorization', `Bearer ${supplier2Token}`)
      .send({
        quotationRequestId: rfqId,
        productId: product2Id,
        unitPrice: 270,
        quantityOffered: 200,
        packagingChargePerUnit: 10,
        deliveryCharge: 800,
        productionDurationDays: 8,
        estimatedDeliveryDate: estDelivery,
        validUntil,
      });
    expect(q2Res.status).toBe(201);
    quote2Id = q2Res.body.data._id;

    // Supplier 2 must NOT see Supplier 1's quotation
    const sup2Rfqs = await request(app)
      .get(`/api/quotations/requests/${rfqId}`)
      .set('Authorization', `Bearer ${supplier2Token}`);
    expect(sup2Rfqs.status).toBe(200);
    expect(sup2Rfqs.body.data.quotations.length).toBe(1);
    expect(String(sup2Rfqs.body.data.quotations[0]._id)).toBe(String(quote2Id));

    // Customer compares quotations
    const cmpRes = await request(app)
      .get(`/api/quotations/compare/${rfqId}`)
      .set('Authorization', `Bearer ${customerToken}`);
    expect(cmpRes.status).toBe(200);
    expect(cmpRes.body.data.itemComparisons.length).toBe(2);
    expect(cmpRes.body.data.itemComparisons[0].quotations[0].isEligible).toBe(true);

    // Select quotations & create MasterOrder + PurchaseOrders
    const orderRes = await request(app)
      .post('/api/quotations/select')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        quotationRequestId: rfqId,
        deliveryAddress: '42 Tidal Park Road, Chennai',
        selections: [
          { productId: product1Id, quotationId: quote1Id, allocatedQuantity: 200 },
          { productId: product2Id, quotationId: quote2Id, allocatedQuantity: 200 },
        ],
      });
    expect(orderRes.status).toBe(201);
    masterOrderId = orderRes.body.data.masterOrder._id;
    const pos = orderRes.body.data.purchaseOrders;
    expect(pos.length).toBe(2);
    po1Id = pos.find((p) => String(p.productId) === String(product1Id))._id;

    // Verify capacity was reserved atomically
    const capRecord = await SupplierCapacityRecord.findOne({
      supplierId: supplier1Id,
      periodKey: getPeriodKey(estDelivery),
    }).lean();
    expect(capRecord.reservedCapacity).toBe(200);
    expect(capRecord.availableCapacity).toBe(1800);

    // Consolidated PDF generation succeeds
    const pdfRes = await request(app)
      .get(`/api/orders/${masterOrderId}/pdf`)
      .set('Authorization', `Bearer ${customerToken}`);
    expect(pdfRes.status).toBe(200);
    expect(pdfRes.headers['content-type']).toContain('application/pdf');
  });

  test('5. Sample approval gate, production, inspection, payment, completion, and review', async () => {
    // Supplier 1 accepts PO1
    const accRes = await request(app)
      .patch(`/api/orders/purchase-orders/${po1Id}/status`)
      .set('Authorization', `Bearer ${supplier1Token}`)
      .send({ status: 'Accepted' });
    expect(accRes.status).toBe(200);

    // Cannot jump straight to Production In Progress before sample approval
    const blockedProd = await request(app)
      .patch(`/api/orders/purchase-orders/${po1Id}/status`)
      .set('Authorization', `Bearer ${supplier1Token}`)
      .send({ status: 'Production In Progress' });
    expect(blockedProd.status).toBe(400);

    // Submit & approve sample
    const sampleSub = await request(app)
      .post('/api/sample-approvals')
      .set('Authorization', `Bearer ${supplier1Token}`)
      .send({
        purchaseOrderId: po1Id,
        sampleNotes: 'Engraved logo sample ready',
      });
    expect(sampleSub.status).toBe(201);
    sampleId = sampleSub.body.data._id;

    const sampleApp = await request(app)
      .patch(`/api/sample-approvals/${sampleId}/status`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ status: 'approved' });
    expect(sampleApp.status).toBe(200);

    // Now production can start
    const prodStart = await request(app)
      .patch(`/api/orders/purchase-orders/${po1Id}/status`)
      .set('Authorization', `Bearer ${supplier1Token}`)
      .send({ status: 'Production In Progress' });
    expect(prodStart.status).toBe(200);

    await request(app)
      .patch(`/api/orders/purchase-orders/${po1Id}/status`)
      .set('Authorization', `Bearer ${supplier1Token}`)
      .send({ status: 'Ready For Collection' });

    await request(app)
      .patch(`/api/orders/purchase-orders/${po1Id}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'Collected' });

    await request(app)
      .patch(`/api/orders/purchase-orders/${po1Id}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'Quality Inspection' });

    // Record passed Quality Inspection
    const inspRes = await request(app)
      .post('/api/inspections')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        masterOrderId,
        purchaseOrderId: po1Id,
        receivedQuantity: 200,
        passedQuantity: 200,
        failedQuantity: 0,
        result: 'passed',
        qualityNotes: 'All 200 bottles passed engraving and seal checks.',
      });
    expect(inspRes.status).toBe(201);
    expect(inspRes.body.data.purchaseOrder.status).toBe('Completed');

    // Simulated payment
    const payRes = await request(app)
      .post('/api/payments')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ masterOrderId, paymentMethod: 'corporate_invoice_simulated' });
    expect(payRes.status).toBe(201);
    expect(payRes.body.data.isSimulated).toBe(true);
  });
});
