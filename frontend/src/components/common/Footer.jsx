import React from 'react';
import { Link } from 'react-router-dom';
import { Leaf } from 'lucide-react';

export const Footer = ({ variant = 'public' }) => {
  if (variant === 'dashboard') {
    return (
      <footer className="bg-white border-t border-stone-200 py-3 px-4 sm:px-6 text-center text-xs text-stone-500">
        © 2026 CraftConnect AI. All rights reserved.
      </footer>
    );
  }

  if (variant === 'minimal') {
    return (
      <footer className="bg-[#FAF9F6] border-t border-stone-200 py-4 px-4 text-center text-xs text-stone-500">
        © 2026 CraftConnect AI. All rights reserved.
      </footer>
    );
  }

  return (
    <footer className="bg-white border-t border-stone-200">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="space-y-1.5">
            <Link to="/" className="inline-flex items-center gap-2 text-forest-900 font-semibold text-sm">
              <span className="w-7 h-7 rounded-lg bg-forest-900 text-white flex items-center justify-center">
                <Leaf className="w-4 h-4" />
              </span>
              <span>CraftConnect AI</span>
            </Link>
            <p className="text-xs text-stone-500">
              Connecting businesses with sustainable makers.
            </p>
          </div>

          <nav className="flex flex-wrap items-center gap-6 text-xs font-medium text-stone-600">
            <Link to="/" className="hover:text-forest-800 transition-colors">
              Home
            </Link>
            <Link to="/marketplace" className="hover:text-forest-800 transition-colors">
              Marketplace
            </Link>
            <Link to="/about" className="hover:text-forest-800 transition-colors">
              About
            </Link>
            <Link to="/contact" className="hover:text-forest-800 transition-colors">
              Contact
            </Link>
          </nav>
        </div>

        <div className="mt-6 pt-5 border-t border-stone-100 text-xs text-stone-400">
          © 2026 CraftConnect AI. All rights reserved.
        </div>
      </div>
    </footer>
  );
};
