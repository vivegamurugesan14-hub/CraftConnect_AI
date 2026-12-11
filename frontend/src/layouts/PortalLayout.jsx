import React, { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Leaf, LogOut, Menu, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { LanguageSwitcher } from '../components/common/LanguageSwitcher';
import { NotificationBell } from '../components/notifications/NotificationBell';
import { Footer } from '../components/common/Footer';
import { Badge } from '../components/common/UI';

export const PortalLayout = ({ title, roleLabel, navItems }) => {
  const { user, company, supplier, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const entityName =
    user?.role === 'customer'
      ? company?.name
      : user?.role === 'supplier'
        ? supplier?.businessName
        : 'Platform Administration';

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-white border-r border-stone-200 w-64">
      <div className="h-16 px-5 border-b border-stone-200 flex items-center gap-2.5">
        <Link to="/" className="flex items-center gap-2 font-semibold text-forest-900">
          <span className="w-7 h-7 rounded-lg bg-forest-900 text-white flex items-center justify-center">
            <Leaf className="w-4 h-4" />
          </span>
          <span className="text-sm">CraftConnect AI</span>
        </Link>
      </div>

      <div className="px-4 py-3.5 border-b border-stone-100 bg-forest-50/50">
        <Badge variant="success">{roleLabel}</Badge>
        <p className="text-xs font-semibold text-stone-900 mt-2 truncate">{entityName || user?.fullName}</p>
        <p className="text-[11px] text-stone-500 truncate">{user?.email}</p>
      </div>

      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-forest-800 text-white'
                    : 'text-stone-600 hover:bg-stone-100 hover:text-stone-900'
                }`
              }
            >
              {Icon && <Icon className="w-4 h-4 shrink-0" />}
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="p-3 border-t border-stone-200">
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium text-red-600 hover:bg-red-50 transition-colors"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#FAF9F6]">
      <div className="hidden lg:block shrink-0">
        <div className="sticky top-0 h-screen">
          <SidebarContent />
        </div>
      </div>

      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-stone-900/40" onClick={() => setSidebarOpen(false)} />
          <div className="relative z-10 h-full">
            <SidebarContent />
          </div>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur border-b border-stone-200 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen((o) => !o)}
              className="lg:hidden p-2 rounded-lg border border-stone-200 text-stone-700"
            >
              {sidebarOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
            <h1 className="text-base font-semibold text-stone-900 truncate">{title}</h1>
          </div>

          <div className="flex items-center gap-3">
            <LanguageSwitcher />
            <NotificationBell />
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-6xl w-full mx-auto">
          <Outlet />
        </main>

        <Footer variant="dashboard" />
      </div>
    </div>
  );
};
