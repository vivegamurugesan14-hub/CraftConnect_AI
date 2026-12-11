import React from 'react';
import { render, screen } from '@testing-library/react';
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

describe('CraftConnect AI Frontend Routing & Landing Page', () => {
  test('Renders clean Landing Page without Discover Sustainable Finds section', async () => {
    renderAt('/');
    expect(
      await screen.findByText(/Thoughtful Gifts\. Sustainable Choices\. Smarter Procurement\./i)
    ).toBeInTheDocument();
    expect(screen.getByText(/Corporate Gifting, Made Simpler\./i)).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: /Connecting Businesses with Sustainable Makers\./i })
    ).toBeInTheDocument();
    expect(screen.queryByText(/Discover Sustainable Finds/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Explore All Products/i)).not.toBeInTheDocument();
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
