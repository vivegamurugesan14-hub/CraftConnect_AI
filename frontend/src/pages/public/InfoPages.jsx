import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Cpu, Leaf, ShieldCheck, Sparkles, Truck } from 'lucide-react';
import { AlertBanner, Button, Card, CardBody, Input, Textarea } from '../../components/common/UI';

export const AboutPage = () => (
  <div className="max-w-5xl mx-auto px-4 sm:px-6 py-14 space-y-8">
    <div>
      <h1 className="text-3xl font-bold text-slate-900">About CraftConnect AI</h1>
      <p className="text-slate-600 mt-3 leading-relaxed">
        CraftConnect AI bridges the gap between sustainability-conscious corporate buyers and verified artisans, eco-friendly manufacturers, organic producers, and sustainable packaging suppliers.
      </p>
    </div>
    <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
      <Card className="p-5 space-y-2">
        <Sparkles className="w-6 h-6 text-forest-800" />
        <h3 className="font-semibold text-slate-900">AI-Assisted Curation</h3>
        <p className="text-xs text-slate-600">Gemini understands English & Tamil gifting requirements while backend validators enforce real prices and inventory.</p>
      </Card>
      <Card className="p-5 space-y-2">
        <ShieldCheck className="w-6 h-6 text-forest-800" />
        <h3 className="font-semibold text-slate-900">Evidence-Backed Sustainability</h3>
        <p className="text-xs text-slate-600">Distinguishes supplier self-declarations from admin-verified documentation so buyers procure with confidence.</p>
      </Card>
      <Card className="p-5 space-y-2">
        <Truck className="w-6 h-6 text-forest-800" />
        <h3 className="font-semibold text-slate-900">End-to-End Fulfillment</h3>
        <p className="text-xs text-slate-600">Supports RFQs, weighted scoring, capacity reservation, sample approvals, QC inspections, and failure recovery.</p>
      </Card>
    </div>
  </div>
);

export const HowItWorksPage = () => {
  const workflow = [
    'Corporate buyer submits gifting brief in natural language (English/Tamil) or structured form.',
    'Multilingual E5 semantic search retrieves approved sustainable catalog products.',
    'Gemini composes personalized hamper options verified against MongoDB pricing & MOQ.',
    'Matched verified suppliers receive private RFQs and submit versioned quotations.',
    'Transparent weighted scoring ranks eligible suppliers across Quality, Price, Capacity, Delivery & Sustainability.',
    'Customer approves consolidated quotation, triggers optional company threshold approval, and places bulk Master Order.',
    'Suppliers reserve monthly capacity, complete sample approval, manufacture, pass QC inspection, and deliver.',
  ];
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-14 space-y-6">
      <h1 className="text-3xl font-bold text-slate-900">How CraftConnect AI Works</h1>
      <div className="space-y-3">
        {workflow.map((step, idx) => (
          <Card key={idx} className="p-4 flex items-start gap-4">
            <span className="w-7 h-7 rounded-full bg-forest-900 text-white text-xs font-bold flex items-center justify-center shrink-0">
              {idx + 1}
            </span>
            <p className="text-sm text-slate-700 pt-1">{step}</p>
          </Card>
        ))}
      </div>
      <Link to="/register/customer">
        <Button>Start Your Corporate Procurement</Button>
      </Link>
    </div>
  );
};

export const SupplierCategoriesPage = () => {
  const groups = [
    { name: 'Handicraft Manufacturers', items: ['Terracotta products', 'Bamboo products', 'Palm-leaf products', 'Handmade accessories', 'Traditional crafts'] },
    { name: 'Eco-Friendly Manufacturers', items: ['Recycled paper products', 'Biodegradable products', 'Reusable products', 'Sustainable stationery'] },
    { name: 'Sustainable Lifestyle Brands', items: ['Reusable bottles', 'Cloth & canvas bags', 'Bamboo accessories', 'Sustainable home products'] },
    { name: 'Organic Product Manufacturers', items: ['Organic soaps', 'Natural skincare', 'Herbal products', 'Organic food & tea'] },
    { name: 'Sustainable Packaging Manufacturers', items: ['Jute packaging', 'Recycled cardboard boxes', 'Reusable gift boxes', 'Zero-plastic fillers'] },
  ];
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14 space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-slate-900">Supported Supplier Categories</h1>
        <p className="text-slate-600 mt-2">CraftConnect AI welcomes artisans, MSMEs, and established sustainable brands.</p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {groups.map((g) => (
          <Card key={g.name} className="p-5 space-y-3">
            <div className="flex items-center gap-2 text-forest-800 font-semibold">
              <Leaf className="w-4 h-4" />
              <h3>{g.name}</h3>
            </div>
            <ul className="space-y-1.5 text-xs text-slate-600">
              {g.items.map((it) => (
                <li key={it} className="flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  {it}
                </li>
              ))}
            </ul>
          </Card>
        ))}
      </div>
    </div>
  );
};

export const SustainabilityPage = () => (
  <div className="max-w-5xl mx-auto px-4 sm:px-6 py-14 space-y-6">
    <h1 className="text-3xl font-bold text-slate-900">Sustainability & Evidence Verification</h1>
    <p className="text-slate-600 leading-relaxed">
      Instead of opaque green scores, CraftConnect AI enforces transparent, evidence-backed sustainability classifications:
    </p>
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {[
        { title: 'Verified', desc: 'Supporting certificates or material test records reviewed and approved by Platform Admin.' },
        { title: 'Pending Verification', desc: 'Documentation uploaded by supplier and queued for human Admin inspection.' },
        { title: 'Supplier Declared', desc: 'Self-reported attributes clearly marked as unverified claims (capped in ranking weight).' },
        { title: 'Mandatory Buyer Filters', desc: 'Buyers can require Verified Evidence so unverified products are excluded from AI recommendations.' },
      ].map((b) => (
        <Card key={b.title} className="p-5">
          <h3 className="font-semibold text-forest-900">{b.title}</h3>
          <p className="text-xs text-slate-600 mt-1.5">{b.desc}</p>
        </Card>
      ))}
    </div>
    <Card className="p-5 bg-emerald-50/70 border-emerald-200 flex items-start gap-3">
      <Cpu className="w-5 h-5 text-forest-800 shrink-0 mt-0.5" />
      <p className="text-xs text-slate-700">
        AI assists Admin reviewers by summarizing uploaded declarations, but AI never independently certifies any product or supplier as sustainable.
      </p>
    </Card>
  </div>
);

export const ContactPage = () => {
  const [sent, setSent] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', message: '' });

  const handleSubmit = (e) => {
    e.preventDefault();
    setSent(true);
    setForm({ name: '', email: '', message: '' });
  };

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-14">
      <Card>
        <CardBody className="space-y-5">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Contact CraftConnect AI</h1>
            <p className="text-xs text-slate-600 mt-1">
              Enterprise procurement inquiries, supplier onboarding support, and sustainability verification desk.
            </p>
          </div>
          {sent && <AlertBanner type="success" message="Thank you! Your inquiry has been noted by our procurement desk." />}
          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label="Full Name"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
            <Input
              label="Business Email"
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
            <Textarea
              label="Message"
              rows={4}
              required
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
            />
            <Button type="submit">Send Message</Button>
          </form>
        </CardBody>
      </Card>
    </div>
  );
};
