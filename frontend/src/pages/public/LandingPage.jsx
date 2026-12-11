import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  Building2,
  CheckCircle2,
  Factory,
  Leaf,
  PackageCheck,
  ShieldCheck,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { publicApi } from '../../services/domainServices';
import { useLanguage } from '../../context/LanguageContext';
import { Badge, Button, Card, CardBody, StatusBadge } from '../../components/common/UI';
import { formatCategoryLabel, formatCurrency } from '../../utils/formatters';

export const LandingPage = () => {
  const { t, language } = useLanguage();
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    publicApi
      .getOverview()
      .then((data) => setOverview(data))
      .catch(() => setOverview(null))
      .finally(() => setLoading(false));
  }, []);

  const stats = overview?.stats || {
    verifiedSuppliers: 0,
    sustainableProducts: 0,
    completedCorporateOrders: 0,
    verifiedSustainabilityRecords: 0,
  };

  const categories = [
    {
      title: 'Handicraft Manufacturers',
      desc: 'Terracotta planters, bamboo deskware, palm-leaf crafts, and artisan corporate gifts.',
    },
    {
      title: 'Eco-Friendly Manufacturers',
      desc: 'Recycled cotton-rag notebooks, plantable seed pens, and biodegradable stationery.',
    },
    {
      title: 'Sustainable Lifestyle Brands',
      desc: 'Reusable insulated bottles, organic cotton tote bags, and bamboo home essentials.',
    },
    {
      title: 'Organic Product Manufacturers',
      desc: 'Cold-pressed herbal soaps, natural skincare, and certified organic tea & honey.',
    },
    {
      title: 'Sustainable Packaging Makers',
      desc: 'Reusable jute pouches, recycled kappa-board gift boxes, and zero-plastic wraps.',
    },
  ];

  const steps = [
    {
      step: '01',
      title: 'Describe Requirements (EN / தமிழ்)',
      desc: 'Enter natural-language gifting goals or structured specs. Gemini AI extracts quantity, budget, deadline, and sustainability rules.',
    },
    {
      step: '02',
      title: 'Semantic Search & AI Hampers',
      desc: 'Multilingual E5 retrieves real approved catalog items; Gemini composes hampers with backend-verified pricing & capacity.',
    },
    {
      step: '03',
      title: 'Private RFQs & Weighted Ranking',
      desc: 'Matched verified suppliers submit private quotes. Compare using transparent Quality, Price, Capacity, Delivery & Sustainability scores.',
    },
    {
      step: '04',
      title: 'Bulk Orders, QC & Fulfillment',
      desc: 'Reserve capacity atomically, approve pre-production samples, track inspections, assemble hampers, and monitor delivery.',
    },
  ];

  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-emerald-50 via-white to-green-50/70 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-24 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-6">
            <Badge variant="success" className="px-3 py-1 text-xs">
              <Sparkles className="w-3.5 h-3.5 mr-1.5" />
              AI-Powered Sustainable B2B Gifting & Procurement
            </Badge>
            <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-slate-900 leading-tight">
              {language === 'ta' ? t('tagline') : 'Smarter Corporate Gifting. Greener Connections.'}
            </h1>
            <p className="text-base sm:text-lg text-slate-600 max-w-2xl leading-relaxed">
              {t('heroSubtitle')}
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link to="/register/customer">
                <Button size="lg">
                  {t('actions.getStarted')}
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
              <Link to="/marketplace">
                <Button variant="outline" size="lg">
                  {t('actions.exploreProducts')}
                </Button>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5">
            <Card className="p-6 bg-white/95 border-emerald-200/80 shadow-md space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-forest-800">
                  Live Platform Metrics (MongoDB)
                </span>
                <ShieldCheck className="w-5 h-5 text-forest-700" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-100">
                  <p className="text-xs text-slate-500">Verified Suppliers</p>
                  <p className="text-2xl font-bold text-slate-900 mt-1">
                    {loading ? '—' : stats.verifiedSuppliers}
                  </p>
                </div>
                <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-100">
                  <p className="text-xs text-slate-500">Approved Products</p>
                  <p className="text-2xl font-bold text-slate-900 mt-1">
                    {loading ? '—' : stats.sustainableProducts}
                  </p>
                </div>
                <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-100">
                  <p className="text-xs text-slate-500">Verified Evidence</p>
                  <p className="text-2xl font-bold text-slate-900 mt-1">
                    {loading ? '—' : stats.verifiedSustainabilityRecords}
                  </p>
                </div>
                <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-100">
                  <p className="text-xs text-slate-500">Completed Orders</p>
                  <p className="text-2xl font-bold text-slate-900 mt-1">
                    {loading ? '—' : stats.completedCorporateOrders}
                  </p>
                </div>
              </div>
              <p className="text-[11px] text-slate-500">
                All metrics reflect live records persisted in the platform database. Zero fabricated statistics.
              </p>
            </Card>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
        <div className="max-w-2xl mb-10">
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">End-to-End Intelligent Procurement</h2>
          <p className="text-sm text-slate-600 mt-2">
            From natural-language gifting briefs in English or Tamil to inspected corporate hamper delivery.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {steps.map((s) => (
            <Card key={s.step} className="p-5 hover:border-emerald-300 transition">
              <span className="text-xs font-bold text-forest-700 bg-emerald-50 px-2.5 py-1 rounded-md">
                STEP {s.step}
              </span>
              <h3 className="text-base font-semibold text-slate-900 mt-4">{s.title}</h3>
              <p className="text-xs text-slate-600 mt-2 leading-relaxed">{s.desc}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* Supplier Categories */}
      <section className="bg-white border-y border-slate-200 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="text-2xl font-bold text-slate-900">Sustainable Supplier Ecosystem</h2>
              <p className="text-sm text-slate-600 mt-1">
                Supporting artisans, small manufacturers, lifestyle brands, organic producers, and eco-packaging makers.
              </p>
            </div>
            <Link to="/categories" className="text-sm font-medium text-forest-800 hover:underline">
              View all categories →
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {categories.map((cat) => (
              <Card key={cat.title} className="p-4 bg-slate-50/60">
                <Leaf className="w-5 h-5 text-forest-700 mb-3" />
                <h3 className="text-sm font-semibold text-slate-900">{cat.title}</h3>
                <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">{cat.desc}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Real Products from MongoDB */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
        <div className="flex items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">Featured Sustainable Products</h2>
            <p className="text-sm text-slate-600 mt-1">
              Approved catalog items sourced directly from verified suppliers in MongoDB.
            </p>
          </div>
          <Link to="/marketplace">
            <Button variant="outline" size="sm">Browse Marketplace</Button>
          </Link>
        </div>

        {overview?.featuredProducts?.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {overview.featuredProducts.map((p) => (
              <Card key={p._id} className="overflow-hidden flex flex-col">
                <div className="h-44 bg-emerald-50 flex items-center justify-center overflow-hidden">
                  {p.images?.[0]?.url ? (
                    <img src={p.images[0].url} alt={p.name} className="w-full h-full object-cover" />
                  ) : (
                    <PackageCheck className="w-10 h-10 text-forest-700" />
                  )}
                </div>
                <CardBody className="flex-1 flex flex-col justify-between space-y-3">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <Badge variant="neutral">{formatCategoryLabel(p.category)}</Badge>
                      <StatusBadge status={p.sustainabilityStatus} />
                    </div>
                    <h3 className="font-semibold text-slate-900 text-sm line-clamp-1">
                      {language === 'ta' && p.nameTa ? p.nameTa : p.name}
                    </h3>
                    <p className="text-xs text-slate-500 mt-1 line-clamp-2">{p.materialComposition}</p>
                  </div>
                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                    <div>
                      <span className="text-base font-bold text-forest-900">{formatCurrency(p.basePrice)}</span>
                      <span className="text-[11px] text-slate-500 ml-1">/ unit (MOQ {p.moq})</span>
                    </div>
                    <Link to={`/marketplace?product=${p._id}`} className="text-xs font-medium text-forest-800 hover:underline">
                      Details →
                    </Link>
                  </div>
                </CardBody>
              </Card>
            ))}
          </div>
        ) : (
          <Card className="p-8 text-center text-sm text-slate-500">
            No approved products in the catalog yet. Seed demo data or approve supplier products in the Admin portal.
          </Card>
        )}
      </section>

      {/* Benefits & Sustainability Governance */}
      <section className="bg-forest-950 text-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-2 gap-10">
          <div className="space-y-4">
            <Badge variant="success">Corporate Buyers</Badge>
            <h3 className="text-2xl font-bold">Transparent Bulk Procurement</h3>
            <ul className="space-y-2.5 text-sm text-emerald-100">
              <li className="flex items-start gap-2.5"><CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" /> Gemini AI hamper curation grounded strictly in real database products and prices.</li>
              <li className="flex items-start gap-2.5"><CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" /> Explainable weighted supplier ranking (Quality, Price, Capacity, Delivery, Sustainability).</li>
              <li className="flex items-start gap-2.5"><CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" /> Sample approval gates, quality inspections, PDF quotations, and failure recovery.</li>
            </ul>
          </div>
          <div className="space-y-4">
            <Badge variant="info">Artisans & Sustainable Suppliers</Badge>
            <h3 className="text-2xl font-bold">Direct Enterprise Bulk Access</h3>
            <ul className="space-y-2.5 text-sm text-slate-300">
              <li className="flex items-start gap-2.5"><Factory className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" /> Receive matched corporate RFQs without sacrificing quotation privacy.</li>
              <li className="flex items-start gap-2.5"><TrendingUp className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" /> Monthly capacity ledgers prevent overbooking and double-allocation.</li>
              <li className="flex items-start gap-2.5"><Award className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" /> Showcase verified sustainability evidence separately from self-declarations.</li>
            </ul>
          </div>
        </div>
      </section>

      {/* Real Testimonials when stored */}
      {overview?.testimonials?.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
          <h2 className="text-2xl font-bold text-slate-900 mb-6">Verified Buyer Reviews</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {overview.testimonials.map((rev) => (
              <Card key={rev._id} className="p-5">
                <p className="text-sm text-slate-700 italic">"{rev.comment}"</p>
                <div className="mt-3 flex items-center justify-between text-xs text-slate-500">
                  <span className="font-semibold text-slate-900">{rev.companyId?.name || 'Corporate Buyer'}</span>
                  <span>Rating: {rev.supplierRating}/5 ★</span>
                </div>
              </Card>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
