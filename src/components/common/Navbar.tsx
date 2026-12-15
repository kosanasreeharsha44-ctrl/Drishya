import React, { useState } from 'react';
import { Menu, X, CalendarCheck2 } from 'lucide-react';
import { BrandLogo } from './BrandLogo.tsx';

export const Navbar: React.FC = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navLinks = [
    { label: 'Studio', href: '#virtual-studio' },
    { label: 'My Work', href: '#portfolio' },
    { label: 'Book Slot', href: '#booking' },
    { label: 'Contact', href: '#contact' },
  ];

  const handleLinkClick = (href: string) => {
    setMobileMenuOpen(false);
    const target = document.querySelector(href);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <header className="sticky top-0 z-40 w-full glass-nav">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 sm:h-18">
          {/* Logo */}
          <a
            href="#virtual-studio"
            onClick={(e) => {
              e.preventDefault();
              handleLinkClick('#virtual-studio');
            }}
            className="flex items-center focus:outline-none focus:ring-2 focus:ring-[#D6B27C] rounded-xl"
            aria-label="Drishya Studio Home"
          >
            <BrandLogo size="md" />
          </a>

          {/* Primary Studio Navigation */}
          <nav className="hidden md:flex items-center gap-7" aria-label="Main Navigation">
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={(e) => {
                  e.preventDefault();
                  handleLinkClick(link.href);
                }}
                className="text-xs font-medium text-[#9CA3B2] hover:text-[#D6B27C] transition-colors focus:outline-none focus:text-[#D6B27C]"
              >
                {link.label}
              </a>
            ))}
          </nav>

          {/* Primary CTA */}
          <div className="hidden sm:flex items-center">
            <a
              href="#booking"
              onClick={(e) => {
                e.preventDefault();
                handleLinkClick('#booking');
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#D6B27C] hover:bg-[#E2C290] text-xs font-bold text-[#0A0B0F] uppercase tracking-wider transition-colors"
            >
              <CalendarCheck2 className="w-3.5 h-3.5" />
              <span>Book Slot</span>
            </a>
          </div>

          {/* Mobile Menu Button */}
          <div className="flex sm:hidden items-center">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-xl border border-white/10 bg-[#101219] text-[#F2F4FF] hover:text-[#D6B27C]"
              aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-b border-white/10 bg-[#08090D]/95 backdrop-blur-xl px-4 pt-3 pb-6 space-y-4">
          <nav className="flex flex-col space-y-1.5">
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={(e) => {
                  e.preventDefault();
                  handleLinkClick(link.href);
                }}
                className="px-3 py-2 rounded-lg text-sm font-medium text-[#9CA3B2] hover:text-white hover:bg-white/5"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="pt-3 border-t border-white/10">
            <a
              href="#booking"
              onClick={(e) => {
                e.preventDefault();
                handleLinkClick('#booking');
              }}
              className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-[#D6B27C] text-xs font-bold text-[#0A0B0F] uppercase tracking-wider"
            >
              <CalendarCheck2 className="w-4 h-4" />
              <span>Book Slot</span>
            </a>
          </div>
        </div>
      )}
    </header>
  );
};
