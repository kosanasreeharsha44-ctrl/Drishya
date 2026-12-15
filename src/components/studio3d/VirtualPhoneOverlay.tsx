import React, { useEffect, useState } from 'react';
import {
  X,
  ArrowLeft,
  CalendarCheck2,
  Smartphone,
  CheckCircle2,
  Instagram,
  Sliders,
  Play,
  ExternalLink,
} from 'lucide-react';
import { MOBILE_STUDIO_APPS, type StudioAppDefinition } from '../../data/studioApps.ts';
import { useStudio } from '../../context/StudioContext.tsx';
import { isSafeHttpUrl } from '../../utils/media.ts';

interface VirtualPhoneOverlayProps {
  isOpen: boolean;
  onClose: () => void;
  onBookApp: (app: StudioAppDefinition) => void;
}

export const VirtualPhoneOverlay: React.FC<VirtualPhoneOverlayProps> = ({
  isOpen,
  onClose,
  onBookApp,
}) => {
  const { settings, portfolio } = useStudio();
  const [activeApp, setActiveApp] = useState<StudioAppDefinition | null>(null);
  const [toneMode, setToneMode] = useState<'edited' | 'original'>('edited');

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (activeApp) setActiveApp(null);
        else onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = '';
    };
  }, [isOpen, activeApp, onClose]);

  if (!isOpen) return null;

  const visibleSamples = activeApp
    ? portfolio.filter((p) => p.isVisible && activeApp.portfolioCategories.includes(p.category))
    : [];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/88 p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Drishya Virtual Mobile Studio"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {/* Titanium Smartphone Bezel */}
      <div className="relative w-full max-w-[420px] max-h-[92vh] rounded-[36px] border-2 border-white/20 bg-[#0D0E13] shadow-2xl flex flex-col overflow-hidden">
        {/* Top Dynamic Notch Bar */}
        <div className="px-5 pt-3 pb-3 bg-[#14161E] border-b border-white/10 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {activeApp ? (
              <button
                type="button"
                onClick={() => setActiveApp(null)}
                aria-label="Back to mobile apps"
                className="p-1.5 rounded-lg bg-[#1D202A] text-white hover:text-[#D6B27C] transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            ) : (
              <Smartphone className="w-4 h-4 text-[#D6B27C]" />
            )}
            <span className="text-xs font-mono uppercase tracking-wider text-[#C9CDD6]">
              {activeApp ? activeApp.name : 'Mobile Studio'}
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Back to studio"
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#1D202A] text-[11px] font-medium text-[#C9CDD6] hover:text-white transition-colors"
          >
            <X className="w-3.5 h-3.5" />
            <span>Studio</span>
          </button>
        </div>

        {/* Scrollable Screen Viewport */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {!activeApp ? (
            <>
              <div className="space-y-1.5">
                <p className="text-[11px] font-mono uppercase tracking-wider text-[#D6B27C]">
                  Mobile Editing Showcase
                </p>
                <h2 className="text-xl font-display font-bold text-white">
                  Smartphone Creative Apps
                </h2>
                <p className="text-xs text-[#9CA3B2] leading-relaxed">
                  Explore Harsha’s mobile workflows for Reels, photo grading, and social covers. Tap an app to preview its workflow and book a slot.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                {MOBILE_STUDIO_APPS.map((app) => (
                  <button
                    key={app.id}
                    type="button"
                    onClick={() => {
                      setToneMode('edited');
                      setActiveApp(app);
                    }}
                    className="group text-left rounded-2xl border border-white/12 bg-[#141720] hover:border-[#D6B27C]/50 p-4 transition-all flex flex-col justify-between gap-3"
                  >
                    <div
                      className="w-11 h-11 rounded-2xl flex items-center justify-center font-display font-extrabold text-sm text-[#0A0B0F]"
                      style={{ backgroundColor: app.accentHex }}
                    >
                      {app.shortCode}
                    </div>
                    <div>
                      <h3 className="text-sm font-display font-bold text-white group-hover:text-[#D6B27C] transition-colors">
                        {app.name}
                      </h3>
                      <p className="text-[11px] text-[#9CA3B2] mt-1 line-clamp-2">
                        {app.tagline}
                      </p>
                    </div>
                  </button>
                ))}
              </div>

              <div className="rounded-2xl border border-white/10 bg-[#13151C] p-4 flex items-center justify-between gap-3">
                <div className="text-xs text-[#C9CDD6]">
                  <p className="font-semibold text-white">Have phone footage ready?</p>
                  <p className="text-[11px] text-[#9CA3B2]">Book a mobile edit or ask Harsha directly.</p>
                </div>
                <a
                  href={`https://www.instagram.com/${settings.instagramHandle || 'ur_harsha0'}/`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-2.5 rounded-xl border border-white/12 bg-[#1A1D26] text-[#D6B27C] hover:border-[#D6B27C]/50"
                  aria-label="Open Drishya Instagram"
                >
                  <Instagram className="w-4 h-4" />
                </a>
              </div>
            </>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div
                  className="w-12 h-12 rounded-2xl flex items-center justify-center font-display font-extrabold text-sm text-[#0A0B0F] flex-shrink-0"
                  style={{ backgroundColor: activeApp.accentHex }}
                >
                  {activeApp.shortCode}
                </div>
                <div>
                  <h2 className="text-lg font-display font-bold text-white">{activeApp.name}</h2>
                  <p className="text-[11px] font-mono text-[#D6B27C]">Mobile Service Capability</p>
                </div>
              </div>

              <p className="text-xs text-[#C9CDD6] leading-relaxed">{activeApp.summary}</p>

              {/* Simulated Mobile Preview Toggle */}
              <div className="rounded-2xl border border-white/12 bg-[#08090C] p-3.5 space-y-3">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="inline-flex items-center gap-1.5 font-mono text-[#C9CDD6]">
                    <Sliders className="w-3.5 h-3.5 text-[#D6B27C]" />
                    <span>{toneMode === 'edited' ? 'Finished Mobile Pass' : 'Raw Phone Capture'}</span>
                  </span>
                  <div className="inline-flex rounded-lg border border-white/10 bg-[#14161E] p-0.5">
                    <button
                      type="button"
                      onClick={() => setToneMode('edited')}
                      className={`px-2 py-0.5 rounded text-[10px] font-medium ${
                        toneMode === 'edited' ? 'bg-[#D6B27C] text-[#0A0B0F] font-bold' : 'text-[#9CA3B2]'
                      }`}
                    >
                      Edited
                    </button>
                    <button
                      type="button"
                      onClick={() => setToneMode('original')}
                      className={`px-2 py-0.5 rounded text-[10px] font-medium ${
                        toneMode === 'original' ? 'bg-white/15 text-white font-bold' : 'text-[#9CA3B2]'
                      }`}
                    >
                      Raw
                    </button>
                  </div>
                </div>

                <div
                  className={`h-32 rounded-xl border border-white/10 flex flex-col items-center justify-center text-center p-4 transition-colors ${
                    toneMode === 'edited'
                      ? 'bg-gradient-to-b from-[#251E16] to-[#11131B]'
                      : 'bg-[#1D1F25]'
                  }`}
                >
                  <p className="text-sm font-display font-bold text-white">
                    {activeApp.name.replace(/\s+Mobile$/i, '')} Mobile Pipeline
                  </p>
                  <p className="text-[11px] text-[#9CA3B2] mt-1">
                    {toneMode === 'edited'
                      ? 'Balanced skin contrast, clarity curves, and vertical crop framing.'
                      : 'Unprocessed phone shot prior to selective tuning and grading.'}
                  </p>
                </div>

                <div className="space-y-2">
                  {activeApp.demoTracks.map((tr) => (
                    <div key={tr.label} className="space-y-1">
                      <div className="flex justify-between text-[11px]">
                        <span className="text-white font-medium">{tr.label}</span>
                        <span className="text-[#9CA3B2]">{tr.spec}</span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-white/8 overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{
                            width: toneMode === 'edited' ? tr.activeWidth : '30%',
                            backgroundColor: activeApp.accentHex,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-white/10 bg-[#13151D] p-4 space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-white">Deliverables</h3>
                <ul className="space-y-2">
                  {activeApp.deliverables.map((d) => (
                    <li key={d} className="flex items-start gap-2 text-xs text-[#C9CDD6]">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#D6B27C] flex-shrink-0 mt-0.5" />
                      <span>{d}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Matching Real Work or Honest Empty State */}
              <div className="rounded-2xl border border-white/10 bg-[#13151D] p-4 space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-white">Studio Samples</h3>
                {visibleSamples.length > 0 ? (
                  <div className="space-y-2">
                    {visibleSamples.slice(0, 2).map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-2 p-2 rounded-lg border border-white/8 bg-[#090A0E]"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          {item.thumbnailUrl && isSafeHttpUrl(item.thumbnailUrl) ? (
                            <img
                              src={item.thumbnailUrl}
                              alt={item.title}
                              className="w-9 h-7 rounded object-cover flex-shrink-0"
                            />
                          ) : (
                            <Play className="w-3.5 h-3.5 text-[#D6B27C]" />
                          )}
                          <span className="text-xs text-white truncate">{item.title}</span>
                        </div>
                        {item.instagramUrl && (
                          <a
                            href={item.instagramUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`Watch ${item.title} on Instagram`}
                            className="text-[#9CA3B2] hover:text-[#D6B27C]"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-[11px] text-[#9CA3B2]">
                    No mobile samples published yet. Browse recent edits on @{settings.instagramHandle || 'ur_harsha0'}.
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={() => onBookApp(activeApp)}
                className="w-full inline-flex items-center justify-center gap-2 py-3.5 rounded-xl bg-[#D6B27C] text-[#0A0B0F] text-xs font-bold uppercase tracking-wider hover:bg-[#E2C290] transition-colors"
              >
                <CalendarCheck2 className="w-4 h-4" />
                <span>Book Slot</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

