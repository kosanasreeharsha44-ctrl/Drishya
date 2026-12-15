import React, { useEffect, useState } from 'react';
import {
  X,
  ArrowLeft,
  CalendarCheck2,
  Sliders,
  Film,
  Sparkles,
  CheckCircle2,
  Instagram,
  Laptop,
  ExternalLink,
  Play,
} from 'lucide-react';
import { DESKTOP_STUDIO_APPS, type StudioAppDefinition } from '../../data/studioApps.ts';
import { useStudio } from '../../context/StudioContext.tsx';
import { isSafeHttpUrl } from '../../utils/media.ts';

interface VirtualLaptopOverlayProps {
  isOpen: boolean;
  onClose: () => void;
  onBookApp: (app: StudioAppDefinition) => void;
}

const PORTABLE_LAPTOP_IDS = [
  'davinci_resolve',
  'premiere_pro',
  'capcut',
  'after_effects',
  'lightroom',
  'color_grading',
];

export const VirtualLaptopOverlay: React.FC<VirtualLaptopOverlayProps> = ({
  isOpen,
  onClose,
  onBookApp,
}) => {
  const { portfolio, settings } = useStudio();
  const laptopApps = DESKTOP_STUDIO_APPS.filter((app) => PORTABLE_LAPTOP_IDS.includes(app.id));

  const [selectedApp, setSelectedApp] = useState<StudioAppDefinition>(laptopApps[0]);
  const [gradeView, setGradeView] = useState<'graded' | 'log'>('graded');

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = '';
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const visibleWork = portfolio.filter(
    (p) => p.isVisible && selectedApp.portfolioCategories.includes(p.category)
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/88 p-2 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Drishya Portable Laptop Editing Deck"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {/* Brushed Aluminum Unibody Laptop Shell */}
      <div className="w-full max-w-5xl max-h-[92vh] rounded-3xl border border-[#3B3F4A] bg-[#0B0C10] shadow-2xl flex flex-col overflow-hidden">
        {/* Top Notch / Deck Status Bar */}
        <div className="px-5 py-3 border-b border-white/10 bg-[#14161D] flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <Laptop className="w-4 h-4 text-[#D6B27C] flex-shrink-0" />
            <span className="text-xs font-mono uppercase tracking-wider text-[#C9CDD6] truncate">
              Drishya Portable Edit Deck • {selectedApp.name}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/12 bg-[#1B1E28] text-xs font-medium text-[#C9CDD6] hover:text-white transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-[#D6B27C]" />
              <span>Back to Studio</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close laptop workspace"
              className="p-1.5 rounded-lg border border-white/12 bg-[#1B1E28] text-[#9CA3B2] hover:text-white transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Dual-Pane Portable Editing Interface */}
        <div className="flex-1 overflow-y-auto grid grid-cols-1 lg:grid-cols-12">
          {/* Left Rail: Compact Pipeline Switcher */}
          <aside className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-white/10 bg-[#101218] p-4 sm:p-5 space-y-4">
            <div className="space-y-1">
              <p className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#D6B27C]">
                On-Location & Color Suite
              </p>
              <h2 className="text-lg font-display font-bold text-white">
                Portable Workstation
              </h2>
              <p className="text-xs text-[#9CA3B2] leading-relaxed">
                Inspect Harsha’s mobile-rig grading, offline editorial assembly, and finishing workflows.
              </p>
            </div>

            <div className="space-y-2">
              {laptopApps.map((app) => {
                const active = selectedApp.id === app.id;
                return (
                  <button
                    key={app.id}
                    type="button"
                    onClick={() => {
                      setGradeView('graded');
                      setSelectedApp(app);
                    }}
                    className={`w-full text-left p-3 rounded-xl border transition-all flex items-center gap-3 ${
                      active
                        ? 'border-[#D6B27C] bg-[#191611]'
                        : 'border-white/8 bg-[#141720] hover:border-white/25'
                    }`}
                  >
                    <div
                      className="w-9 h-9 rounded-lg flex items-center justify-center font-display font-extrabold text-xs text-[#0A0B0F] flex-shrink-0"
                      style={{ backgroundColor: app.accentHex }}
                    >
                      {app.shortCode}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-white truncate">{app.name}</p>
                      <p className="text-[11px] text-[#9CA3B2] truncate">{app.tagline}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Right Stage: Node / Reference Monitor & Direct Book Slot */}
          <div className="lg:col-span-8 p-5 sm:p-7 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-white/10">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-xl font-display font-bold text-white">{selectedApp.name}</h3>
                  <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded border border-[#D6B27C]/35 bg-[#D6B27C]/10 text-[#E6C798]">
                    {selectedApp.categoryLabel}
                  </span>
                </div>
                <p className="text-xs text-[#9CA3B2] mt-1">{selectedApp.summary}</p>
              </div>

              <button
                type="button"
                onClick={() => onBookApp(selectedApp)}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#D6B27C] hover:bg-[#E2C290] text-[#0A0B0F] text-xs font-bold uppercase tracking-wider transition-colors flex-shrink-0"
              >
                <CalendarCheck2 className="w-4 h-4" />
                <span>Book Slot</span>
              </button>
            </div>

            {/* Interactive Reference Grade / Timeline Scope */}
            <div className="rounded-2xl border border-white/10 bg-[#08090D] p-4 space-y-4">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 font-mono text-[#C9CDD6]">
                  {selectedApp.workspaceMode === 'nodes' ? (
                    <Sliders className="w-3.5 h-3.5 text-[#D6B27C]" />
                  ) : (
                    <Film className="w-3.5 h-3.5 text-[#D6B27C]" />
                  )}
                  <span>{selectedApp.name} Reference Deck</span>
                </span>

                <div className="inline-flex rounded-lg border border-white/10 bg-[#14161D] p-0.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setGradeView('graded')}
                    className={`px-2.5 py-1 rounded-md font-medium ${
                      gradeView === 'graded'
                        ? 'bg-[#D6B27C] text-[#0A0B0F] font-bold'
                        : 'text-[#9CA3B2] hover:text-white'
                    }`}
                  >
                    Calibrated Output
                  </button>
                  <button
                    type="button"
                    onClick={() => setGradeView('log')}
                    className={`px-2.5 py-1 rounded-md font-medium ${
                      gradeView === 'log'
                        ? 'bg-white/15 text-white font-bold'
                        : 'text-[#9CA3B2] hover:text-white'
                    }`}
                  >
                    Camera Log
                  </button>
                </div>
              </div>

              <div
                className={`h-40 rounded-xl border border-white/10 p-5 flex flex-col justify-between transition-all ${
                  gradeView === 'graded'
                    ? 'bg-gradient-to-r from-[#241D15] via-[#131620] to-[#0B0D12]'
                    : 'bg-[#1D1F25]'
                }`}
              >
                <div className="flex items-center justify-between text-[11px] font-mono text-[#C9CDD6]">
                  <span>{gradeView === 'graded' ? 'REC.709 • HALATION ON' : 'LOG-C / S-LOG3'}</span>
                  <span className="text-[#D6B27C]">24.00 FPS</span>
                </div>
                <div className="my-auto">
                  <p className="text-base font-display font-bold text-white">
                    {selectedApp.tagline}
                  </p>
                  <p className="text-xs text-[#9CA3B2] mt-1">
                    {gradeView === 'graded'
                      ? 'Balanced contrast, skin protection, and mastered audio ready for delivery.'
                      : 'Unprocessed flat source capture before node calibration and rhythmic cutting.'}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 text-[10px] font-mono text-[#8B92A4]">
                  <Sparkles className="w-3 h-3 text-[#D6B27C]" />
                  <span>EDITED BY HARSHA OUTSIDE THE BROWSER</span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {selectedApp.demoTracks.map((tr) => (
                  <div
                    key={tr.label}
                    className="rounded-xl border border-white/8 bg-[#12141C] p-3 space-y-1.5"
                  >
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-mono font-semibold text-white">{tr.label}</span>
                      <span className="text-[#9CA3B2]">{tr.spec}</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-white/8 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: gradeView === 'graded' ? tr.activeWidth : '25%',
                          backgroundColor: selectedApp.accentHex,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Deliverables + Real Published Samples */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="rounded-2xl border border-white/10 bg-[#12141C] p-4 space-y-2.5">
                <h4 className="text-xs font-display font-bold uppercase tracking-wider text-white">
                  What You Receive
                </h4>
                <ul className="space-y-2">
                  {selectedApp.deliverables.map((d) => (
                    <li key={d} className="flex items-start gap-2 text-xs text-[#C9CDD6]">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#D6B27C] flex-shrink-0 mt-0.5" />
                      <span>{d}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-2xl border border-white/10 bg-[#12141C] p-4 space-y-2.5">
                <h4 className="text-xs font-display font-bold uppercase tracking-wider text-white">
                  Real Studio Samples
                </h4>
                {visibleWork.length > 0 ? (
                  <div className="space-y-2">
                    {visibleWork.slice(0, 2).map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-2 p-2 rounded-lg border border-white/8 bg-[#090A0E]"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          {item.thumbnailUrl && isSafeHttpUrl(item.thumbnailUrl) ? (
                            <img
                              src={item.thumbnailUrl}
                              alt={item.title}
                              className="w-10 h-8 rounded object-cover flex-shrink-0"
                            />
                          ) : (
                            <div className="w-10 h-8 rounded bg-[#181B24] flex items-center justify-center flex-shrink-0">
                              <Play className="w-3 h-3 text-[#D6B27C]" />
                            </div>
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
                  <div className="text-xs text-[#9CA3B2] space-y-2">
                    <p>No published work in this category yet. Real edits appear here when added by Harsha.</p>
                    <a
                      href={`https://www.instagram.com/${settings.instagramHandle || 'ur_harsha0'}/`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-[#D6B27C] hover:underline"
                    >
                      <Instagram className="w-3.5 h-3.5" />
                      <span>@{settings.instagramHandle || 'ur_harsha0'}</span>
                    </a>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
