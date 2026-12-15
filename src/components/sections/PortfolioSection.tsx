import React, { useEffect, useRef, useState } from 'react';
import {
  Play,
  Pause,
  X,
  Maximize2,
  Instagram,
  ExternalLink,
  Film,
  Volume2,
  VolumeX,
  CalendarCheck2,
} from 'lucide-react';
import { useStudio } from '../../context/StudioContext.tsx';
import type { PortfolioCategory, PortfolioItem } from '../../types/index.ts';
import {
  DRISHYA_INSTAGRAM_PROFILE_URL,
  isSafeHttpUrl,
  normalizeInstagramLink,
  parseInstagramUrl,
  parseMediaSource,
} from '../../utils/media.ts';
import { BeforeAfterSlider } from './BeforeAfterSlider.tsx';

interface PortfolioSectionProps {
  onBookClick?: () => void;
}

export const PortfolioSection: React.FC<PortfolioSectionProps> = ({ onBookClick }) => {
  const { portfolio, settings } = useStudio();
  const visibleItems = portfolio
    .filter((item) => item.isVisible)
    .sort((a, b) => a.order - b.order);

  const [activeCategory, setActiveCategory] = useState<PortfolioCategory>('all');
  const [activeVideoModal, setActiveVideoModal] = useState<PortfolioItem | null>(null);
  const [activeImageLightbox, setActiveImageLightbox] = useState<PortfolioItem | null>(null);
  const [playerMode, setPlayerMode] = useState<'native' | 'instagram'>('native');
  const [failedThumbs, setFailedThumbs] = useState<Record<string, boolean>>({});
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActiveVideoModal(null);
        setActiveImageLightbox(null);
      }
    };
    if (activeVideoModal || activeImageLightbox) {
      window.addEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'hidden';
    }
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = '';
    };
  }, [activeVideoModal, activeImageLightbox]);

  const allCategories: { label: string; key: PortfolioCategory }[] = [
    { label: 'All Work', key: 'all' },
    { label: 'Video Edits', key: 'videos' },
    { label: 'Posters & Key Art', key: 'posters' },
    { label: 'Photo & Color Grades', key: 'photo_edits' },
  ];

  const availableCategories = allCategories.filter(
    (cat) => cat.key === 'all' || visibleItems.some((item) => item.category === cat.key)
  );

  const filteredItems = visibleItems.filter(
    (item) => activeCategory === 'all' || item.category === activeCategory
  );

  const profileInstagramUrl = settings.instagramHandle
    ? `https://www.instagram.com/${settings.instagramHandle}/`
    : DRISHYA_INSTAGRAM_PROFILE_URL;

  const openVideoModal = (item: PortfolioItem) => {
    const parsed = parseMediaSource(item.mediaUrl, item.mediaSourceType);
    setPlayerMode(parsed.kind === 'instagram' ? 'instagram' : 'native');
    setIsPlaying(false);
    setIsMuted(false);
    setActiveVideoModal(item);
  };

  const togglePlayPause = () => {
    const el = videoRef.current;
    if (!el) return;
    if (el.paused) {
      el.play().catch(() => {});
    } else {
      el.pause();
    }
  };

  const toggleMute = () => {
    const el = videoRef.current;
    if (!el) return;
    el.muted = !el.muted;
    setIsMuted(el.muted);
  };

  const requestFullscreen = () => {
    const el = videoRef.current;
    if (!el) return;
    if (el.requestFullscreen) {
      el.requestFullscreen().catch(() => {});
    }
  };

  const renderThumbnail = (item: PortfolioItem) => {
    const parsed = parseMediaSource(item.mediaUrl, item.mediaSourceType);
    const resolvedThumb =
      item.thumbnailUrl && isSafeHttpUrl(item.thumbnailUrl)
        ? item.thumbnailUrl
        : parsed.autoThumbnailUrl || '';
    const hasValidThumb = Boolean(resolvedThumb) && !failedThumbs[item.id];

    if (hasValidThumb) {
      return (
        <img
          src={resolvedThumb}
          alt={item.title}
          loading="lazy"
          decoding="async"
          onError={() => setFailedThumbs((prev) => ({ ...prev, [item.id]: true }))}
          className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:transform-none"
        />
      );
    }

    return (
      <div className="w-full h-full flex flex-col items-center justify-center bg-[#0B0C10] border border-white/5 text-[#9CA3B2] gap-2 px-4 text-center">
        <Film className="w-7 h-7 text-[#D6B27C]/80" />
        <span className="text-[11px] font-medium text-white/75 line-clamp-1">{item.title}</span>
      </div>
    );
  };

  return (
    <section
      id="portfolio"
      className="py-16 lg:py-24 relative scroll-mt-20 border-t border-white/8 bg-[#08090D]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between mb-10 gap-6">
          <div>
            <p className="text-xs font-mono uppercase tracking-[0.2em] text-[#D6B27C] mb-2">
              Studio Archive
            </p>
            <h2 className="text-3xl sm:text-5xl font-display font-bold text-white tracking-tight">
              My Work
            </h2>
            <p className="mt-2.5 text-xs sm:text-sm text-[#9CA3B2] max-w-xl leading-relaxed">
              Verified video edits, Reels, color grading, VFX, posters, and photo retouches directed by Harsha.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {visibleItems.length > 0 && availableCategories.length > 2 && (
              <div
                role="tablist"
                aria-label="Portfolio categories"
                className="flex flex-wrap gap-1.5 p-1 rounded-xl border border-white/10 bg-[#101219]"
              >
                {availableCategories.map((cat) => (
                  <button
                    key={cat.key}
                    type="button"
                    role="tab"
                    aria-selected={activeCategory === cat.key}
                    onClick={() => setActiveCategory(cat.key)}
                    className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors ${
                      activeCategory === cat.key
                        ? 'bg-[#D6B27C] text-[#0A0B0F]'
                        : 'text-[#9CA3B2] hover:text-white hover:bg-white/5'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
            )}

            <a
              href={profileInstagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-white/10 bg-[#101219] text-xs font-medium text-[#F2F4FF] hover:border-[#D6B27C]/50 hover:text-[#D6B27C] transition-colors"
            >
              <Instagram className="w-3.5 h-3.5 text-[#D6B27C]" />
              <span>@{settings.instagramHandle || 'ur_harsha0'}</span>
            </a>
          </div>
        </div>

        {/* Real Portfolio Grid OR Clean, Honest Empty State */}
        {visibleItems.length === 0 ? (
          <div
            data-testid="my-work-empty-state"
            className="rounded-3xl border border-white/10 bg-[#101219] px-6 py-14 sm:py-16 text-center max-w-3xl mx-auto space-y-5"
          >
            <div className="w-14 h-14 mx-auto rounded-2xl border border-[#D6B27C]/30 bg-[#171512] text-[#D6B27C] flex items-center justify-center">
              <Film className="w-6 h-6" />
            </div>
            <div className="space-y-2 max-w-md mx-auto">
              <h3 className="text-xl font-display font-bold text-white">
                Studio Showcase Updating Soon
              </h3>
              <p className="text-xs sm:text-sm text-[#9CA3B2] leading-relaxed">
                No portfolio items are published here yet. Real edited videos, Reels, color grades, and poster projects appear automatically once published by Harsha.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <a
                href={profileInstagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-white/15 bg-[#161922] hover:border-[#D6B27C]/50 text-xs font-semibold text-white transition-colors"
              >
                <Instagram className="w-4 h-4 text-[#D6B27C]" />
                <span>View Reels on @{settings.instagramHandle || 'ur_harsha0'}</span>
              </a>
              {onBookClick && (
                <button
                  type="button"
                  onClick={onBookClick}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#D6B27C] hover:bg-[#E2C290] text-[#0A0B0F] text-xs font-bold uppercase tracking-wider transition-colors"
                >
                  <CalendarCheck2 className="w-4 h-4" />
                  <span>Book Slot</span>
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredItems.map((item) => {
              const instagramLink = normalizeInstagramLink(
                item.instagramUrl || (parseInstagramUrl(item.mediaUrl) ? item.mediaUrl : '')
              );
              const isVideo = item.type === 'video';

              return (
                <article
                  key={item.id}
                  className="group flex flex-col justify-between rounded-2xl border border-white/10 bg-[#101219] overflow-hidden transition-colors duration-300 hover:border-[#D6B27C]/45"
                >
                  {/* Media Frame */}
                  <div className="relative bg-black aspect-[16/10] overflow-hidden">
                    {item.type === 'before_after' && item.beforeUrl && item.afterUrl ? (
                      <BeforeAfterSlider
                        beforeUrl={item.beforeUrl}
                        afterUrl={item.afterUrl}
                        className="w-full h-full"
                      />
                    ) : (
                      <>
                        {renderThumbnail(item)}

                        <div className="absolute inset-0 bg-gradient-to-t from-[#08090D]/80 via-[#08090D]/15 to-transparent pointer-events-none" />

                        <button
                          type="button"
                          onClick={() =>
                            isVideo ? openVideoModal(item) : setActiveImageLightbox(item)
                          }
                          aria-label={
                            isVideo ? `Play video: ${item.title}` : `View full work: ${item.title}`
                          }
                          className="absolute inset-0 flex items-center justify-center focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D6B27C]"
                        >
                          {isVideo ? (
                            <span className="w-12 h-12 rounded-full bg-[#08090D]/85 border border-white/25 flex items-center justify-center text-white group-hover:border-[#D6B27C] group-hover:text-[#D6B27C] group-hover:scale-105 transition-all duration-200 motion-reduce:transform-none shadow-lg">
                              <Play className="w-5 h-5 fill-current ml-0.5" />
                            </span>
                          ) : (
                            <span className="w-10 h-10 rounded-full bg-[#08090D]/80 border border-white/20 flex items-center justify-center text-white opacity-85 group-hover:opacity-100 group-hover:border-[#D6B27C] group-hover:text-[#D6B27C] transition-all">
                              <Maximize2 className="w-4 h-4" />
                            </span>
                          )}
                        </button>

                        {item.duration && (
                          <span className="absolute bottom-2.5 right-2.5 px-2 py-0.5 rounded bg-[#08090D]/85 border border-white/10 text-[11px] font-mono tabular-nums text-white/90 pointer-events-none">
                            {item.duration}
                          </span>
                        )}
                      </>
                    )}
                  </div>

                  {/* Card Metadata & Instagram Action */}
                  <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <span className="text-[11px] font-mono uppercase tracking-wider text-[#D6B27C]">
                          {item.type === 'before_after'
                            ? 'Color Grade'
                            : item.category === 'posters'
                            ? 'Poster Design'
                            : item.category === 'photo_edits'
                            ? 'Photo & Color'
                            : item.aspectRatio === '9:16'
                            ? 'Reel / Short'
                            : 'Video Edit'}
                        </span>
                      </div>

                      <h3 className="text-base font-display font-bold text-white leading-snug group-hover:text-[#D6B27C] transition-colors">
                        {item.title}
                      </h3>

                      {item.tagline && (
                        <p className="mt-1.5 text-xs text-[#9CA3B2] line-clamp-2 leading-relaxed">
                          {item.tagline}
                        </p>
                      )}
                    </div>

                    <div className="pt-3 border-t border-white/10 flex items-center justify-between gap-3 text-xs">
                      {isVideo ? (
                        <button
                          type="button"
                          onClick={() => openVideoModal(item)}
                          className="inline-flex items-center gap-1.5 font-semibold text-white hover:text-[#D6B27C] transition-colors"
                        >
                          <Play className="w-3.5 h-3.5" />
                          <span>Play Video</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setActiveImageLightbox(item)}
                          className="inline-flex items-center gap-1.5 font-semibold text-white hover:text-[#D6B27C] transition-colors"
                        >
                          <Maximize2 className="w-3.5 h-3.5" />
                          <span>Preview</span>
                        </button>
                      )}

                      {instagramLink && (
                        <a
                          href={instagramLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Watch ${item.title} on Instagram`}
                          className="inline-flex items-center gap-1.5 text-[#9CA3B2] hover:text-[#D6B27C] transition-colors"
                        >
                          <Instagram className="w-3.5 h-3.5" />
                          <span>Watch on Instagram</span>
                        </a>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Responsive Video & Instagram Player Modal */}
      {activeVideoModal && (() => {
        const parsed = parseMediaSource(activeVideoModal.mediaUrl, activeVideoModal.mediaSourceType);
        const igFromLink = activeVideoModal.instagramUrl
          ? parseInstagramUrl(activeVideoModal.instagramUrl)
          : null;
        const igFromMedia = parseInstagramUrl(activeVideoModal.mediaUrl);
        const instagramInfo = igFromLink || igFromMedia;
        const instagramCanonicalUrl = normalizeInstagramLink(
          activeVideoModal.instagramUrl || (instagramInfo ? instagramInfo.canonicalUrl : '')
        );

        const canShowNativeVideo =
          parsed.kind === 'video' || parsed.kind === 'youtube' || parsed.kind === 'vimeo' || parsed.kind === 'iframe';
        const showInstagramEmbed =
          Boolean(instagramInfo) && (playerMode === 'instagram' || !canShowNativeVideo);
        const isVertical =
          showInstagramEmbed || activeVideoModal.aspectRatio === '9:16' || parsed.isVertical;

        return (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-md p-4 sm:p-6"
            onClick={(e) => {
              if (e.target === e.currentTarget) setActiveVideoModal(null);
            }}
            role="dialog"
            aria-modal="true"
            aria-labelledby="video-modal-title"
          >
            <div
              className={`relative w-full ${
                isVertical ? 'max-w-md' : 'max-w-4xl'
              } rounded-2xl overflow-hidden border border-white/15 bg-[#101219] shadow-2xl flex flex-col max-h-[92vh]`}
            >
              {/* Modal Top Bar */}
              <div className="flex items-start justify-between gap-4 px-5 py-4 bg-[#08090D] border-b border-white/10">
                <div className="min-w-0">
                  <h4 id="video-modal-title" className="text-sm sm:text-base font-display font-bold text-white truncate">
                    {activeVideoModal.title}
                  </h4>
                  {activeVideoModal.tagline && (
                    <p className="text-xs text-[#9CA3B2] mt-0.5 line-clamp-1">
                      {activeVideoModal.tagline}
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setActiveVideoModal(null)}
                  aria-label="Close video player"
                  className="p-1.5 rounded-lg border border-white/10 text-[#9CA3B2] hover:text-white hover:border-white/25 transition-colors flex-shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Video Playback Surface */}
              <div className="bg-black flex items-center justify-center overflow-hidden">
                {showInstagramEmbed && instagramInfo ? (
                  <div className="w-full h-[540px] max-h-[68vh] bg-[#08090D] flex items-center justify-center">
                    <iframe
                      src={instagramInfo.embedUrl}
                      title={`${activeVideoModal.title} Instagram Embed`}
                      className="w-full h-full border-0"
                      allow="encrypted-media"
                      allowFullScreen
                      loading="lazy"
                    />
                  </div>
                ) : parsed.kind === 'video' ? (
                  <div className={`relative w-full ${isVertical ? 'aspect-[9/16] max-h-[68vh]' : 'aspect-video'}`}>
                    <video
                      ref={videoRef}
                      src={parsed.src}
                      poster={
                        activeVideoModal.thumbnailUrl && isSafeHttpUrl(activeVideoModal.thumbnailUrl)
                          ? activeVideoModal.thumbnailUrl
                          : undefined
                      }
                      controls
                      playsInline
                      preload="metadata"
                      onPlay={() => setIsPlaying(true)}
                      onPause={() => setIsPlaying(false)}
                      onEnded={() => setIsPlaying(false)}
                      onVolumeChange={(e) => setIsMuted(e.currentTarget.muted)}
                      className="w-full h-full object-contain bg-black"
                    />
                  </div>
                ) : parsed.embedUrl ? (
                  <div className={`w-full ${isVertical ? 'aspect-[9/16] max-h-[68vh]' : 'aspect-video'}`}>
                    <iframe
                      src={parsed.embedUrl}
                      title={activeVideoModal.title}
                      className="w-full h-full border-0"
                      allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                      allowFullScreen
                    />
                  </div>
                ) : (
                  <div className="p-10 text-center space-y-4">
                    <p className="text-xs text-[#9CA3B2]">
                      This video opens externally from its source host.
                    </p>
                    {parsed.src && (
                      <a
                        href={parsed.src}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#D6B27C] text-[#0A0B0F] text-xs font-bold"
                      >
                        <span>Open Video Link</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>
                )}
              </div>

              {/* Modal Footer Controls & Instagram Bar */}
              <div className="px-5 py-3.5 bg-[#08090D] border-t border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2">
                  {parsed.kind === 'video' && !showInstagramEmbed && (
                    <>
                      <button
                        type="button"
                        onClick={togglePlayPause}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/10 bg-[#101219] text-white hover:border-[#D6B27C]/50 transition-colors"
                      >
                        {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                        <span>{isPlaying ? 'Pause' : 'Play'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={toggleMute}
                        aria-label={isMuted ? 'Unmute video' : 'Mute video'}
                        className="p-1.5 rounded-lg border border-white/10 bg-[#101219] text-[#9CA3B2] hover:text-white transition-colors"
                      >
                        {isMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                      </button>
                      <button
                        type="button"
                        onClick={requestFullscreen}
                        aria-label="Fullscreen video"
                        className="p-1.5 rounded-lg border border-white/10 bg-[#101219] text-[#9CA3B2] hover:text-white transition-colors"
                      >
                        <Maximize2 className="w-3.5 h-3.5" />
                      </button>
                    </>
                  )}

                  {canShowNativeVideo && instagramInfo && (
                    <button
                      type="button"
                      onClick={() =>
                        setPlayerMode((prev) => (prev === 'native' ? 'instagram' : 'native'))
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/10 bg-[#101219] text-[#9CA3B2] hover:text-white transition-colors"
                    >
                      <span>{playerMode === 'native' ? 'Switch to IG Embed' : 'Use Website Player'}</span>
                    </button>
                  )}
                </div>

                {instagramCanonicalUrl && (
                  <a
                    href={instagramCanonicalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D6B27C]/35 bg-[#D6B27C]/10 text-[#D6B27C] hover:bg-[#D6B27C]/20 font-semibold transition-colors ml-auto"
                  >
                    <Instagram className="w-3.5 h-3.5" />
                    <span>Watch on Instagram</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            </div>
          </div>
        );
      })()}

      {/* Image Lightbox Modal */}
      {activeImageLightbox && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-md p-4 sm:p-6"
          onClick={(e) => {
            if (e.target === e.currentTarget) setActiveImageLightbox(null);
          }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="lightbox-modal-title"
        >
          <div className="relative max-w-3xl w-full max-h-[90vh] flex flex-col rounded-2xl overflow-hidden border border-white/15 bg-[#101219] shadow-2xl">
            <div className="flex items-center justify-between p-4 bg-[#08090D] border-b border-white/10">
              <h4 id="lightbox-modal-title" className="text-sm font-bold text-white">
                {activeImageLightbox.title}
              </h4>
              <button
                type="button"
                onClick={() => setActiveImageLightbox(null)}
                aria-label="Close photo preview"
                className="p-1.5 rounded-lg text-[#9CA3B2] hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-3 flex items-center justify-center overflow-auto bg-[#08090D]">
              <img
                src={activeImageLightbox.mediaUrl || activeImageLightbox.thumbnailUrl}
                alt={activeImageLightbox.title}
                className="max-h-[75vh] w-auto object-contain rounded-xl"
              />
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
