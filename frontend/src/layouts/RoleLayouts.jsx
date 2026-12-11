import React from 'react';
import {
  Building2,
  CheckSquare,
  ClipboardList,
  FileSpreadsheet,
  LayoutDashboard,
  Package,
  ShoppingBag,
  ShieldCheck,
  Sparkles,
  Truck,
  BarChart3,
  Sliders,
  ScrollText,
  Factory,
  UserCheck,
} from 'lucide-react';
import { PortalLayout } from './PortalLayout';
import { useLanguage } from '../context/LanguageContext';

export const CustomerLayout = () => {
  const { t } = useLanguage();
  const navItems = [
    { to: '/customer/dashboard', label: t('customerNav.dashboard'), icon: LayoutDashboard },
    { to: '/customer/marketplace', label: t('customerNav.marketplace'), icon: ShoppingBag },
    { to: '/customer/requirements', label: t('customerNav.requirements'), icon: Sparkles },
    { to: '/customer/rfqs', label: t('customerNav.rfqs'), icon: FileSpreadsheet },
    { to: '/customer/orders', label: t('customerNav.orders'), icon: Truck },
    { to: '/customer/approvals', label: t('customerNav.approvals'), icon: CheckSquare },
    { to: '/customer/company', label: t('customerNav.companyProfile'), icon: Building2 },
  ];
  return <PortalLayout title="Corporate Procurement Portal" roleLabel="Corporate Buyer" navItems={navItems} />;
};

export const SupplierLayout = () => {
  const { t } = useLanguage();
  const navItems = [
    { to: '/supplier/dashboard', label: t('supplierNav.dashboard'), icon: LayoutDashboard },
    { to: '/supplier/products', label: t('supplierNav.products'), icon: Package },
    { to: '/supplier/rfqs', label: t('supplierNav.rfqs'), icon: ClipboardList },
    { to: '/supplier/orders', label: t('supplierNav.orders'), icon: Truck },
    { to: '/supplier/capacity', label: t('supplierNav.capacity'), icon: Factory },
    { to: '/supplier/profile', label: t('supplierNav.profile'), icon: UserCheck },
  ];
  return <PortalLayout title="Supplier & Artisan Portal" roleLabel="Verified Partner Network" navItems={navItems} />;
};

export const AdminLayout = () => {
  const { t } = useLanguage();
  const navItems = [
    { to: '/admin/dashboard', label: t('adminNav.dashboard'), icon: LayoutDashboard },
    { to: '/admin/suppliers', label: t('adminNav.suppliers'), icon: UserCheck },
    { to: '/admin/products', label: t('adminNav.products'), icon: Package },
    { to: '/admin/sustainability', label: t('adminNav.sustainability'), icon: ShieldCheck },
    { to: '/admin/orders', label: t('adminNav.orders'), icon: Truck },
    { to: '/admin/analytics', label: t('adminNav.analytics'), icon: BarChart3 },
    { to: '/admin/audit-logs', label: t('adminNav.auditLogs'), icon: ScrollText },
    { to: '/admin/settings', label: t('adminNav.settings'), icon: Sliders },
  ];
  return <PortalLayout title="CraftConnect AI Administration" roleLabel="Platform Admin" navItems={navItems} />;
};
