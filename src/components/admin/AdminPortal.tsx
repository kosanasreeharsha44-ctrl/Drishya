import React, { useState } from 'react';
import {
  X,
  Film,
  ShieldCheck,
  LogOut,
  AlertCircle,
  Loader2,
  CalendarCheck2,
  Settings2,
  Inbox,
  Users,
} from 'lucide-react';
import { AdminPortfolio } from './AdminPortfolio.tsx';
import { AdminBookings } from './AdminBookings.tsx';
import { AdminStudioConfig } from './AdminStudioConfig.tsx';
import { AdminInquiries } from './AdminInquiries.tsx';
import { AdminCRM } from './AdminCRM.tsx';
import { useStudio } from '../../context/StudioContext.tsx';

interface AdminPortalProps {
  isOpen: boolean;
  onClose: () => void;
}

type AdminTab = 'bookings' | 'enquiries' | 'portfolio' | 'setup' | 'records';

export const AdminPortal: React.FC<AdminPortalProps> = ({ isOpen, onClose }) => {
  const [activeTab, setActiveTab] = useState<AdminTab>('bookings');
  const {
    portfolio,
    bookings,
    inquiries,
    isAuthReady,
    firebaseOwnerVerified,
    authError,
    dbError,
    currentUser,
    loginWithGoogle,
    logoutAdmin,
  } = useStudio();
  const [signingIn, setSigningIn] = useState(false);

  if (!isOpen) return null;

  const publishedPortfolioCount = portfolio.filter((p) => p.isVisible).length;
  const pendingBookingsCount = bookings.filter((b) => b.bookingStatus === 'Pending Verification').length;
  const openInquiriesCount = inquiries.filter((i) => i.status === 'New').length;

  const handleGoogleLogin = async () => {
    setSigningIn(true);
    try {
      await loginWithGoogle();
    } finally {
      setSigningIn(false);
    }
  };

  const tabs: { id: AdminTab; label: string; icon: React.ReactNode }[] = [
    { id: 'bookings', label: 'Bookings', icon: <CalendarCheck2 className="w-3.5 h-3.5" /> },
    { id: 'enquiries', label: 'Enquiries', icon: <Inbox className="w-3.5 h-3.5" /> },
    { id: 'portfolio', label: 'My Work', icon: <Film className="w-3.5 h-3.5" /> },
    { id: 'setup', label: 'Studio Setup', icon: <Settings2 className="w-3.5 h-3.5" /> },
    { id: 'records', label: 'Records & Audit', icon: <Users className="w-3.5 h-3.5" /> },
  ];

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-[#08090D] flex flex-col">
      {/* Top Header */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#08090D]/95 backdrop-blur-xl px-4 sm:px-8 py-4 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#D6B27C] to-[#7B6546] p-0.5">
            <div className="w-full h-full rounded-[10px] bg-[#08090D] flex items-center justify-center font-display font-extrabold text-white text-sm">
              D
            </div>
          </div>
          <div>
            <h1 className="text-base font-display font-bold text-white flex items-center gap-2">
              Drishya Studio Control
              {firebaseOwnerVerified && (
                <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                  Owner Mode
                </span>
              )}
            </h1>
            <p className="text-[11px] text-[#9CA3B2]">
              {firebaseOwnerVerified
                ? `${bookings.length} bookings (${pendingBookingsCount} pending) • ${openInquiriesCount} new enquiries • ${publishedPortfolioCount} published`
                : 'Owner authentication required'}
            </p>
          </div>
        </div>

        {/* Tab Switcher (Owner Verified Only) */}
        {firebaseOwnerVerified && (
          <div className="hidden lg:flex items-center gap-1 p-1 rounded-2xl bg-[#101219] border border-white/10 text-xs font-semibold">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-xl transition-all whitespace-nowrap ${
                  activeTab === tab.id
                    ? 'bg-[#D6B27C] text-[#0A0B0F] font-bold shadow'
                    : 'text-[#9CA3B2] hover:text-white'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            ))}
          </div>
        )}

        {/* Right Controls */}
        <div className="flex items-center gap-2">
          {firebaseOwnerVerified && (
            <button
              type="button"
              onClick={logoutAdmin}
              title={`Signed in as ${currentUser.email}`}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-white/10 bg-[#101219] text-xs text-[#9CA3B2] hover:text-white transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close portal"
            className="p-2 rounded-xl border border-white/10 bg-[#101219] text-[#9CA3B2] hover:text-white hover:border-white/20 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Mobile / Tablet Tab Selector */}
      {firebaseOwnerVerified && (
        <div className="lg:hidden flex overflow-x-auto border-b border-white/10 bg-[#101219] p-2 text-xs font-semibold gap-1.5">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`py-2 px-3 rounded-lg whitespace-nowrap ${
                activeTab === tab.id ? 'bg-[#D6B27C] text-[#0A0B0F] font-bold' : 'text-[#9CA3B2]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      )}

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {dbError && (
          <div className="p-3.5 rounded-xl border border-red-500/30 bg-red-500/10 text-xs text-red-300 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{dbError}</span>
          </div>
        )}

        {!isAuthReady ? (
          <div className="flex items-center justify-center py-24 text-xs text-[#9CA3B2] gap-2">
            <Loader2 className="w-4 h-4 animate-spin text-[#D6B27C]" />
            <span>Verifying studio session...</span>
          </div>
        ) : !firebaseOwnerVerified ? (
          <div className="max-w-md mx-auto mt-12 rounded-3xl border border-white/10 bg-[#101219] p-8 text-center space-y-6 shadow-2xl">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-[#D6B27C]/10 border border-[#D6B27C]/30 text-[#D6B27C] flex items-center justify-center">
              <ShieldCheck className="w-7 h-7" />
            </div>

            <div className="space-y-2">
              <h2 className="text-xl font-display font-bold text-white">Owner Access Only</h2>
              <p className="text-xs text-[#9CA3B2] leading-relaxed">
                Sign in with Harsha’s verified studio Google account to manage bookings, verify 50% advance payments, configure Payment QR/WhatsApp, review enquiries, and publish My Work projects.
              </p>
            </div>

            {authError && (
              <div className="p-3.5 rounded-xl border border-red-500/30 bg-red-500/10 text-xs text-red-300 flex items-start gap-2 text-left">
                <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                <span>{authError}</span>
              </div>
            )}

            <button
              type="button"
              disabled={signingIn}
              onClick={handleGoogleLogin}
              className="w-full py-3 px-5 rounded-xl bg-[#D6B27C] text-[#0A0B0F] text-xs font-bold hover:bg-[#E2C290] disabled:opacity-60 transition-colors flex items-center justify-center gap-2"
            >
              {signingIn && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{signingIn ? 'Signing in...' : 'Sign in with Google'}</span>
            </button>
          </div>
        ) : (
          <>
            {activeTab === 'bookings' && <AdminBookings />}
            {activeTab === 'enquiries' && <AdminInquiries />}
            {activeTab === 'portfolio' && <AdminPortfolio />}
            {activeTab === 'setup' && <AdminStudioConfig />}
            {activeTab === 'records' && <AdminCRM />}
          </>
        )}
      </main>
    </div>
  );
};
