import React, { useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { Leaf, Menu, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { LanguageSwitcher } from '../components/common/LanguageSwitcher';
import { Footer } from '../components/common/Footer';
import { Button } from '../components/common/UI';

export const PublicLayout = () => {
  const { user } = useAuth();
  const { t } = useLanguage();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isAuthPage = ['/login', '/register/customer', '/register/supplier'].includes(location.pathname);

  const dashboardPath =
    user?.role === 'admin'
      ? '/admin/dashboard'
      : user?.role === 'supplier'
        ? '/supplier/dashboard'
        : '/customer/dashboard';

  const navItems = [
    { to: '/', label: t('nav.home') },
    { to: '/how-it-works', label: t('nav.howItWorks') },
    { to: '/marketplace', label: t('nav.marketplace') },
    { to: '/about', label: t('nav.about') },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F6]">
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-stone-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2.5 font-semibold text-forest-900 text-base tracking-tight">
            <span className="w-8 h-8 rounded-lg bg-forest-900 text-white flex items-center justify-center">
              <Leaf className="w-4 h-4" />
            </span>
            <span>CraftConnect AI</span>
          </Link>

          <nav className="hidden md:flex items-center gap-7">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `text-sm transition-colors ${
                    isActive
                      ? 'text-forest-800 font-semibold'
                      : 'text-stone-600 hover:text-forest-800 font-medium'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="hidden md:flex items-center gap-3">
            <LanguageSwitcher />
            {user ? (
              <Link to={dashboardPath}>
                <Button size="sm">{t('nav.dashboard')}</Button>
              </Link>
            ) : (
              <Link to="/login">
                <Button size="sm" variant="outline" className="border-forest-800 text-forest-900 hover:bg-forest-50">
                  {t('nav.login')}
                </Button>
              </Link>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            className="md:hidden p-2 rounded-lg border border-stone-200 text-stone-700"
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>

        {mobileOpen && (
          <div className="md:hidden border-t border-stone-200 bg-white px-4 py-4 space-y-3">
            <div className="flex flex-col gap-2">
              {navItems.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className="text-sm font-medium text-stone-700 hover:text-forest-800 py-1.5"
                >
                  {item.label}
                </Link>
              ))}
            </div>
            <div className="pt-3 border-t border-stone-100 flex items-center justify-between gap-3">
              <LanguageSwitcher />
              {user ? (
                <Link to={dashboardPath} onClick={() => setMobileOpen(false)}>
                  <Button size="sm">{t('nav.dashboard')}</Button>
                </Link>
              ) : (
                <Link to="/login" onClick={() => setMobileOpen(false)}>
                  <Button size="sm">{t('nav.login')}</Button>
                </Link>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <Footer variant={isAuthPage ? 'minimal' : 'public'} />
    </div>
  );
};
