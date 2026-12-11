import request from 'supertest';
import app from '../src/app.js';
import { connectDB, disconnectDB } from '../src/config/db.js';
import User from '../src/models/User.js';

describe('CraftConnect AI — Security, Tenant Isolation & Validation Edge Cases', () => {
  let companyAToken;
  let companyBToken;
  let companyAReqId;

  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    await connectDB();

    const regA = await request(app).post('/api/auth/register/customer').send({
      fullName: 'Buyer A',
      email: 'buyera@companya.com',
      password: 'Password#123',
      phone: '9999911111',
      companyName: 'Company Alpha Pvt Ltd',
    });
    companyAToken = regA.body.data.token;

    const regB = await request(app).post('/api/auth/register/customer').send({
      fullName: 'Buyer B',
      email: 'buyerb@companyb.com',
      password: 'Password#123',
      phone: '9999922222',
      companyName: 'Company Beta Pvt Ltd',
    });
    companyBToken = regB.body.data.token;

    const reqA = await request(app)
      .post('/api/requirements')
      .set('Authorization', `Bearer ${companyAToken}`)
      .send({
        occasion: 'Annual Townhall',
        quantity: 100,
        budgetPerHamper: 1000,
        deliveryDeadline: new Date(Date.now() + 25 * 24 * 60 * 60 * 1000).toISOString(),
      });
    companyAReqId = reqA.body.data._id;
  });

  afterAll(async () => {
    await disconnectDB();
  });

  test('Enforces strict cross-company isolation on requirements', async () => {
    const res = await request(app)
      .get(`/api/requirements/${companyAReqId}`)
      .set('Authorization', `Bearer ${companyBToken}`);
    expect(res.status).toBe(403);
  });

  test('Blocks unauthenticated access to protected endpoints', async () => {
    const res = await request(app).get('/api/orders');
    expect(res.status).toBe(401);
  });

  test('Blocks customer from accessing admin endpoints', async () => {
    const res = await request(app)
      .get('/api/admin/dashboard')
      .set('Authorization', `Bearer ${companyAToken}`);
    expect(res.status).toBe(403);
  });

  test('Rejects invalid ranking weight sums on admin config', async () => {
    const adminUser = await User.create({
      fullName: 'Sec Admin',
      email: 'secadmin@craftconnect.ai',
      passwordHash: await User.hashPassword('AdminPass#2026'),
      role: 'admin',
    });
    const loginRes = await request(app)
      .post('/api/auth/login')
      .send({ email: adminUser.email, password: 'AdminPass#2026' });

    const res = await request(app)
      .put('/api/admin/ranking-weights')
      .set('Authorization', `Bearer ${loginRes.body.data.token}`)
      .send({
        quality: 50,
        price: 50,
        capacity: 20,
        deliveryReliability: 10,
        sustainabilityEvidence: 10,
      });
    expect(res.status).toBe(400);
  });
});
