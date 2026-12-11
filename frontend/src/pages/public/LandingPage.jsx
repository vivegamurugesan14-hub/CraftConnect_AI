import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ClipboardList, Handshake, Sparkles } from 'lucide-react';
import heroHamperImg from '../../assets/hero-hamper.svg';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../../components/common/UI';

export const LandingPage = () => {
  const { user } = useAuth();

  const createRequirementTarget =
    user?.role === 'customer' ? '/customer/requirements' : '/login?redirect=/customer/requirements';

  const steps = [
    {
      num: '01',
      icon: ClipboardList,
      title: 'Share Requirements',
      desc: 'Tell us about your occasion, quantity, budget and gifting preferences.',
    },
    {
      num: '02',
      icon: Sparkles,
      title: 'Discover Gift Hampers',
      desc: 'AI helps identify suitable sustainable products and creates personalized hamper recommendations.',
    },
    {
      num: '03',
      icon: Handshake,
      title: 'Compare and Procure',
      desc: 'Connect with suppliers, compare quotations and manage bulk orders through one platform.',
    },
  ];

  return (
    <div className="bg-[#FAF9F6]">
      {/* HERO SECTION */}
      <section className="bg-white border-b border-stone-200/80">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-24 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-6 space-y-6">
            <p className="text-xs font-semibold tracking-[0.14em] uppercase text-forest-700">
              SUSTAINABLE CORPORATE GIFTING
            </p>
            <h1 className="text-3xl sm:text-[42px] font-semibold tracking-tight text-stone-900 leading-[1.15]">
              Thoughtful Gifts. Sustainable Choices. Smarter Procurement.
            </h1>
            <p className="text-base text-stone-600 leading-relaxed max-w-xl">
              Discover sustainable products from trusted makers, create personalized corporate gift hampers with AI, and simplify bulk procurement through one platform.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link to="/marketplace">
                <Button size="lg">
                  Explore Marketplace
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
              <Link to={createRequirementTarget}>
                <Button variant="outline" size="lg">
                  Create Gift Requirement
                </Button>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="rounded-2xl overflow-hidden border border-stone-200 bg-[#F7F5F0]">
              <img
                src={heroHamperImg}
                alt="Sustainable corporate gift hamper with bamboo bottle, terracotta planter, organic soap, and recycled notebook"
                className="w-full h-auto object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section id="how-it-works" className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-20">
        <div className="max-w-xl mb-10">
          <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-stone-900">
            Corporate Gifting, Made Simpler.
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {steps.map((s) => {
            const Icon = s.icon;
            return (
              <div
                key={s.num}
                className="bg-white border border-stone-200/90 rounded-xl p-6 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <div className="w-9 h-9 rounded-lg bg-forest-50 text-forest-800 flex items-center justify-center">
                    <Icon className="w-4 h-4" />
                  </div>
                  <span className="text-xs font-medium text-stone-400">{s.num}</span>
                </div>
                <h3 className="text-base font-semibold text-stone-900">{s.title}</h3>
                <p className="text-sm text-stone-600 leading-relaxed">{s.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* ABOUT CRAFTCONNECT AI */}
      <section id="about" className="bg-white border-t border-stone-200/80 py-14 sm:py-16">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 text-center space-y-4">
          <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-stone-900">
            Connecting Businesses with Sustainable Makers.
          </h2>
          <p className="text-base text-stone-600 leading-relaxed">
            CraftConnect AI brings corporate buyers closer to artisans, small manufacturers and sustainable brands. It makes responsible corporate gifting easier through curated discovery, intelligent recommendations and transparent procurement.
          </p>
        </div>
      </section>
    </div>
  );
};
