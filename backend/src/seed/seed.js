import env from '../config/env.js';
import { connectDB, disconnectDB } from '../config/db.js';
import User from '../models/User.js';
import Company from '../models/Company.js';
import Supplier from '../models/Supplier.js';
import Product from '../models/Product.js';
import MaterialRecord from '../models/MaterialRecord.js';
import SustainabilityEvidence from '../models/SustainabilityEvidence.js';
import SupplierCapacityRecord from '../models/SupplierCapacityRecord.js';
import PlatformConfig from '../models/PlatformConfig.js';
import Requirement from '../models/Requirement.js';
import Hamper from '../models/Hamper.js';
import { buildProductSearchableText, generateTextEmbedding } from '../services/embeddingService.js';
import { getPeriodKey } from '../services/capacityService.js';

export const seedDemoData = async ({ clearExisting = false } = {}) => {
  if (env.nodeEnv === 'production') {
    throw new Error('Development seed script must not run in production.');
  }

  if (clearExisting) {
    await Promise.all([
      User.deleteMany({ isDemoData: true }),
      Company.deleteMany({ isDemoData: true }),
      Supplier.deleteMany({ isDemoData: true }),
      Product.deleteMany({ isDemoData: true }),
      MaterialRecord.deleteMany({ isDemoData: true }),
      SustainabilityEvidence.deleteMany({ isDemoData: true }),
      SupplierCapacityRecord.deleteMany({ isDemoData: true }),
      Requirement.deleteMany({ isDemoData: true }),
      Hamper.deleteMany({ isDemoData: true }),
    ]);
  }

  await PlatformConfig.findOneAndUpdate(
    { key: 'default' },
    {
      rankingWeights: {
        quality: 30,
        price: 25,
        capacity: 20,
        deliveryReliability: 15,
        sustainabilityEvidence: 10,
      },
      defaultTaxRate: 0.18,
    },
    { upsert: true }
  );

  // Environment-based initial admin setup (never hardcode production credentials)
  const adminEmail = env.initialAdminEmail || 'admin@demo.craftconnect.ai';
  const adminPass = env.initialAdminPassword || 'DemoAdmin#2026';

  let adminUser = await User.findOne({ email: adminEmail });
  if (!adminUser) {
    adminUser = await User.create({
      fullName: env.initialAdminName || 'Demo Platform Admin',
      email: adminEmail,
      passwordHash: await User.hashPassword(adminPass),
      role: 'admin',
      phone: '+91-98400-00001',
      isDemoData: true,
    });
  }

  // Demo Corporate Customer
  const customerEmail = 'procurement@demo.greenhorizon.in';
  let customerUser = await User.findOne({ email: customerEmail });
  let company = null;

  if (!customerUser) {
    customerUser = await User.create({
      fullName: 'Ananya Krishnan (Demo Buyer)',
      email: customerEmail,
      passwordHash: await User.hashPassword('DemoBuyer#2026'),
      role: 'customer',
      companyRole: 'company_admin',
      phone: '+91-98400-11111',
      isDemoData: true,
    });

    company = await Company.create({
      name: 'GreenHorizon Tech Solutions Pvt Ltd (Demo)',
      businessEmail: customerEmail,
      phone: '+91-44-2815-4000',
      gstNumber: '33AAACG1234F1Z5',
      industry: 'Enterprise Software',
      address: {
        street: '42 Tidal Park Road, Taramani',
        city: 'Chennai',
        state: 'Tamil Nadu',
        postalCode: '600113',
        country: 'India',
      },
      contactPerson: {
        name: 'Ananya Krishnan',
        designation: 'Head of Workplace & Procurement',
        email: customerEmail,
        phone: '+91-98400-11111',
      },
      ownerUserId: customerUser._id,
      approvalSettings: {
        requireApprovalAboveThreshold: true,
        approvalThresholdAmount: 250000,
      },
      isDemoData: true,
    });

    customerUser.companyId = company._id;
    await customerUser.save();
  } else {
    company = await Company.findById(customerUser.companyId);
  }

  // Demo Suppliers across all 5 supported categories
  const demoSuppliersSpec = [
    {
      ownerName: 'Selvam Natarajan (Demo)',
      businessName: 'Kaveri Terracotta & Palm Crafts (Demo)',
      email: 'kaveri@demo.craftconnect.ai',
      category: 'handicraft',
      city: 'Thanjavur',
      state: 'Tamil Nadu',
      description: 'Traditional artisan cooperative crafting terracotta desk planters, diyas, and woven palm-leaf baskets.',
      totalMonthlyCapacity: 2500,
      leadDays: 12,
    },
    {
      ownerName: 'Meera Sundaram (Demo)',
      businessName: 'PunarEco Recycled Stationery (Demo)',
      email: 'punareco@demo.craftconnect.ai',
      category: 'eco_friendly',
      city: 'Coimbatore',
      state: 'Tamil Nadu',
      description: 'Manufacturer of 100% recycled cotton-rag notebooks, plantable seed pens, and biodegradable desk kits.',
      totalMonthlyCapacity: 4000,
      leadDays: 10,
    },
    {
      ownerName: 'Raghavendra Rao (Demo)',
      businessName: 'VanaLiving Sustainable Lifestyle (Demo)',
      email: 'vanaliving@demo.craftconnect.ai',
      category: 'sustainable_lifestyle',
      city: 'Bengaluru',
      state: 'Karnataka',
      description: 'Reusable copper-lined insulated flasks, organic canvas tote bags, and FSC-certified bamboo desk organizers.',
      totalMonthlyCapacity: 3000,
      leadDays: 14,
    },
    {
      ownerName: 'Lakshmi Narayanan (Demo)',
      businessName: 'Nilgiri Pure Organics (Demo)',
      email: 'nilgiri@demo.craftconnect.ai',
      category: 'organic',
      city: 'Ooty',
      state: 'Tamil Nadu',
      description: 'Cold-pressed herbal soaps, natural skincare balms, and single-origin organic Nilgiri green tea tins.',
      totalMonthlyCapacity: 3500,
      leadDays: 9,
    },
    {
      ownerName: 'Karthik Subramanian (Demo)',
      businessName: 'JuteCraft Eco Packaging Co. (Demo)',
      email: 'jutecraft@demo.craftconnect.ai',
      category: 'sustainable_packaging',
      city: 'Madurai',
      state: 'Tamil Nadu',
      description: 'Reusable laminated-free jute gift pouches, rigid recycled kappa-board hamper boxes, and shredded paper fillers.',
      totalMonthlyCapacity: 5000,
      leadDays: 7,
    },
  ];

  const createdSuppliers = [];
  for (const spec of demoSuppliersSpec) {
    let sup = await Supplier.findOne({ email: spec.email });
    if (!sup) {
      const supUser = await User.create({
        fullName: spec.ownerName,
        email: spec.email,
        passwordHash: await User.hashPassword('DemoSupplier#2026'),
        role: 'supplier',
        phone: '+91-98400-22222',
        isDemoData: true,
      });

      sup = await Supplier.create({
        userId: supUser._id,
        ownerName: spec.ownerName,
        businessName: spec.businessName,
        email: spec.email,
        phone: '+91-98400-22222',
        category: spec.category,
        address: `${spec.city}, ${spec.state}, India`,
        location: { city: spec.city, state: spec.state, country: 'India' },
        description: spec.description,
        verificationStatus: 'approved',
        verifiedBy: adminUser._id,
        verifiedAt: new Date(),
        sustainabilityEvidenceSummary: 'Demo sustainability documentation on file',
        sustainabilityVerificationStatus: 'verified',
        totalMonthlyCapacity: spec.totalMonthlyCapacity,
        availableMonthlyCapacity: spec.totalMonthlyCapacity,
        reservedMonthlyCapacity: 0,
        defaultLeadTimeDays: spec.leadDays,
        isDemoData: true,
      });

      supUser.supplierId = sup._id;
      await supUser.save();

      await SupplierCapacityRecord.create({
        supplierId: sup._id,
        periodKey: getPeriodKey(),
        totalMonthlyCapacity: spec.totalMonthlyCapacity,
        reservedCapacity: 0,
        availableCapacity: spec.totalMonthlyCapacity,
        allocations: [],
        isDemoData: true,
      });
    }
    createdSuppliers.push(sup);
  }

  // Realistic Sustainable Products across all categories (with Tamil translations)
  const productsSpec = [
    {
      supplierIdx: 0,
      name: 'Handcrafted Terracotta Desk Planter & Coaster Set',
      nameTa: 'கைவினை மண்பாண்ட மேசை செடி தொட்டி மற்றும் கோஸ்டர் தொகுப்பு',
      category: 'handicraft',
      basePrice: 320,
      materialComposition: '100% Natural River-Bed Terracotta Clay',
      description: 'Breathable kiln-fired terracotta desk planter paired with two etched clay coasters for corporate workspaces.',
      descriptionTa: 'அலுவலக மேசைக்காக இயற்கை களிமண்ணால் செய்யப்பட்ட கைவினை செடி தொட்டி மற்றும் கோஸ்டர்.',
      flags: { biodegradable: true, plasticFreePackaging: true, reusable: true },
      moq: 25,
      stock: 600,
      capacity: 1500,
      days: 12,
      customizable: true,
      customCharge: 25,
      verified: true,
      tags: ['terracotta', 'planter', 'handicraft', 'desk', 'eco'],
    },
    {
      supplierIdx: 1,
      name: 'Recycled Cotton-Rag Hardcover Notebook & Seed Pen Kit',
      nameTa: 'மறுசுழற்சி பருத்தி காகித நோட்புக் மற்றும் விதை பேனா தொகுப்பு',
      category: 'eco_friendly',
      basePrice: 260,
      materialComposition: '100% Upcycled Textile Cotton-Rag Paper & Kraft Pulp',
      description: 'Tree-free A5 corporate journal made from textile waste cotton rags, bundled with 2 plantable basil seed pens.',
      descriptionTa: 'மரங்களை வெட்டாமல் பருத்தி கழிவுகளிலிருந்து தயாரிக்கப்பட்ட A5 நோட்புக் மற்றும் துளசி விதை பேனா.',
      flags: { recycled: true, biodegradable: true, plasticFreePackaging: true },
      moq: 50,
      stock: 1500,
      capacity: 3000,
      days: 8,
      customizable: true,
      customCharge: 30,
      verified: true,
      tags: ['recycled', 'stationery', 'notebook', 'seed pen', 'conference'],
    },
    {
      supplierIdx: 2,
      name: 'Insulated Stainless Steel & Bamboo Lid Reusable Bottle (750ml)',
      nameTa: 'மூங்கில் மூடியுடன் கூடிய மறுபயன்பாட்டு எஃகு தண்ணீர் பாட்டில்',
      category: 'sustainable_lifestyle',
      basePrice: 540,
      materialComposition: 'Food-Grade 304 Stainless Steel with Natural Bamboo Cap',
      description: 'Double-wall vacuum insulated reusable bottle replacing single-use plastic bottles at offices and events.',
      descriptionTa: 'நெகிழி பாட்டில்களுக்கு மாற்றாக இயற்கை மூங்கில் மூடியுடன் கூடிய எஃகு தண்ணீர் பாட்டில்.',
      flags: { reusable: true, plasticFreePackaging: true },
      moq: 30,
      stock: 900,
      capacity: 2200,
      days: 10,
      customizable: true,
      customCharge: 45,
      verified: true,
      tags: ['bottle', 'reusable', 'bamboo', 'drinkware', 'employee'],
    },
    {
      supplierIdx: 2,
      name: 'Organic Heavy-Canvas Corporate Tote Bag',
      nameTa: 'இயற்கை பருத்தி கேன்வாஸ் நிறுவனப் பை',
      category: 'sustainable_lifestyle',
      basePrice: 240,
      materialComposition: '100% Unbleached Organic Cotton Canvas (320 GSM)',
      description: 'Durable gusseted laptop-ready canvas tote bag dyed with low-impact AZO-free vegetable dyes.',
      descriptionTa: 'இயற்கை சாயமிடப்பட்ட உறுதியான ஆர்கானிக் பருத்தி கேன்வாஸ் பை.',
      flags: { organic: true, reusable: true, biodegradable: true, plasticFreePackaging: true },
      moq: 50,
      stock: 1200,
      capacity: 2800,
      days: 9,
      customizable: true,
      customCharge: 25,
      verified: true,
      tags: ['bag', 'tote', 'canvas', 'organic', 'reusable'],
    },
    {
      supplierIdx: 3,
      name: 'Cold-Pressed Vetiver & Sandalwood Organic Soap Trio',
      nameTa: 'வெட்டிவேர் மற்றும் சந்தன இயற்கை மூலிகை சோப்பு தொகுப்பு',
      category: 'organic',
      basePrice: 290,
      materialComposition: 'Organic Coconut Oil, Shea Butter, Vetiver Root & Essential Oils',
      description: 'Hand-poured chemical-free botanical bath bars wrapped in unbleached butter paper and kraft sleeve.',
      descriptionTa: 'ரசாயனமற்ற இயற்கை மூலிகை குளியல் சோப்புகள் மறுசுழற்சி காகித உறையில்.',
      flags: { organic: true, biodegradable: true, plasticFreePackaging: true },
      moq: 30,
      stock: 1000,
      capacity: 2500,
      days: 7,
      customizable: false,
      customCharge: 0,
      verified: true,
      tags: ['organic', 'soap', 'herbal', 'wellness', 'skincare'],
    },
    {
      supplierIdx: 3,
      name: 'Nilgiri Single-Origin Organic Green Tea & Wild Honey Duo',
      nameTa: 'நீலகிரி இயற்கை பசுமைத் தேநீர் மற்றும் காட்டுத் தேன் தொகுப்பு',
      category: 'organic',
      basePrice: 410,
      materialComposition: 'Certified Organic Whole-Leaf Tea & Raw Forest Honey (Glass Jar)',
      description: 'Aromatic Nilgiri organic loose-leaf tea in a reusable tin paired with glass-jarred wildflower honey.',
      descriptionTa: 'மீண்டும் பயன்படுத்தக்கூடிய தகர டப்பாவில் நீலகிரி பசுமைத் தேநீர் மற்றும் கண்ணாடி பாட்டிலில் காட்டுத் தேன்.',
      flags: { organic: true, reusable: true, plasticFreePackaging: true },
      moq: 25,
      stock: 700,
      capacity: 1800,
      days: 8,
      customizable: true,
      customCharge: 20,
      verified: true,
      tags: ['tea', 'honey', 'organic', 'festive', 'food'],
    },
    {
      supplierIdx: 4,
      name: 'Reusable Jute & Recycled Kappa-Board Corporate Hamper Box',
      nameTa: 'மறுபயன்பாட்டு சணல் மற்றும் மறுசுழற்சி அட்டை பரிசுப் பெட்டி',
      category: 'sustainable_packaging',
      basePrice: 180,
      materialComposition: '100% Recycled Kappa Board with Woven Jute & Cotton Ribbon',
      description: 'Zero-plastic rigid corporate gift hamper box with shredded kraft paper cushioning and custom sleeve option.',
      descriptionTa: 'நெகிழி இல்லாத மறுசுழற்சி அட்டை மற்றும் சணல் பரிசுப் பெட்டி.',
      flags: { recycled: true, reusable: true, biodegradable: true, plasticFreePackaging: true },
      moq: 50,
      stock: 2000,
      capacity: 4500,
      days: 6,
      customizable: true,
      customCharge: 18,
      verified: true,
      tags: ['packaging', 'jute', 'gift box', 'hamper', 'recycled'],
    },
  ];

  for (const spec of productsSpec) {
    const supplier = createdSuppliers[spec.supplierIdx];
    const existingProd = await Product.findOne({ name: spec.name, supplierId: supplier._id });
    if (existingProd) continue;

    const searchable = buildProductSearchableText({
      name: spec.name,
      nameTa: spec.nameTa,
      category: spec.category,
      description: spec.description,
      descriptionTa: spec.descriptionTa,
      materialComposition: spec.materialComposition,
      tags: spec.tags,
    });
    const { embedding, model } = await generateTextEmbedding(searchable, 'passage');

    const prod = await Product.create({
      supplierId: supplier._id,
      name: spec.name,
      nameTa: spec.nameTa,
      description: spec.description,
      descriptionTa: spec.descriptionTa,
      category: spec.category,
      tags: spec.tags,
      images: [
        {
          url: `https://placehold.co/600x400/ecfdf5/14532d?text=${encodeURIComponent(spec.name.slice(0, 22))}`,
          alt: spec.name,
        },
      ],
      basePrice: spec.basePrice,
      materialComposition: spec.materialComposition,
      sustainabilityDetails: 'Demo sustainable sourcing specification.',
      sustainabilityFlags: spec.flags,
      sustainabilityStatus: spec.verified ? 'verified' : 'supplier_declared',
      availableStock: spec.stock,
      moq: spec.moq,
      maxCapacity: spec.capacity,
      monthlyProductionCapacity: spec.capacity,
      productionTimeDays: spec.days,
      customizationAvailable: spec.customizable,
      customizationCharge: spec.customCharge,
      packagingDetails: 'Plastic-free recyclable kraft wrap',
      approvalStatus: 'approved',
      approvedBy: adminUser._id,
      approvedAt: new Date(),
      isActive: true,
      embedding,
      embeddingModel: model,
      isDemoData: true,
    });

    await MaterialRecord.create({
      productId: prod._id,
      supplierId: supplier._id,
      materialName: spec.materialComposition,
      percentage: 100,
      isRecycled: Boolean(spec.flags.recycled),
      isOrganic: Boolean(spec.flags.organic),
      isBiodegradable: Boolean(spec.flags.biodegradable),
      isReusable: Boolean(spec.flags.reusable),
      isDemoData: true,
    });

    await SustainabilityEvidence.create({
      productId: prod._id,
      supplierId: supplier._id,
      title: `${spec.name} — Demo Sustainability Verification`,
      claimType: spec.flags.organic
        ? 'organic_certification'
        : spec.flags.recycled
          ? 'recycled_content'
          : 'eco_packaging',
      issuer: 'CraftConnect Demo Verification Record',
      certificateNumber: `DEMO-CERT-${Math.floor(1000 + Math.random() * 9000)}`,
      description: 'Demonstration sustainability evidence record for seeded showcase product.',
      status: 'verified',
      reviewedBy: adminUser._id,
      reviewedAt: new Date(),
      reviewNotes: 'Demo verification record.',
      isDemoData: true,
    });
  }

  return {
    adminEmail,
    customerEmail,
    suppliersCount: createdSuppliers.length,
    companyId: company?._id,
  };
};

// Run directly via CLI: `npm run seed`
const isDirectRun = process.argv[1] && process.argv[1].endsWith('seed.js');
if (isDirectRun) {
  connectDB()
    .then(() => seedDemoData({ clearExisting: false }))
    .then((summary) => {
      console.log('[Seed] Completed demo seed:', summary);
      return disconnectDB();
    })
    .catch((err) => {
      console.error('[Seed Error]', err);
      process.exit(1);
    });
}
