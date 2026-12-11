import { connectDB, disconnectDB } from '../src/config/db.js';
import { seedDemoData } from '../src/seed/seed.js';
import Supplier from '../src/models/Supplier.js';
import Product from '../src/models/Product.js';
import SustainabilityEvidence from '../src/models/SustainabilityEvidence.js';

describe('Development Database Seed Script', () => {
  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    await connectDB();
  });

  afterAll(async () => {
    await disconnectDB();
  });

  test('Seeds demo admin, corporate buyer, 5 supplier categories, products, and sustainability evidence', async () => {
    const summary = await seedDemoData({ clearExisting: true });
    expect(summary.suppliersCount).toBe(5);

    const [suppliers, products, evidence] = await Promise.all([
      Supplier.countDocuments({ isDemoData: true }),
      Product.countDocuments({ isDemoData: true, approvalStatus: 'approved' }),
      SustainabilityEvidence.countDocuments({ isDemoData: true, status: 'verified' }),
    ]);

    expect(suppliers).toBe(5);
    expect(products).toBe(7);
    expect(evidence).toBe(7);
  });
});
