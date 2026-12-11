import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Leaf } from 'lucide-react';
import aboutMakersImg from '../../assets/about-makers.svg';
import { AlertBanner, Button, Card, CardBody, Input, Textarea } from '../../components/common/UI';

export const AboutPage = () => (
  <div className="max-w-5xl mx-auto px-4 sm:px-6 py-14 space-y-12">
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
      <div className="lg:col-span-7 space-y-4">
        <p className="text-xs font-semibold uppercase tracking-widest text-forest-700">About CraftConnect AI</p>
        <h1 className="text-3xl font-semibold tracking-tight text-stone-900">
          Responsible Corporate Gifting, Built for Makers and Enterprises.
        </h1>
        <p className="text-sm sm:text-base text-stone-600 leading-relaxed">
          CraftConnect AI is a B2B sustainable corporate gifting and procurement platform that connects organizations directly with artisans, small manufacturers, eco-friendly product makers, organic producers, and sustainable packaging suppliers.
        </p>
        <p className="text-sm text-stone-600 leading-relaxed">
          Corporate teams often struggle to source verified eco-friendly gifts at scale, customize hampers, and coordinate bulk quotations. Meanwhile, sustainable makers lack direct access to enterprise procurement. CraftConnect AI bridges this gap with AI-assisted discovery and structured procurement workflows.
        </p>
      </div>
      <div className="lg:col-span-5">
        <div className="rounded-2xl overflow-hidden border border-stone-200 bg-white">
          <img src={aboutMakersImg} alt="Sustainable makers and natural materials" className="w-full h-auto object-cover" />
        </div>
      </div>
    </div>

    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      <Card className="p-6 space-y-2">
        <h3 className="text-sm font-semibold text-stone-900">Why Sustainable Gifting Matters</h3>
        <p className="text-xs text-stone-600 leading-relaxed">
          Replacing single-use corporate giveaways with reusable, organic, and biodegradable products reduces waste while supporting local craft and sustainable manufacturing ecosystems.
        </p>
      </Card>
      <Card className="p-6 space-y-2">
        <h3 className="text-sm font-semibold text-stone-900">Direct Buyer–Maker Connection</h3>
        <p className="text-xs text-stone-600 leading-relaxed">
          Verified artisans and eco-brands receive matched corporate RFQs directly, keeping pricing transparent and capacity planning reliable.
        </p>
      </Card>
      <Card className="p-6 space-y-2">
        <h3 className="text-sm font-semibold text-stone-900">AI-Assisted Procurement</h3>
        <p className="text-xs text-stone-600 leading-relaxed">
          AI understands natural-language gifting requirements and recommends real database products within budget, while backend validation enforces pricing and availability.
        </p>
      </Card>
    </div>
  </div>
);

export const HowItWorksPage = () => {
  const workflow = [
    'Customer creates a gifting requirement using natural language or a structured specification form.',
    'AI understands the requirement, extracting occasion, quantity, budget, timeline, and sustainability preferences.',
    'Platform recommends suitable, approved sustainable products from verified suppliers.',
    'Customer customizes hampers by adjusting items, quantities, and packaging preferences.',
    'Suppliers matching capacity, MOQ, and sustainability criteria receive private quotation requests (RFQs).',
    'Suppliers submit private, versioned quotations with pricing, lead time, and delivery estimates.',
    'Customer compares eligible suppliers using transparent weighted scoring across quality, price, capacity, delivery, and sustainability.',
    'Customer approves the selected quotation and triggers any configured company threshold approval.',
    'Corporate master order and supplier purchase orders are created with reserved production capacity.',
    'Products undergo sample approval where required, production, quality inspection, hamper assembly, and tracked delivery.',
  ];

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-14 space-y-8">
      <div className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-widest text-forest-700">Procurement Workflow</p>
        <h1 className="text-3xl font-semibold tracking-tight text-stone-900">How CraftConnect AI Works</h1>
        <p className="text-sm text-stone-600">
          Ten structured steps from initial gifting requirement to inspected corporate delivery.
        </p>
      </div>

      <div className="bg-white border border-stone-200 rounded-xl divide-y divide-stone-100">
        {workflow.map((step, idx) => (
          <div key={idx} className="p-4 sm:px-6 flex items-start gap-4">
            <span className="w-7 h-7 rounded-full bg-forest-800 text-white text-xs font-semibold flex items-center justify-center shrink-0">
              {idx + 1}
            </span>
            <p className="text-sm text-stone-700 pt-1 leading-relaxed">{step}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-3">
        <Link to="/marketplace">
          <Button>Explore Marketplace</Button>
        </Link>
        <Link to="/register/customer">
          <Button variant="outline">Register Corporate Buyer</Button>
        </Link>
      </div>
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
        <h1 className="text-3xl font-semibold text-stone-900">Supported Supplier Categories</h1>
        <p className="text-sm text-stone-600 mt-2">CraftConnect AI welcomes artisans, MSMEs, and established sustainable brands.</p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {groups.map((g) => (
          <Card key={g.name} className="p-5 space-y-3">
            <div className="flex items-center gap-2 text-forest-800 font-semibold text-sm">
              <Leaf className="w-4 h-4" />
              <h3>{g.name}</h3>
            </div>
            <ul className="space-y-1.5 text-xs text-stone-600">
              {g.items.map((it) => (
                <li key={it} className="flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-forest-700" />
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
    <h1 className="text-3xl font-semibold text-stone-900">Sustainability & Evidence Verification</h1>
    <p className="text-sm text-stone-600 leading-relaxed">
      CraftConnect AI separates supplier self-declarations from independently reviewed documentation so buyers can enforce clear procurement standards.
    </p>
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {[
        { title: 'Verified', desc: 'Supporting certificates or material records reviewed and approved by Platform Admin.' },
        { title: 'Pending Verification', desc: 'Documentation uploaded by supplier and queued for Admin inspection.' },
        { title: 'Supplier Declared', desc: 'Self-reported attributes clearly marked as unverified claims.' },
        { title: 'Mandatory Buyer Filters', desc: 'Buyers can require Verified Evidence so unverified items are excluded from recommendations.' },
      ].map((b) => (
        <Card key={b.title} className="p-5">
          <h3 className="text-sm font-semibold text-forest-900">{b.title}</h3>
          <p className="text-xs text-stone-600 mt-1.5">{b.desc}</p>
        </Card>
      ))}
    </div>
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
    <div className="max-w-xl mx-auto px-4 sm:px-6 py-14">
      <Card>
        <CardBody className="space-y-5">
          <div>
            <h1 className="text-2xl font-semibold text-stone-900">Contact CraftConnect AI</h1>
            <p className="text-xs text-stone-500 mt-1">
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
