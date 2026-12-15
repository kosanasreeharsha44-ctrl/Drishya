import React, { useEffect, useState } from 'react';
import {
  X,
  ArrowLeft,
  ArrowRight,
  CalendarCheck2,
  Instagram,
  Film,
  Image as ImageIcon,
  Wand2,
  Sliders,
  Layers,
  CheckCircle2,
  Play,
  ExternalLink,
} from 'lucide-react';
import { DESKTOP_STUDIO_APPS, type StudioAppDefinition } from '../../data/studioApps.ts';
import { useStudio } from '../../context/StudioContext.tsx';
import type { StudioAppCategory } from '../../types/index.ts';
import { isSafeHttpUrl } from '../../utils/media.ts';

interface VirtualDesktopOverlayProps {
  isOpen: boolean;
  onClose: () => void;
  onBookApp: (app: StudioAppDefinition) => void;
}

const DESKTOP_CATEGORIES: { id: 'all' | StudioAppCategory; label: string }[] = [
  { id: 'all', label: 'All Studio Apps' },
  { id: 'video_editing', label: 'Video Editing' },
  { id: 'photo_editing', label: 'Photo Editing' },
  { id: 'creative_vfx', label: 'Creative & VFX' },
];

export const VirtualDesktopOverlay: React.FC<VirtualDesktopOverlayProps> = ({
  isOpen,
  onClose,
  onBookApp,
}) => {
  const { portfolio, settings } = useStudio();
  const [selectedCategory, setSelectedCategory] = useState<'all' | StudioAppCategory>('all');
  const [activeApp, setActiveApp] = useState<StudioAppDefinition | null>(null);
  const [previewPass, setPreviewPass] = useState<'graded' | 'raw'>('graded');

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (activeApp) {
          setActiveApp(null);
        } else {
          onClose();
        }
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

  const filteredApps =
    selectedCategory === 'all'
      ? DESKTOP_STUDIO_APPS
      : DESKTOP_STUDIO_APPS.filter((a) => a.category === selectedCategory);

  const visiblePortfolio = portfolio.filter((p) => p.isVisible);
  const matchingRealWork = activeApp
    ? visiblePortfolio.filter((item) => activeApp.portfolioCategories.includes(item.category))
    : [];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/88 p-2 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Drishya Virtual Desktop Studio"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-6xl max-h-[92vh] rounded-2xl border border-white/15 bg-[#0C0D12] shadow-2xl flex flex-col overflow-hidden">
        {/* Desktop OS Top Window Chrome */}
        <div className="flex items-center justify-between gap-4 px-4 sm:px-6 py-3.5 border-b border-white/10 bg-[#14161E]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onClose}
                aria-label="Close virtual desktop"
                className="w-3 h-3 rounded-full bg-[#D96B52] hover:opacity-80 transition-opacity"
              />
              <span className="w-3 h-3 rounded-full bg-[#D6B27C]/70" />
              <span className="w-3 h-3 rounded-full bg-[#68997B]/70" />
            </div>
            <div className="h-4 w-px bg-white/10 mx-1 hidden sm:block" />
            <span className="text-xs font-mono uppercase tracking-wider text-[#C9CDD6] truncate">
              Drishya Virtual Workstation • {activeApp ? activeApp.name : 'Creative Suite'}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {activeApp && (
              <button
                type="button"
                onClick={() => setActiveApp(null)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/12 bg-[#1A1D26] text-xs font-medium text-white hover:border-[#D6B27C]/50 transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>All Apps</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Exit virtual desktop"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/12 bg-[#1A1D26] text-xs font-medium text-[#C9CDD6] hover:text-white transition-colors"
            >
              <X className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Back to Studio</span>
            </button>
          </div>
        </div>

        {/* Desktop Content Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-7">
          {!activeApp ? (
            <div className="space-y-7">
              {/* Header + Honest Capability Note */}
              <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-white/10 pb-6">
                <div className="space-y-1.5">
                  <p className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#D6B27C]">
                    Interactive Editing Environment Showcase
                  </p>
                  <h2 className="text-2xl sm:text-3xl font-display font-bold text-white">
                    Select a Studio Application or Service
                  </h2>
                  <p className="text-xs sm:text-sm text-[#9CA3B2] max-w-2xl leading-relaxed">
                    Inspect Harsha’s post-production software workflows, creative deliverables, and real work samples before booking your slot.
                  </p>
                </div>

                {/* Category Filter Tabs */}
                <div
                  role="tablist"
                  aria-label="Desktop application categories"
                  className="flex flex-wrap sm:flex-nowrap items-center gap-1 p-1 rounded-xl border border-white/10 bg-[#14161E] flex-shrink-0"
                >
                  {DESKTOP_CATEGORIES.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      role="tab"
                      aria-selected={selectedCategory === cat.id}
                      onClick={() => setSelectedCategory(cat.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                        selectedCategory === cat.id
                          ? 'bg-[#D6B27C] text-[#0A0B0F] font-semibold'
                          : 'text-[#9CA3B2] hover:text-white'
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Apps Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredApps.map((app) => (
                  <button
                    key={app.id}
                    type="button"
                    onClick={() => {
                      setPreviewPass('graded');
                      setActiveApp(app);
                    }}
                    className="group text-left rounded-2xl border border-white/10 bg-[#13151D] hover:border-[#D6B27C]/50 hover:bg-[#171A24] p-5 transition-all flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div
                            className="w-11 h-11 rounded-xl border border-white/15 flex items-center justify-center font-display font-extrabold text-sm text-[#0A0B0F]"
                            style={{ backgroundColor: app.accentHex }}
                          >
                            {app.shortCode}
                          </div>
                          <div>
                            <h3 className="text-base font-display font-bold text-white group-hover:text-[#D6B27C] transition-colors">
                              {app.name}
                            </h3>
                            <p className="text-[11px] font-mono text-[#9CA3B2]">
                              {app.categoryLabel}
                            </p>
                          </div>
                        </div>
                      </div>

                      <p className="text-xs text-[#C9CDD6] leading-relaxed">
                        {app.tagline}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-white/8 flex items-center justify-between text-[11px] font-medium text-[#D6B27C]">
                      <span>Explore Capabilities</span>
                      <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                    </div>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            /* Dedicated Application Showcase View */
            <div className="space-y-6">
              {/* App Header */}
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-white/10">
                <div className="flex items-center gap-4">
                  <div
                    className="w-14 h-14 rounded-2xl border border-white/15 flex items-center justify-center font-display font-extrabold text-lg text-[#0A0B0F] flex-shrink-0"
                    style={{ backgroundColor: activeApp.accentHex }}
                  >
                    {activeApp.shortCode}
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-xl sm:text-2xl font-display font-bold text-white">
                        {activeApp.name}
                      </h2>
                      <span className="text-[11px] font-mono px-2.5 py-0.5 rounded-md border border-[#D6B27C]/35 bg-[#D6B27C]/10 text-[#E6C798]">
                        Service Capability Showcase
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm text-[#9CA3B2] mt-1">
                      {activeApp.summary}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 flex-shrink-0">
                  <button
                    type="button"
                    onClick={() => onBookApp(activeApp)}
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#D6B27C] text-[#0A0B0F] text-xs font-bold uppercase tracking-wider hover:bg-[#E2C290] transition-colors"
                  >
                    <CalendarCheck2 className="w-4 h-4" />
                    <span>Book Slot</span>
                  </button>
                  <a
                    href={`https://www.instagram.com/${settings.instagramHandle || 'ur_harsha0'}/`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-3 rounded-xl border border-white/12 bg-[#161922] text-xs font-medium text-white hover:border-[#D6B27C]/50 transition-colors"
                  >
                    <Instagram className="w-3.5 h-3.5" />
                    <span>@{settings.instagramHandle || 'ur_harsha0'}</span>
                  </a>
                </div>
              </div>

              {/* Simulated Interactive Application Workspace + Deliverables */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Simulated Pipeline / Workspace Viewport */}
                <div className="lg:col-span-7 rounded-2xl border border-white/12 bg-[#090A0E] overflow-hidden">
                  <div className="flex items-center justify-between px-4 py-3 border-b border-white/10 bg-[#12141C]">
                    <div className="flex items-center gap-2 text-xs font-mono text-[#C9CDD6]">
                      {activeApp.workspaceMode === 'timeline' && <Film className="w-3.5 h-3.5 text-[#D6B27C]" />}
                      {activeApp.workspaceMode === 'nodes' && <Sliders className="w-3.5 h-3.5 text-[#D6B27C]" />}
                      {activeApp.workspaceMode === 'layers' && <Layers className="w-3.5 h-3.5 text-[#D6B27C]" />}
                      {activeApp.workspaceMode === 'compositor' && <Wand2 className="w-3.5 h-3.5 text-[#D6B27C]" />}
                      {activeApp.workspaceMode === 'sliders' && <ImageIcon className="w-3.5 h-3.5 text-[#D6B27C]" />}
                      <span>Simulated {activeApp.name} Pipeline</span>
                    </div>

                    <div className="inline-flex rounded-lg border border-white/10 bg-[#0C0D12] p-0.5 text-[11px]">
                      <button
                        type="button"
                        onClick={() => setPreviewPass('graded')}
                        className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                          previewPass === 'graded'
                            ? 'bg-[#D6B27C] text-[#0A0B0F] font-semibold'
                            : 'text-[#9CA3B2] hover:text-white'
                        }`}
                      >
                        Final Pass
                      </button>
                      <button
                        type="button"
                        onClick={() => setPreviewPass('raw')}
                        className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                          previewPass === 'raw'
                            ? 'bg-white/15 text-white font-semibold'
                            : 'text-[#9CA3B2] hover:text-white'
                        }`}
                      >
                        Raw Input
                      </button>
                    </div>
                  </div>

                  {/* Interactive Visual Frame Simulation */}
                  <div className="p-4 space-y-4">
                    <div
                      className={`relative h-48 sm:h-56 rounded-xl border border-white/10 overflow-hidden flex flex-col justify-between p-5 transition-all duration-300 ${
                        previewPass === 'graded'
                          ? 'bg-gradient-to-br from-[#231D16] via-[#12151E] to-[#0B0C10]'
                          : 'bg-gradient-to-br from-[#24262B] via-[#1C1E22] to-[#17181C]'
                      }`}
                    >
                      <div className="flex items-center justify-between text-[11px] font-mono text-[#C9CDD6]">
                        <span>
                          {previewPass === 'graded'
                            ? 'OUTPUT: DRISHYA CALIBRATED MASTER'
                            : 'INPUT: UNGRADED CAMERA LOG / RAW'}
                        </span>
                        <span className="text-[#D6B27C]">
                          {previewPass === 'graded' ? 'REC.709 • 4K' : 'LOG / FLAT'}
                        </span>
                      </div>

                      <div className="my-auto text-center space-y-1.5">
                        <p className="text-lg sm:text-xl font-display font-bold text-white">
                          {activeApp.name} Workflow Preview
                        </p>
                        <p className="text-xs text-[#9CA3B2] max-w-md mx-auto">
                          {previewPass === 'graded'
                            ? 'Demonstrating final contrast, sound balance, lighting separation, and finishing precision.'
                            : 'Flat source media before pacing cuts, retouching, color nodes, and compositing layers.'}
                        </p>
                      </div>

                      <div className="flex items-center justify-between text-[10px] font-mono text-[#8B92A4]">
                        <span>MODE: {activeApp.workspaceMode.toUpperCase()}</span>
                        <span>BY HARSHA</span>
                      </div>
                    </div>

                    {/* Track / Layer / Node Stack */}
                    <div className="space-y-2.5">
                      {activeApp.demoTracks.map((track) => (
                        <div
                          key={track.label}
                          className="rounded-xl border border-white/8 bg-[#12141C] px-3.5 py-2.5 space-y-1.5"
                        >
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="font-mono font-semibold text-white">
                              {track.label}
                            </span>
                            <span className="text-[11px] text-[#9CA3B2]">{track.spec}</span>
                          </div>
                          <div className="w-full h-1.5 rounded-full bg-white/5 overflow-hidden">
                            <div
                              className="h-full rounded-full transition-all duration-300"
                              style={{
                                width: previewPass === 'graded' ? track.activeWidth : '28%',
                                backgroundColor: activeApp.accentHex,
                              }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Right Column: Real Deliverables & Matching Published Portfolio */}
                <div className="lg:col-span-5 space-y-5">
                  <div className="rounded-2xl border border-white/10 bg-[#13151D] p-5 space-y-3.5">
                    <h3 className="text-sm font-display font-bold text-white uppercase tracking-wider">
                      Included Deliverables
                    </h3>
                    <ul className="space-y-2.5">
                      {activeApp.deliverables.map((item) => (
                        <li key={item} className="flex items-start gap-2.5 text-xs text-[#C9CDD6]">
                          <CheckCircle2 className="w-4 h-4 text-[#D6B27C] flex-shrink-0 mt-0.5" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Real Portfolio Matches (Zero Fake Samples) */}
                  <div className="rounded-2xl border border-white/10 bg-[#13151D] p-5 space-y-3.5">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-display font-bold text-white uppercase tracking-wider">
                        Published Studio Samples
                      </h3>
                      <span className="text-[11px] font-mono text-[#9CA3B2]">
                        {matchingRealWork.length} {matchingRealWork.length === 1 ? 'item' : 'items'}
                      </span>
                    </div>

                    {matchingRealWork.length > 0 ? (
                      <div className="space-y-2.5">
                        {matchingRealWork.slice(0, 3).map((item) => (
                          <div
                            key={item.id}
                            className="flex items-center justify-between gap-3 p-2.5 rounded-xl border border-white/8 bg-[#0C0D12]"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              {item.thumbnailUrl && isSafeHttpUrl(item.thumbnailUrl) ? (
                                <img
                                  src={item.thumbnailUrl}
                                  alt={item.title}
                                  className="w-12 h-9 rounded-lg object-cover flex-shrink-0"
                                />
                              ) : (
                                <div className="w-12 h-9 rounded-lg bg-[#181B24] flex items-center justify-center flex-shrink-0">
                                  <Play className="w-3.5 h-3.5 text-[#D6B27C]" />
                                </div>
                              )}
                              <div className="min-w-0">
                                <p className="text-xs font-semibold text-white truncate">{item.title}</p>
                                <p className="text-[11px] text-[#9CA3B2] truncate">{item.tagline}</p>
                              </div>
                            </div>
                            {item.instagramUrl && (
                              <a
                                href={item.instagramUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={`Watch ${item.title} on Instagram`}
                                className="p-1.5 rounded-lg border border-white/10 text-[#C9CDD6] hover:text-[#D6B27C]"
                              >
                                <ExternalLink className="w-3.5 h-3.5" />
                              </a>
                            )}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="rounded-xl border border-white/8 bg-[#0C0D12] p-4 text-xs text-[#9CA3B2] space-y-2">
                        <p>
                          No public samples are published under this category yet. Real completed client edits appear here once Harsha publishes them.
                        </p>
                        <a
                          href={`https://www.instagram.com/${settings.instagramHandle || 'ur_harsha0'}/`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-[#D6B27C] hover:underline font-medium"
                        >
                          <Instagram className="w-3.5 h-3.5" />
                          <span>Browse Reels on @{settings.instagramHandle || 'ur_harsha0'}</span>
                        </a>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
