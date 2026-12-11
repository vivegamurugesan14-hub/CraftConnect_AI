import request from 'supertest';
import app from '../src/app.js';
import { connectDB, disconnectDB } from '../src/config/db.js';
import User from '../src/models/User.js';
import SupplierCapacityRecord from '../src/models/SupplierCapacityRecord.js';
import { getPeriodKey } from '../src/services/capacityService.js';

describe('CraftConnect AI — Advanced Procurement, Recovery, Approvals & Capacity Edge Cases', () => {
  let adminToken;
  let customerToken;
  let approverToken;
  let supAToken;
  let supBToken;
  let supAId;
  let supBId;
  let prodAId;
  let prodBId;
  let reqId;

  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    await connectDB();

    const admin = await User.create({
      fullName: 'Adv Admin',
      email: 'advadmin@craftconnect.ai',
      passwordHash: await User.hashPassword('AdminPass#2026'),
      role: 'admin',
    });
    const admLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: admin.email, password: 'AdminPass#2026' });
    adminToken = admLogin.body.data.token;

    const cust = await request(app).post('/api/auth/register/customer').send({
      fullName: 'Corp Admin',
      email: 'corp@advbuyer.in',
      password: 'Password#123',
      phone: '9876543210',
      companyName: 'Adv Buyer Enterprises',
    });
    customerToken = cust.body.data.token;

    // Enable company approval threshold of ₹10,000 and add an authorized approver
    await request(app)
      .put('/api/companies/profile')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        approvalSettings: {
          requireApprovalAboveThreshold: true,
          approvalThresholdAmount: 10000,
        },
      });

    await request(app)
      .post('/api/companies/members')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        fullName: 'Finance Approver',
        email: 'approver@advbuyer.in',
        password: 'Password#123',
        companyRole: 'authorized_approver',
      });

    const appLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'approver@advbuyer.in', password: 'Password#123' });
    approverToken = appLogin.body.data.token;

    // Register & verify 2 suppliers in the same category
    const regA = await request(app).post('/api/auth/register/supplier').send({
      ownerName: 'Maker A',
      businessName: 'Eco Pack Maker A',
      email: 'makera@eco.in',
      password: 'Password#123',
      phone: '9800000001',
      category: 'eco_friendly',
      address: 'Chennai, TN',
      description: 'Recycled corporate stationery supplier A.',
      totalMonthlyCapacity: 500,
    });
    supAToken = regA.body.data.token;
    supAId = regA.body.data.supplier._id;

    const regB = await request(app).post('/api/auth/register/supplier').send({
      ownerName: 'Maker B',
      businessName: 'Eco Pack Maker B',
      email: 'makerb@eco.in',
      password: 'Password#123',
      phone: '9800000002',
      category: 'eco_friendly',
      address: 'Madurai, TN',
      description: 'Recycled corporate stationery supplier B.',
      totalMonthlyCapacity: 600,
    });
    supBToken = regB.body.data.token;
    supBId = regB.body.data.supplier._id;

    await request(app)
      .patch(`/api/admin/suppliers/${supAId}/verification`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ verificationStatus: 'approved' });
    await request(app)
      .patch(`/api/admin/suppliers/${supBId}/verification`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ verificationStatus: 'approved' });

    const pA = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${supAToken}`)
      .send({
        name: 'Recycled Notebook Set A',
        description: 'Recycled cotton-rag corporate notebook.',
        category: 'eco_friendly',
        basePrice: 200,
        materialComposition: 'Recycled cotton paper',
        availableStock: 400,
        moq: 10,
        maxCapacity: 500,
        monthlyProductionCapacity: 500,
        productionTimeDays: 7,
      });
    prodAId = pA.body.data._id;

    const pB = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${supBToken}`)
      .send({
        name: 'Recycled Notebook Set B',
        description: 'Alternative recycled corporate notebook.',
        category: 'eco_friendly',
        basePrice: 210,
        materialComposition: 'Recycled cotton paper',
        availableStock: 500,
        moq: 10,
        maxCapacity: 600,
        monthlyProductionCapacity: 600,
        productionTimeDays: 7,
      });
    prodBId = pB.body.data._id;

    await request(app)
      .patch(`/api/admin/products/${prodAId}/approval`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ approvalStatus: 'approved' });
    await request(app)
      .patch(`/api/admin/products/${prodBId}/approval`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ approvalStatus: 'approved' });

    const rRes = await request(app)
      .post('/api/requirements')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        occasion: 'Conference Kits',
        quantity: 200,
        budgetPerHamper: 500,
        deliveryDeadline: new Date(Date.now() + 25 * 24 * 60 * 60 * 1000).toISOString(),
      });
    reqId = rRes.body.data._id;
  });

  afterAll(async () => {
    await disconnectDB();
  });

  test('Handles quotation revision, expiry rejection, company threshold approval, PO rejection & alternative supplier replacement', async () => {
    const rfqRes = await request(app)
      .post('/api/quotations/request')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        requirementId: reqId,
        deliveryLocation: 'Bengaluru',
        items: [{ productId: prodAId, requiredQuantity: 200, supplierIds: [supAId, supBId] }],
      });
    expect(rfqRes.status).toBe(201);
    const rfqId = rfqRes.body.data._id;

    const estDeliv = new Date(Date.now() + 12 * 24 * 60 * 60 * 1000).toISOString();

    // Expired quotation submitted by B -> must fail eligibility / order selection
    const expiredQ = await request(app)
      .post('/api/quotations/submit')
      .set('Authorization', `Bearer ${supBToken}`)
      .send({
        quotationRequestId: rfqId,
        productId: prodBId,
        unitPrice: 190,
        quantityOffered: 200,
        productionDurationDays: 7,
        estimatedDeliveryDate: estDeliv,
        validUntil: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
      });
    expect(expiredQ.status).toBe(201);

    // Selecting expired quote fails
    const failSelect = await request(app)
      .post('/api/quotations/select')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        quotationRequestId: rfqId,
        deliveryAddress: 'Bengaluru Tech Park',
        selections: [{ productId: prodBId, quotationId: expiredQ.body.data._id }],
      });
    expect(failSelect.status).toBe(400);

    // Supplier A submits valid quotation and revises it
    const qARes = await request(app)
      .post('/api/quotations/submit')
      .set('Authorization', `Bearer ${supAToken}`)
      .send({
        quotationRequestId: rfqId,
        productId: prodAId,
        unitPrice: 220,
        quantityOffered: 200,
        productionDurationDays: 8,
        estimatedDeliveryDate: estDeliv,
        validUntil: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
      });
    expect(qARes.status).toBe(201);

    const revRes = await request(app)
      .put(`/api/quotations/${qARes.body.data._id}/revise`)
      .set('Authorization', `Bearer ${supAToken}`)
      .send({ unitPrice: 195 });
    expect(revRes.status).toBe(200);
    expect(revRes.body.data.currentVersion).toBe(2);
    expect(revRes.body.data.versionHistory.length).toBe(2);

    // Select Supplier A -> order total > ₹10,000 triggers CompanyApproval!
    const orderRes = await request(app)
      .post('/api/quotations/select')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        quotationRequestId: rfqId,
        deliveryAddress: 'Bengaluru Tech Park',
        selections: [{ productId: prodAId, quotationId: qARes.body.data._id, allocatedQuantity: 200 }],
      });
    expect(orderRes.status).toBe(201);
    expect(orderRes.body.data.masterOrder.requiresCompanyApproval).toBe(true);
    expect(orderRes.body.data.masterOrder.companyApprovalStatus).toBe('pending');
    const poAId = orderRes.body.data.purchaseOrders[0]._id;

    // Approve company threshold request
    const approvalsRes = await request(app)
      .get('/api/company-approvals')
      .set('Authorization', `Bearer ${approverToken}`);
    const approvalId = approvalsRes.body.data[0]._id;

    const appDecide = await request(app)
      .patch(`/api/company-approvals/${approvalId}`)
      .set('Authorization', `Bearer ${approverToken}`)
      .send({ status: 'approved' });
    expect(appDecide.status).toBe(200);

    // Simulate Supplier A rejecting PO -> releases capacity & finds alternative Supplier B
    const rejRes = await request(app)
      .patch(`/api/orders/purchase-orders/${poAId}/status`)
      .set('Authorization', `Bearer ${supAToken}`)
      .send({ status: 'Rejected', reason: 'Raw paper batch delayed' });
    expect(rejRes.status).toBe(200);

    const capAfterRelease = await SupplierCapacityRecord.findOne({
      supplierId: supAId,
      periodKey: getPeriodKey(estDeliv),
    }).lean();
    expect(capAfterRelease.reservedCapacity).toBe(0);
    expect(capAfterRelease.availableCapacity).toBe(500);

    // Discover alternative suppliers
    const altRes = await request(app)
      .get(`/api/orders/purchase-orders/${poAId}/alternatives`)
      .set('Authorization', `Bearer ${customerToken}`);
    expect(altRes.status).toBe(200);
    expect(altRes.body.data.alternatives.some((a) => String(a.supplierId) === String(supBId))).toBe(true);

    // Approve replacement with Supplier B
    const repRes = await request(app)
      .post(`/api/orders/purchase-orders/${poAId}/replace`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        replacementSupplierId: supBId,
        replacementProductId: prodBId,
        reason: 'Recovery replacement approved',
      });
    expect(repRes.status).toBe(201);
    expect(repRes.body.data.replacementPO.status).toBe('Sent');
  });
});
