import React from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { PublicLayout } from '../layouts/PublicLayout';
import { AdminLayout, CustomerLayout, SupplierLayout } from '../layouts/RoleLayouts';
import { ProtectedRoute } from './ProtectedRoute';

import { LandingPage } from '../pages/public/LandingPage';
import {
  AboutPage,
  ContactPage,
  HowItWorksPage,
  SupplierCategoriesPage,
  SustainabilityPage,
} from '../pages/public/InfoPages';
import {
  LoginPage,
  RegisterCustomerPage,
  RegisterSupplierPage,
} from '../pages/auth/AuthPages';

import { CustomerDashboardPage } from '../pages/customer/CustomerDashboardPage';
import { MarketplacePage } from '../pages/customer/MarketplacePage';
import { RequirementsAndHampersPage } from '../pages/customer/RequirementsAndHampersPage';
import { CustomerRfqsPage } from '../pages/customer/CustomerRfqsPage';
import { CustomerOrderDetailPage, CustomerOrdersPage } from '../pages/customer/CustomerOrdersPage';
import { CompanyApprovalsPage, CompanyProfilePage } from '../pages/customer/CompanyProfileAndApprovalsPage';

import { SupplierDashboardPage } from '../pages/supplier/SupplierDashboardPage';
import { SupplierProductsPage } from '../pages/supplier/SupplierProductsPage';
import { SupplierRfqsAndQuotesPage } from '../pages/supplier/SupplierRfqsAndQuotesPage';
import { SupplierCapacityAndProfilePage, SupplierOrdersPage } from '../pages/supplier/SupplierOrdersPage';

import { AdminDashboardPage } from '../pages/admin/AdminDashboardPage';
import {
  AdminAnalyticsAndLogsPage,
  AdminOrdersPage,
  AdminProductsPage,
  AdminSuppliersPage,
  AdminSustainabilityPage,
} from '../pages/admin/AdminModerationPages';

export const AppRoutes = () => (
  <Routes>
    <Route element={<PublicLayout />}>
      <Route path="/" element={<LandingPage />} />
      <Route path="/about" element={<AboutPage />} />
      <Route path="/how-it-works" element={<HowItWorksPage />} />
      <Route path="/categories" element={<SupplierCategoriesPage />} />
      <Route path="/sustainability" element={<SustainabilityPage />} />
      {/* <Route path="/marketplace" element={<MarketplacePage />} /> */}
      <Route path="/contact" element={<ContactPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register/customer" element={<RegisterCustomerPage />} />
      <Route path="/register/supplier" element={<RegisterSupplierPage />} />
    </Route>

    <Route element={<ProtectedRoute allowedRoles={['customer']} />}>
      <Route path="/customer" element={<CustomerLayout />}>
        <Route path="dashboard" element={<CustomerDashboardPage />} />
        <Route path="marketplace" element={<MarketplacePage />} />
        <Route path="requirements" element={<RequirementsAndHampersPage />} />
        <Route path="rfqs" element={<CustomerRfqsPage />} />
        <Route path="orders" element={<CustomerOrdersPage />} />
        <Route path="orders/:id" element={<CustomerOrderDetailPage />} />
        <Route path="approvals" element={<CompanyApprovalsPage />} />
        <Route path="company" element={<CompanyProfilePage />} />
      </Route>
    </Route>

    <Route element={<ProtectedRoute allowedRoles={['supplier']} />}>
      <Route path="/supplier" element={<SupplierLayout />}>
        <Route path="dashboard" element={<SupplierDashboardPage />} />
        <Route path="products" element={<SupplierProductsPage />} />
        <Route path="rfqs" element={<SupplierRfqsAndQuotesPage />} />
        <Route path="orders" element={<SupplierOrdersPage />} />
        <Route path="capacity" element={<SupplierCapacityAndProfilePage mode="capacity" />} />
        <Route path="profile" element={<SupplierCapacityAndProfilePage mode="profile" />} />
      </Route>
    </Route>

    <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
      <Route path="/admin" element={<AdminLayout />}>
        <Route path="dashboard" element={<AdminDashboardPage />} />
        <Route path="suppliers" element={<AdminSuppliersPage />} />
        <Route path="products" element={<AdminProductsPage />} />
        <Route path="sustainability" element={<AdminSustainabilityPage />} />
        <Route path="orders" element={<AdminOrdersPage />} />
        <Route path="analytics" element={<AdminAnalyticsAndLogsPage section="analytics" />} />
        <Route path="audit-logs" element={<AdminAnalyticsAndLogsPage section="auditLogs" />} />
        <Route path="settings" element={<AdminAnalyticsAndLogsPage section="settings" />} />
      </Route>
    </Route>

    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes>
);
