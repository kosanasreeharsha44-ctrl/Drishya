import React, { useState, useEffect } from 'react';
import { StudioProvider } from './context/StudioContext.tsx';
import { Navbar } from './components/common/Navbar.tsx';
import { Footer } from './components/common/Footer.tsx';
import { OfflineIndicator } from './components/common/OfflineIndicator.tsx';
import { Hero } from './components/sections/Hero.tsx';
import { PortfolioSection } from './components/sections/PortfolioSection.tsx';
import { BookingSection, type BookingPrefill } from './components/sections/BookingSection.tsx';
import { ContactSection } from './components/sections/ContactSection.tsx';
import { AdminPortal } from './components/admin/AdminPortal.tsx';
import { VirtualDesktopOverlay } from './components/studio3d/VirtualDesktopOverlay.tsx';
import { VirtualLaptopOverlay } from './components/studio3d/VirtualLaptopOverlay.tsx';
import { VirtualPhoneOverlay } from './components/studio3d/VirtualPhoneOverlay.tsx';
import type { StudioAppDefinition } from './data/studioApps.ts';

function MainApp() {
  const [isAdminOpen, setIsAdminOpen] = useState(false);
  const [isDesktopOpen, setIsDesktopOpen] = useState(false);
  const [isLaptopOpen, setIsLaptopOpen] = useState(false);
  const [isPhoneOpen, setIsPhoneOpen] = useState(false);
  const [returnOverviewSignal, setReturnOverviewSignal] = useState(0);
  const [bookingPrefill, setBookingPrefill] = useState<BookingPrefill | null>(null);

  // Check URL parameters or hash for admin entry (e.g. #admin, /admin, ?admin=1)
  useEffect(() => {
    const handleUrlCheck = () => {
      const hash = window.location.hash.toLowerCase();
      const pathname = window.location.pathname.toLowerCase();
      const search = window.location.search.toLowerCase();
      if (
        hash === '#admin' ||
        pathname === '/admin' ||
        search.includes('admin=1') ||
        search.includes('admin=true')
      ) {
        setIsAdminOpen(true);
      }
    };

    handleUrlCheck();
    window.addEventListener('hashchange', handleUrlCheck);
    return () => window.removeEventListener('hashchange', handleUrlCheck);
  }, []);

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const closeDeviceOverlays = () => {
    setIsDesktopOpen(false);
    setIsLaptopOpen(false);
    setIsPhoneOpen(false);
    setReturnOverviewSignal((s) => s + 1);
  };

  const handleBookFromApp = (app: StudioAppDefinition) => {
    closeDeviceOverlays();
    setBookingPrefill({
      serviceId: app.id,
      serviceTitle: app.bookingServiceTitle,
      appName: app.name,
    });
    setTimeout(() => scrollToSection('booking'), 80);
  };

  const overlayActive = isDesktopOpen || isLaptopOpen || isPhoneOpen || isAdminOpen;

  return (
    <div className="min-h-screen bg-[#08090D] text-[#F2F4FF] relative selection:bg-[#D6B27C]/25 selection:text-[#F5E0BA]">
      <OfflineIndicator />

      {/* Minimal Restrained Studio Header */}
      <Navbar />

      <main>
        {/* 1. Primary Interactive 3D Virtual Editing Studio */}
        <Hero
          onOpenDesktop={() => setIsDesktopOpen(true)}
          onOpenLaptop={() => setIsLaptopOpen(true)}
          onOpenPhone={() => setIsPhoneOpen(true)}
          overlayActive={overlayActive}
          returnOverviewSignal={returnOverviewSignal}
        />

        {/* 2. My Work (Read-Only Gallery with Elegant Empty State) */}
        <PortfolioSection onBookClick={() => scrollToSection('booking')} />

        {/* 3. Book Slot & 50% Advance Payment */}
        <BookingSection prefill={bookingPrefill} />

        {/* 4. Contact & Queries */}
        <ContactSection />
      </main>

      <Footer onOpenAdmin={() => setIsAdminOpen(true)} />

      {/* Desktop Monitor Workstation Overlay */}
      <VirtualDesktopOverlay
        isOpen={isDesktopOpen}
        onClose={closeDeviceOverlays}
        onBookApp={handleBookFromApp}
      />

      {/* Portable Laptop Edit Deck Overlay */}
      <VirtualLaptopOverlay
        isOpen={isLaptopOpen}
        onClose={closeDeviceOverlays}
        onBookApp={handleBookFromApp}
      />

      {/* Smartphone Mobile Studio Overlay */}
      <VirtualPhoneOverlay
        isOpen={isPhoneOpen}
        onClose={closeDeviceOverlays}
        onBookApp={handleBookFromApp}
      />

      {/* Owner Studio Control (#admin) */}
      <AdminPortal
        isOpen={isAdminOpen}
        onClose={() => {
          setIsAdminOpen(false);
          if (window.location.hash === '#admin') {
            window.history.replaceState({}, '', window.location.pathname + window.location.search);
          }
        }}
      />
    </div>
  );
}

export default function App() {
  return (
    <StudioProvider>
      <MainApp />
    </StudioProvider>
  );
}
