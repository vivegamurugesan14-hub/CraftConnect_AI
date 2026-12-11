import React, { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { Leaf, Menu, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { LanguageSwitcher } from '../components/common/LanguageSwitcher';
import { Button } from '../components/common/UI';

export const PublicLayout = () => {
  const { user } = useAuth();
  const { t } = useLanguage();
  const [mobileOpen, setMobileOpen] = useState(false);

  const dashboardPath =
    user?.role === 'admin'
      ? '/admin/dashboard'
      : user?.role === 'supplier'
        ? '/supplier/dashboard'
        : '/customer/dashboard';

  const navItems = [
    { to: '/', label: t('nav.home') },
    { to: '/about', label: t('nav.about') },
    { to: '/how-it-works', label: t('nav.howItWorks') },
    { to: '/categories', label: t('nav.categories') },
    { to: '/sustainability', label: t('nav.sustainability') },
    { to: '/marketplace', label: t('nav.marketplace') },
    { to: '/contact', label: t('nav.contact') },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2.5 font-bold text-forest-900 text-lg">
            <span className="w-9 h-9 rounded-lg bg-forest-900 text-white flex items-center justify-center">
              <Leaf className="w-5 h-5" />
            </span>
            <span>CraftConnect AI</span>
          </Link>

          <nav className="hidden lg:flex items-center gap-5">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `text-sm font-medium transition ${
                    isActive ? 'text-forest-800 font-semibold' : 'text-slate-600 hover:text-forest-800'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="hidden md:flex items-center gap-2.5">
            <LanguageSwitcher />
            {user ? (
              <Link to={dashboardPath}>
                <Button size="sm">{t('nav.dashboard')}</Button>
              </Link>
            ) : (
              <>
                <Link to="/login">
                  <Button variant="ghost" size="sm">
                    {t('nav.login')}
                  </Button>
                </Link>
                <Link to="/register/supplier">
                  <Button variant="secondary" size="sm">
                    {t('nav.registerSupplier')}
                  </Button>
                </Link>
                <Link to="/register/customer">
                  <Button size="sm">{t('nav.registerCustomer')}</Button>
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            className="lg:hidden p-2 rounded-lg border border-slate-200"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {mobileOpen && (
          <div className="lg:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-3">
            <div className="flex flex-col gap-2">
              {navItems.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className="text-sm font-medium text-slate-700 py-1.5"
                >
                  {item.label}
                </Link>
              ))}
            </div>
            <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-2">
              <LanguageSwitcher />
              {user ? (
                <Link to={dashboardPath} onClick={() => setMobileOpen(false)}>
                  <Button size="sm">{t('nav.dashboard')}</Button>
                </Link>
              ) : (
                <>
                  <Link to="/login" onClick={() => setMobileOpen(false)}>
                    <Button variant="outline" size="sm">{t('nav.login')}</Button>
                  </Link>
                  <Link to="/register/customer" onClick={() => setMobileOpen(false)}>
                    <Button size="sm">{t('nav.registerCustomer')}</Button>
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="bg-slate-900 text-slate-300 border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 md:grid-cols-4 gap-8 text-sm">
          <div>
            <div className="flex items-center gap-2 text-white font-bold text-base">
              <Leaf className="w-5 h-5 text-emerald-400" />
              <span>CraftConnect AI</span>
            </div>
            <p className="mt-3 text-slate-400 text-xs leading-relaxed">
              Sustainable corporate gifting and intelligent B2B procurement powered by Gemini AI, multilingual semantic discovery, and transparent supplier scoring.
            </p>
          </div>
          <div>
            <h4 className="font-semibold text-white mb-3">Platform</h4>
            <ul className="space-y-2 text-xs">
              <li><Link to="/how-it-works" className="hover:text-white">How It Works</Link></li>
              <li><Link to="/marketplace" className="hover:text-white">Sustainable Marketplace</Link></li>
              <li><Link to="/categories" className="hover:text-white">Supplier Categories</Link></li>
              <li><Link to="/sustainability" className="hover:text-white">Verification Standards</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="font-semibold text-white mb-3">Portals</h4>
            <ul className="space-y-2 text-xs">
              <li><Link to="/register/customer" className="hover:text-white">Corporate Buyer Registration</Link></li>
              <li><Link to="/register/supplier" className="hover:text-white">Supplier Onboarding</Link></li>
              <li><Link to="/login" className="hover:text-white">Portal Sign In</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="font-semibold text-white mb-3">Governance</h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              Verified supplier KYC, admin-reviewed sustainability evidence, private RFQ isolation, and full audit trail compliance.
            </p>
          </div>
        </div>
        <div className="border-t border-slate-800 py-4 text-center text-xs text-slate-500">
          © {new Date().getFullYear()} CraftConnect AI. Sustainable Corporate Procurement Platform.
        </div>
      </footer>
    </div>
  );
};
