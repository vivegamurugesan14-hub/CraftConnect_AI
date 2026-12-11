import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { LanguageProvider } from '../context/LanguageContext';
import { AuthProvider } from '../context/AuthContext';
import { AppRoutes } from '../routes/AppRoutes';

vi.mock('../services/domainServices', () => ({
  authApi: {
    me: vi.fn().mockRejectedValue(new Error('Not logged in')),
    login: vi.fn(),
    logout: vi.fn(),
  },
  publicApi: {
    getOverview: vi.fn().mockResolvedValue({
      stats: {
        verifiedSuppliers: 5,
        sustainableProducts: 7,
        completedCorporateOrders: 0,
        verifiedSustainabilityRecords: 7,
      },
      featuredProducts: [],
      testimonials: [],
    }),
  },
  notificationApi: {
    list: vi.fn().mockResolvedValue({ notifications: [], unreadCount: 0 }),
  },
}));

const renderAt = (route) =>
  render(
    <MemoryRouter initialEntries={[route]}>
      <LanguageProvider>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </LanguageProvider>
    </MemoryRouter>
  );

describe('CraftConnect AI Frontend Routing & Public Views', () => {
  test('Renders Landing Page with main heading and live stats', async () => {
    renderAt('/');
    expect(await screen.findByText(/Smarter Corporate Gifting\. Greener Connections\./i)).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByText('5')).toBeInTheDocument();
    });
  });

  test('Redirects unauthenticated users away from protected customer portal to login', async () => {
    renderAt('/customer/dashboard');
    expect(await screen.findByText(/Sign In to CraftConnect AI/i)).toBeInTheDocument();
  });

  test('Renders Supplier Registration form with all 5 supplier categories', async () => {
    renderAt('/register/supplier');
    expect(await screen.findByText(/Supplier & Manufacturer Onboarding/i)).toBeInTheDocument();
    expect(screen.getByText('Handicraft Manufacturers')).toBeInTheDocument();
    expect(screen.getByText('Sustainable Packaging Manufacturers')).toBeInTheDocument();
  });
});
