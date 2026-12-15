import React, { useEffect, useMemo, useState } from 'react';
import {
  CalendarCheck2,
  Clock,
  CheckCircle2,
  CreditCard,
  Copy,
  Check,
  Instagram,
  Mail,
  MessageCircle,
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  QrCode,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useStudio } from '../../context/StudioContext.tsx';
import { STUDIO_APPS } from '../../data/studioApps.ts';
import type { Booking } from '../../types/index.ts';
import {
  buildBookingSummaryText,
  buildWhatsAppShareUrl,
  calculateAdvanceSplit,
  isPastIsoDate,
  isSlotReservedOnDate,
  normalizeWhatsappNumber,
  validateBookingInput,
} from '../../utils/booking.ts';

export interface BookingPrefill {
  serviceId: string;
  serviceTitle: string;
  appName?: string;
}

interface BookingSectionProps {
  prefill?: BookingPrefill | null;
}

const DEFAULT_BOOKABLE_OPTIONS: BookingPrefill[] = [
  {
    serviceId: 'video_editing',
    serviceTitle: 'Cinematic Video Editing',
    appName: 'DaVinci Resolve / Premiere Pro',
  },
  {
    serviceId: 'poster_photo_editing',
    serviceTitle: 'Poster & Photo Editing',
    appName: 'Adobe Photoshop / Lightroom',
  },
  {
    serviceId: 'capcut',
    serviceTitle: 'Reels & Short-Form Video Editing',
    appName: 'CapCut',
  },
  {
    serviceId: 'after_effects',
    serviceTitle: 'Motion Graphics & VFX Compositing',
    appName: 'Adobe After Effects',
  },
  {
    serviceId: 'thumbnail_creation',
    serviceTitle: 'YouTube Thumbnail Design',
    appName: 'Thumbnail Creation',
  },
  {
    serviceId: 'color_grading',
    serviceTitle: 'Dedicated Cinema Color Grading',
    appName: 'Color Grading',
  },
];

const PREFERRED_WINDOW_OPTIONS = [
  'Morning (10:00 AM – 1:00 PM IST)',
  'Afternoon (2:00 PM – 5:00 PM IST)',
  'Evening (6:00 PM – 9:00 PM IST)',
  'Flexible / Async Brief',
];

function getTomorrowIsoDate(): string {
  const d = new Date(Date.now() + 86400000);
  return d.toISOString().split('T')[0];
}

export const BookingSection: React.FC<BookingSectionProps> = ({ prefill }) => {
  const {
    studioConfig,
    settings,
    services,
    availableSlots,
    slotReservations,
    submitBooking,
    submitBookingPaymentReference,
  } = useStudio();

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [selectedServiceId, setSelectedServiceId] = useState<string>('video_editing');
  const [selectedServiceTitle, setSelectedServiceTitle] = useState<string>('Cinematic Video Editing');
  const [selectedAppName, setSelectedAppName] = useState<string>('DaVinci Resolve / Premiere Pro');

  const [preferredDate, setPreferredDate] = useState<string>(() => getTomorrowIsoDate());
  const [preferredSlot, setPreferredSlot] = useState<string>('');
  const [customSlotNote, setCustomSlotNote] = useState<string>('');

  const [clientName, setClientName] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [clientInstagram, setClientInstagram] = useState('');
  const [projectDetails, setProjectDetails] = useState('');
  const [referenceLink, setReferenceLink] = useState('');
  const [paymentReference, setPaymentReference] = useState('');

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmedBooking, setConfirmedBooking] = useState<Booking | null>(null);
  const [postUtrInput, setPostUtrInput] = useState('');
  const [postUtrSubmitting, setPostUtrSubmitting] = useState(false);
  const [postUtrMessage, setPostUtrMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [copiedUpi, setCopiedUpi] = useState(false);

  // Sync prefill from Virtual Desktop / Virtual Mobile / Services cards
  useEffect(() => {
    if (!prefill) return;
    setSelectedServiceId(prefill.serviceId);
    setSelectedServiceTitle(prefill.serviceTitle);
    setSelectedAppName(prefill.appName || '');
    setConfirmedBooking(null);
    setPostUtrMessage(null);
    setPostUtrInput('');
    setErrors({});
    setStep(1);
  }, [prefill]);

  // Combine default services with all studio apps for selection
  const allServiceOptions = useMemo<BookingPrefill[]>(() => {
    const merged = [...DEFAULT_BOOKABLE_OPTIONS];
    for (const app of STUDIO_APPS) {
      if (!merged.some((m) => m.serviceId === app.id)) {
        merged.push({
          serviceId: app.id,
          serviceTitle: app.bookingServiceTitle,
          appName: app.name,
        });
      }
    }
    for (const svc of services) {
      if (svc.isActive && !merged.some((m) => m.serviceId === svc.id)) {
        merged.push({
          serviceId: svc.id,
          serviceTitle: svc.title,
          appName: svc.appName,
        });
      }
    }
    return merged;
  }, [services]);

  // Look up real configured pricing from services collection or studioConfig.serviceRates
  const configuredRate = useMemo(() => {
    const fromServices = services.find((s) => s.isActive && s.id === selectedServiceId);
    if (fromServices && fromServices.priceInr && fromServices.priceInr > 0) {
      return {
        id: fromServices.id,
        title: fromServices.title,
        priceInr: fromServices.priceInr,
        turnaround: fromServices.turnaround || '',
      };
    }

    const exact = studioConfig.serviceRates.find((r) => r.id === selectedServiceId);
    if (exact && exact.priceInr && exact.priceInr > 0) return exact;

    const appDef = STUDIO_APPS.find((a) => a.id === selectedServiceId);
    if (appDef) {
      const catService = services.find((s) => s.isActive && s.id === appDef.bookingServiceKey);
      if (catService && catService.priceInr && catService.priceInr > 0) {
        return {
          id: catService.id,
          title: catService.title,
          priceInr: catService.priceInr,
          turnaround: catService.turnaround || '',
        };
      }
      const catMatch = studioConfig.serviceRates.find((r) => r.id === appDef.bookingServiceKey);
      if (catMatch && catMatch.priceInr && catMatch.priceInr > 0) return catMatch;
    }
    return exact || null;
  }, [services, studioConfig.serviceRates, selectedServiceId]);

  const activeSlotLabels = useMemo(() => {
    const fromCollection = availableSlots.filter((s) => s.isActive).map((s) => s.label);
    return fromCollection.length > 0 ? fromCollection : studioConfig.availableSlots;
  }, [availableSlots, studioConfig.availableSlots]);

  const advanceSplit = calculateAdvanceSplit(configuredRate?.priceInr ?? null);
  const hasRealSlots = activeSlotLabels.length > 0;
  const firstOpenRealSlot = useMemo(() => {
    if (!hasRealSlots) return '';
    return activeSlotLabels.find((slot) => !isSlotReservedOnDate(slotReservations, preferredDate, slot)) || '';
  }, [hasRealSlots, activeSlotLabels, slotReservations, preferredDate]);

  const effectiveSlot = hasRealSlots
    ? preferredSlot || firstOpenRealSlot
    : customSlotNote.trim() || preferredSlot;

  const hasPaymentQrOrUpi = Boolean(studioConfig.paymentQrDataUrl || studioConfig.upiId.trim());
  const configuredWhatsapp = normalizeWhatsappNumber(studioConfig.whatsappNumber);

  const handleSelectOption = (opt: BookingPrefill) => {
    setSelectedServiceId(opt.serviceId);
    setSelectedServiceTitle(opt.serviceTitle);
    setSelectedAppName(opt.appName || '');
  };

  const handleNextStep = () => {
    setErrors({});
    if (step === 1) {
      if (!selectedServiceId || !selectedServiceTitle) {
        setErrors({ service: 'Please choose a creative service first.' });
        return;
      }
      setStep(2);
      return;
    }

    if (step === 2) {
      const nextErrors: Record<string, string> = {};
      if (!preferredDate) {
        nextErrors.preferredDate = 'Please select a preferred date.';
      } else if (isPastIsoDate(preferredDate)) {
        nextErrors.preferredDate = 'Please select today or a future date.';
      }
      if (!effectiveSlot.trim()) {
        nextErrors.preferredSlot = hasRealSlots
          ? 'All slots for this date are reserved or unavailable. Pick another date.'
          : 'Please pick a preferred time window or enter your preferred time.';
      } else if (isSlotReservedOnDate(slotReservations, preferredDate, effectiveSlot)) {
        nextErrors.preferredSlot = 'This slot is already reserved for the selected date. Choose another slot.';
      }
      if (Object.keys(nextErrors).length > 0) {
        setErrors(nextErrors);
        return;
      }
      setStep(3);
      return;
    }

    if (step === 3) {
      const check = validateBookingInput({
        serviceId: selectedServiceId,
        serviceTitle: selectedServiceTitle,
        clientName,
        clientEmail,
        clientPhone,
        clientInstagram,
        preferredDate,
        preferredSlot: effectiveSlot,
        projectDetails,
        referenceLink,
      });
      if (!check.isValid) {
        setErrors(check.errors);
        return;
      }
      setStep(4);
    }
  };

  const handleConfirmBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (step !== 4 || isSubmitting) return;

    const check = validateBookingInput({
      serviceId: selectedServiceId,
      serviceTitle: selectedServiceTitle,
      clientName,
      clientEmail,
      clientPhone,
      clientInstagram,
      preferredDate,
      preferredSlot: effectiveSlot,
      projectDetails,
      referenceLink,
      paymentReference,
    });

    if (!check.isValid) {
      setErrors(check.errors);
      return;
    }

    setErrors({});
    setIsSubmitting(true);

    try {
      const res = await submitBooking({
        serviceId: selectedServiceId,
        serviceTitle: selectedServiceTitle,
        appName: selectedAppName || undefined,
        clientName: clientName.trim(),
        clientEmail: clientEmail.trim(),
        clientPhone: clientPhone.trim() || undefined,
        clientInstagram: clientInstagram.trim() || undefined,
        preferredDate,
        preferredSlot: effectiveSlot.trim(),
        projectDetails: projectDetails.trim(),
        referenceLink: referenceLink.trim() || undefined,
        totalPriceInr: advanceSplit.totalPriceInr,
        paymentReference: paymentReference.trim() || undefined,
      });

      if (!res.success || !res.booking) {
        setErrors({ form: res.error || 'Could not submit your booking. Please try again.' });
        return;
      }

      setConfirmedBooking(res.booking);
    } finally {
      setIsSubmitting(false);
    }
  };

  const copyText = async (value: string, target: 'summary' | 'upi') => {
    try {
      await navigator.clipboard.writeText(value);
      if (target === 'summary') {
        setCopiedSummary(true);
        setTimeout(() => setCopiedSummary(false), 2500);
      } else {
        setCopiedUpi(true);
        setTimeout(() => setCopiedUpi(false), 2500);
      }
    } catch {}
  };

  const resetForm = () => {
    setConfirmedBooking(null);
    setStep(1);
    setPaymentReference('');
    setProjectDetails('');
    setReferenceLink('');
    setErrors({});
  };

  return (
    <section
      id="booking"
      className="py-20 lg:py-28 relative scroll-mt-20 border-t border-white/8 bg-[#0A0B10]"
    >
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="text-center max-w-2xl mx-auto mb-12">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md border border-[#D6B27C]/30 bg-[#141210] text-xs font-mono uppercase tracking-wider text-[#D6B27C] mb-4">
            <CalendarCheck2 className="w-3.5 h-3.5" />
            <span>Studio Booking & 50% Advance</span>
          </div>
          <h2 className="text-3xl sm:text-5xl font-display font-bold text-white tracking-tight">
            Reserve Your Studio Session
          </h2>
          <p className="mt-3 text-xs sm:text-sm text-[#9CA3B2] leading-relaxed">
            Choose your creative service or editing software workflow, request your preferred date and slot, and submit your 50% advance reservation for manual verification by Harsha.
          </p>
        </div>

        {/* Main Booking Card */}
        <div className="rounded-3xl border border-white/10 bg-[#101219] p-6 sm:p-10 shadow-2xl">
          {confirmedBooking ? (
            /* Confirmation View */
            <div className="space-y-6" data-testid="booking-confirmation">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-white/10">
                <div className="flex items-center gap-3.5">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 border border-emerald-500/35 text-emerald-400 flex items-center justify-center flex-shrink-0">
                    <CheckCircle2 className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-[11px] font-mono uppercase tracking-wider text-[#D6B27C]">
                      Reference: {confirmedBooking.bookingRef}
                    </p>
                    <h3 className="text-xl font-display font-bold text-white">
                      Booking Submitted — {confirmedBooking.bookingStatus}
                    </h3>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-amber-400/30 bg-amber-500/10 text-xs font-mono text-amber-300 self-start sm:self-center">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>{confirmedBooking.paymentStatus}</span>
                </span>
              </div>

              {/* Real Booking Summary Details */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 rounded-2xl border border-white/10 bg-[#0A0B10] p-5 text-xs">
                <div className="space-y-2">
                  <div>
                    <span className="text-[#8B92A4] block">Service Selected</span>
                    <span className="text-white font-semibold">{confirmedBooking.serviceTitle}</span>
                  </div>
                  {confirmedBooking.appName && (
                    <div>
                      <span className="text-[#8B92A4] block">Studio App / Pipeline</span>
                      <span className="text-[#D6B27C] font-medium">{confirmedBooking.appName}</span>
                    </div>
                  )}
                  <div>
                    <span className="text-[#8B92A4] block">Preferred Schedule</span>
                    <span className="text-white font-medium">
                      {confirmedBooking.preferredDate} • {confirmedBooking.preferredSlot}
                    </span>
                  </div>
                </div>

                <div className="space-y-2">
                  <div>
                    <span className="text-[#8B92A4] block">Client</span>
                    <span className="text-white font-medium">
                      {confirmedBooking.clientName} ({confirmedBooking.clientEmail})
                    </span>
                  </div>
                  <div>
                    <span className="text-[#8B92A4] block">Pricing & 50% Advance</span>
                    {confirmedBooking.totalPriceInr ? (
                      <span className="text-white font-semibold">
                        Total ₹{confirmedBooking.totalPriceInr.toLocaleString('en-IN')} • 50% Advance ₹
                        {confirmedBooking.advanceAmountInr?.toLocaleString('en-IN')}
                      </span>
                    ) : (
                      <span className="text-[#C9CDD6]">Custom Quote (Harsha will confirm quote)</span>
                    )}
                  </div>
                  {confirmedBooking.paymentReference && (
                    <div>
                      <span className="text-[#8B92A4] block">Payment Reference / UTR</span>
                      <span className="font-mono text-emerald-300">
                        {confirmedBooking.paymentReference}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              <div className="rounded-2xl border border-white/10 bg-[#141720] p-4 text-xs text-[#C9CDD6] leading-relaxed">
                <p>
                  <strong className="text-white">Next step:</strong> Harsha manually verifies every advance transaction and slot before moving your booking from <span className="text-amber-300 font-mono">Pending Verification</span> to <span className="text-emerald-300 font-mono">Confirmed</span>. Share your footage or raw files anytime via the channels below.
                </p>
              </div>

              {/* Optional Post-Booking UTR Proof Submission */}
              {!confirmedBooking.paymentReference && (
                <div className="rounded-2xl border border-[#D6B27C]/30 bg-[#151310] p-4 space-y-3">
                  <div className="text-xs font-semibold text-[#D6B27C]">
                    Already transferred the 50% advance? Submit your UTR / Transaction ID
                  </div>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={postUtrInput}
                      onChange={(e) => setPostUtrInput(e.target.value)}
                      placeholder="Enter 12-digit UTR / UPI reference"
                      className="flex-1 rounded-xl border border-white/12 bg-[#0A0B10] px-3.5 py-2 text-xs font-mono text-white placeholder-white/25 focus:border-[#D6B27C] focus:outline-none"
                    />
                    <button
                      type="button"
                      disabled={postUtrSubmitting}
                      onClick={async () => {
                        setPostUtrMessage(null);
                        setPostUtrSubmitting(true);
                        try {
                          const res = await submitBookingPaymentReference({
                            bookingId: confirmedBooking.id,
                            bookingRef: confirmedBooking.bookingRef,
                            paymentRecordId: confirmedBooking.paymentRecordId,
                            submittedUtr: postUtrInput,
                          });
                          if (!res.success || !res.verification) {
                            setPostUtrMessage({
                              type: 'err',
                              text: res.error || 'Could not submit UTR.',
                            });
                            return;
                          }
                          setConfirmedBooking((prev) =>
                            prev
                              ? {
                                  ...prev,
                                  paymentReference: res.verification!.submittedUtr,
                                  paymentStatus: 'Pending Verification',
                                }
                              : prev
                          );
                          setPostUtrMessage({
                            type: 'ok',
                            text: 'UTR submitted. Status remains Pending Verification until Harsha confirms receipt.',
                          });
                          setPostUtrInput('');
                        } finally {
                          setPostUtrSubmitting(false);
                        }
                      }}
                      className="px-4 py-2 rounded-xl bg-[#D6B27C] hover:bg-[#E2C290] disabled:opacity-50 text-[#0A0B0F] text-xs font-bold whitespace-nowrap"
                    >
                      {postUtrSubmitting ? 'Submitting...' : 'Submit UTR Proof'}
                    </button>
                  </div>
                  {postUtrMessage && (
                    <p
                      className={`text-[11px] ${
                        postUtrMessage.type === 'ok' ? 'text-emerald-300' : 'text-red-400'
                      }`}
                    >
                      {postUtrMessage.text}
                    </p>
                  )}
                </div>
              )}

              {/* Action Channels: WhatsApp (if configured), Instagram, Email, Copy Summary */}
              {(() => {
                const summary = buildBookingSummaryText(confirmedBooking);
                const waUrl = buildWhatsAppShareUrl(studioConfig.whatsappNumber, summary);
                const mailHref = `mailto:${settings.contactEmail}?subject=${encodeURIComponent(
                  `Drishya Studio Booking (${confirmedBooking.bookingRef}) - ${confirmedBooking.serviceTitle}`
                )}&body=${encodeURIComponent(summary)}`;
                const igHref = `https://www.instagram.com/${settings.instagramHandle || 'ur_harsha0'}/`;

                return (
                  <div className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {waUrl ? (
                        <a
                          href={waUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-colors"
                        >
                          <MessageCircle className="w-4 h-4" />
                          <span>Send Brief on WhatsApp</span>
                        </a>
                      ) : (
                        <button
                          type="button"
                          onClick={() => copyText(summary, 'summary')}
                          className="flex items-center justify-center gap-2 py-3 px-4 rounded-xl border border-white/15 bg-[#181B24] hover:border-[#D6B27C]/50 text-white text-xs font-semibold transition-colors"
                        >
                          {copiedSummary ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4 text-[#D6B27C]" />}
                          <span>{copiedSummary ? 'Summary Copied' : 'Copy Booking Summary'}</span>
                        </button>
                      )}

                      <a
                        href={igHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center justify-center gap-2 py-3 px-4 rounded-xl border border-white/15 bg-[#181B24] hover:border-[#D6B27C]/50 text-white text-xs font-semibold transition-colors"
                      >
                        <Instagram className="w-4 h-4 text-[#D6B27C]" />
                        <span>DM @{settings.instagramHandle || 'ur_harsha0'}</span>
                      </a>

                      <a
                        href={mailHref}
                        className="flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#D6B27C] hover:bg-[#E2C290] text-[#0A0B0F] text-xs font-bold transition-colors"
                      >
                        <Mail className="w-4 h-4" />
                        <span>Send via Email</span>
                      </a>
                    </div>

                    {waUrl && (
                      <div className="flex justify-center">
                        <button
                          type="button"
                          onClick={() => copyText(summary, 'summary')}
                          className="inline-flex items-center gap-1.5 text-xs text-[#9CA3B2] hover:text-white transition-colors py-1"
                        >
                          {copiedSummary ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                          <span>{copiedSummary ? 'Booking summary copied to clipboard' : 'Copy booking summary text'}</span>
                        </button>
                      </div>
                    )}
                  </div>
                );
              })()}

              <div className="pt-4 border-t border-white/10 text-center">
                <button
                  type="button"
                  onClick={resetForm}
                  className="text-xs font-semibold text-[#C9CDD6] hover:text-[#D6B27C] transition-colors"
                >
                  Book Another Session
                </button>
              </div>
            </div>
          ) : (
            /* 4-Step Booking Flow */
            <form onSubmit={handleConfirmBooking} className="space-y-8">
              {/* Step Indicator */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pb-6 border-b border-white/10">
                {[
                  { n: 1 as const, label: '1. Service' },
                  { n: 2 as const, label: '2. Date & Slot' },
                  { n: 3 as const, label: '3. Your Brief' },
                  { n: 4 as const, label: '4. 50% Advance' },
                ].map((s) => (
                  <button
                    key={s.n}
                    type="button"
                    onClick={() => {
                      if (s.n < step) setStep(s.n);
                    }}
                    disabled={s.n > step}
                    className={`py-2.5 px-3 rounded-xl text-xs font-semibold text-left border transition-colors ${
                      step === s.n
                        ? 'border-[#D6B27C] bg-[#D6B27C]/15 text-white'
                        : s.n < step
                        ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300 cursor-pointer'
                        : 'border-white/8 bg-[#0B0C11] text-[#6E7587] cursor-not-allowed'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>

              {errors.form && (
                <div className="p-3.5 rounded-xl border border-red-500/30 bg-red-500/10 text-xs text-red-300 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span>{errors.form}</span>
                </div>
              )}

              {/* STEP 1: Service & Workflow Selection */}
              {step === 1 && (
                <div className="space-y-5">
                  <div>
                    <h3 className="text-lg font-display font-bold text-white">
                      Choose Service or Editing Software Workflow
                    </h3>
                    <p className="text-xs text-[#9CA3B2] mt-1">
                      Select a primary studio service or specific editing application pipeline.
                    </p>
                  </div>

                  <div>
                    <label htmlFor="booking-service-select" className="block text-xs font-medium text-[#C9CDD6] mb-2">
                      Selected Service / App
                    </label>
                    <select
                      id="booking-service-select"
                      value={selectedServiceId}
                      onChange={(e) => {
                        const match = allServiceOptions.find((o) => o.serviceId === e.target.value);
                        if (match) handleSelectOption(match);
                      }}
                      className="w-full rounded-xl border border-white/12 bg-[#0A0B10] px-4 py-3 text-sm text-white focus:border-[#D6B27C] focus:outline-none"
                    >
                      {allServiceOptions.map((opt) => (
                        <option key={opt.serviceId} value={opt.serviceId} className="bg-[#0A0B10]">
                          {opt.serviceTitle} {opt.appName ? `(${opt.appName})` : ''}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Quick Select Popular Cards */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {DEFAULT_BOOKABLE_OPTIONS.map((opt) => {
                      const active = selectedServiceId === opt.serviceId;
                      return (
                        <button
                          key={opt.serviceId}
                          type="button"
                          onClick={() => handleSelectOption(opt)}
                          className={`text-left p-4 rounded-2xl border transition-all ${
                            active
                              ? 'border-[#D6B27C] bg-[#191612]'
                              : 'border-white/10 bg-[#0B0C11] hover:border-white/25'
                          }`}
                        >
                          <p className="text-xs font-display font-bold text-white">{opt.serviceTitle}</p>
                          {opt.appName && (
                            <p className="text-[11px] font-mono text-[#D6B27C] mt-1">{opt.appName}</p>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {/* Real Configured Rate Preview */}
                  <div className="rounded-2xl border border-white/10 bg-[#0A0B10] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                    <div>
                      <span className="text-[#8B92A4] block">Studio Rate & Advance Policy</span>
                      {advanceSplit.totalPriceInr ? (
                        <p className="text-white font-semibold mt-0.5">
                          Total ₹{advanceSplit.totalPriceInr.toLocaleString('en-IN')} • 50% Advance Due Now: ₹
                          {advanceSplit.advanceAmountInr?.toLocaleString('en-IN')}
                        </p>
                      ) : (
                        <p className="text-[#C9CDD6] mt-0.5">
                          Custom Quote — Harsha confirms exact pricing & 50% advance amount after reviewing your brief.
                        </p>
                      )}
                    </div>
                    {configuredRate?.turnaround && (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#161822] text-[#D6B27C] font-mono text-[11px]">
                        <Clock className="w-3 h-3" />
                        <span>{configuredRate.turnaround}</span>
                      </span>
                    )}
                  </div>
                </div>
              )}

              {/* STEP 2: Date & Real Time Slot */}
              {step === 2 && (
                <div className="space-y-5">
                  <div>
                    <h3 className="text-lg font-display font-bold text-white">
                      Select Preferred Date & Time Window
                    </h3>
                    <p className="text-xs text-[#9CA3B2] mt-1">
                      Choose when you’d like to begin production or sync on your brief.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <label htmlFor="booking-date" className="block text-xs font-medium text-[#C9CDD6] mb-1.5">
                        Preferred Start / Session Date <span className="text-[#D6B27C]">*</span>
                      </label>
                      <input
                        id="booking-date"
                        type="date"
                        min={new Date().toISOString().split('T')[0]}
                        value={preferredDate}
                        onChange={(e) => setPreferredDate(e.target.value)}
                        className="w-full rounded-xl border border-white/12 bg-[#0A0B10] px-4 py-2.5 text-sm text-white focus:border-[#D6B27C] focus:outline-none"
                      />
                      {errors.preferredDate && (
                        <p className="mt-1 text-[11px] text-red-400">{errors.preferredDate}</p>
                      )}
                    </div>

                    <div>
                      {hasRealSlots ? (
                        <>
                          <label className="block text-xs font-medium text-[#C9CDD6] mb-1.5">
                            Available Studio Slots <span className="text-[#D6B27C]">*</span>
                          </label>
                          <div className="grid grid-cols-1 gap-2">
                            {activeSlotLabels.map((slot) => {
                              const reserved = isSlotReservedOnDate(slotReservations, preferredDate, slot);
                              const isSelected = !reserved && effectiveSlot === slot;
                              return (
                                <button
                                  key={slot}
                                  type="button"
                                  disabled={reserved}
                                  onClick={() => setPreferredSlot(slot)}
                                  className={`px-3.5 py-2.5 rounded-xl border text-xs font-medium text-left transition-colors flex items-center justify-between gap-2 ${
                                    reserved
                                      ? 'border-white/5 bg-[#07080C] text-[#6E7587] cursor-not-allowed'
                                      : isSelected
                                      ? 'border-[#D6B27C] bg-[#191612] text-white'
                                      : 'border-white/10 bg-[#0A0B10] text-[#C9CDD6] hover:border-white/25'
                                  }`}
                                >
                                  <span>{slot}</span>
                                  {reserved && (
                                    <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-white/5 text-[#8B92A4]">
                                      Booked
                                    </span>
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        </>
                      ) : (
                        <div className="space-y-3">
                          <label htmlFor="booking-window" className="block text-xs font-medium text-[#C9CDD6]">
                            Preferred Time Window Request <span className="text-[#D6B27C]">*</span>
                          </label>
                          <div className="grid grid-cols-1 gap-2">
                            {PREFERRED_WINDOW_OPTIONS.map((win) => {
                              const reserved = isSlotReservedOnDate(slotReservations, preferredDate, win);
                              return (
                                <button
                                  key={win}
                                  type="button"
                                  disabled={reserved}
                                  onClick={() => {
                                    setPreferredSlot(win);
                                    setCustomSlotNote('');
                                  }}
                                  className={`px-3.5 py-2 rounded-xl border text-xs text-left transition-colors flex items-center justify-between gap-2 ${
                                    reserved
                                      ? 'border-white/5 bg-[#07080C] text-[#6E7587] cursor-not-allowed'
                                      : preferredSlot === win && !customSlotNote
                                      ? 'border-[#D6B27C] bg-[#191612] text-white font-semibold'
                                      : 'border-white/10 bg-[#0A0B10] text-[#C9CDD6] hover:border-white/25'
                                  }`}
                                >
                                  <span>{win}</span>
                                  {reserved && (
                                    <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-white/5 text-[#8B92A4]">
                                      Booked
                                    </span>
                                  )}
                                </button>
                              );
                            })}
                          </div>
                          <input
                            id="booking-window"
                            type="text"
                            value={customSlotNote}
                            onChange={(e) => setCustomSlotNote(e.target.value)}
                            placeholder="Or type a custom time (e.g. 7:30 PM IST)"
                            className="w-full rounded-xl border border-white/12 bg-[#0A0B10] px-3.5 py-2 text-xs text-white placeholder-white/30 focus:border-[#D6B27C] focus:outline-none"
                          />
                          <p className="text-[11px] text-[#8B92A4]">
                            Reserved slots lock automatically per date; Harsha confirms final availability manually.
                          </p>
                        </div>
                      )}
                      {errors.preferredSlot && (
                        <p className="mt-1 text-[11px] text-red-400">{errors.preferredSlot}</p>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 3: Contact Details & Brief */}
              {step === 3 && (
                <div className="space-y-5">
                  <div>
                    <h3 className="text-lg font-display font-bold text-white">
                      Your Details & Creative Brief
                    </h3>
                    <p className="text-xs text-[#9CA3B2] mt-1">
                      Tell Harsha what you need edited and where we should send previews.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="booking-name" className="block text-xs font-medium text-[#C9CDD6] mb-1.5">
                        Full Name <span className="text-[#D6B27C]">*</span>
                      </label>
                      <input
                        id="booking-name"
                        type="text"
                        value={clientName}
                        onChange={(e) => setClientName(e.target.value)}
                        placeholder="e.g. Aarav Verma"
                        className="w-full rounded-xl border border-white/12 bg-[#0A0B10] px-4 py-2.5 text-xs text-white placeholder-white/25 focus:border-[#D6B27C] focus:outline-none"
                      />
                      {errors.clientName && (
                        <p className="mt-1 text-[11px] text-red-400">{errors.clientName}</p>
                      )}
                    </div>

                    <div>
                      <label htmlFor="booking-email" className="block text-xs font-medium text-[#C9CDD6] mb-1.5">
                        Email Address <span className="text-[#D6B27C]">*</span>
                      </label>
                      <input
                        id="booking-email"
                        type="email"
                        value={clientEmail}
                        onChange={(e) => setClientEmail(e.target.value)}
                        placeholder="aarav@example.com"
                        className="w-full rounded-xl border border-white/12 bg-[#0A0B10] px-4 py-2.5 text-xs text-white placeholder-white/25 focus:border-[#D6B27C] focus:outline-none"
                      />
                      {errors.clientEmail && (
                        <p className="mt-1 text-[11px] text-red-400">{errors.clientEmail}</p>
                      )}
                    </div>

                    <div>
                      <label htmlFor="booking-phone" className="block text-xs font-medium text-[#C9CDD6] mb-1.5">
                        Phone / WhatsApp <span className="text-[#8B92A4]">(Optional)</span>
                      </label>
                      <input
                        id="booking-phone"
                        type="tel"
                        value={clientPhone}
                        onChange={(e) => setClientPhone(e.target.value)}
                        placeholder="+91 98XXXXXXXX"
                        className="w-full rounded-xl border border-white/12 bg-[#0A0B10] px-4 py-2.5 text-xs text-white placeholder-white/25 focus:border-[#D6B27C] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label htmlFor="booking-ig" className="block text-xs font-medium text-[#C9CDD6] mb-1.5">
                        Instagram Handle <span className="text-[#8B92A4]">(Optional)</span>
                      </label>
                      <input
                        id="booking-ig"
                        type="text"
                        value={clientInstagram}
                        onChange={(e) => setClientInstagram(e.target.value)}
                        placeholder="@yourhandle"
                        className="w-full rounded-xl border border-white/12 bg-[#0A0B10] px-4 py-2.5 text-xs text-white placeholder-white/25 focus:border-[#D6B27C] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="booking-details" className="block text-xs font-medium text-[#C9CDD6] mb-1.5">
                      Project Scope & Deliverable Details <span className="text-[#D6B27C]">*</span>
                    </label>
                    <textarea
                      id="booking-details"
                      rows={4}
                      value={projectDetails}
                      onChange={(e) => setProjectDetails(e.target.value)}
                      placeholder="Describe duration/count, aspect ratio (9:16, 16:9, 4:5), pacing style, music/references..."
                      className="w-full rounded-xl border border-white/12 bg-[#0A0B10] px-4 py-2.5 text-xs text-white placeholder-white/25 focus:border-[#D6B27C] focus:outline-none resize-none"
                    />
                    {errors.projectDetails && (
                      <p className="mt-1 text-[11px] text-red-400">{errors.projectDetails}</p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="booking-ref-link" className="block text-xs font-medium text-[#C9CDD6] mb-1.5">
                      Raw Footage / Reference Link <span className="text-[#8B92A4]">(Optional — or email files to {settings.contactEmail})</span>
                    </label>
                    <input
                      id="booking-ref-link"
                      type="url"
                      value={referenceLink}
                      onChange={(e) => setReferenceLink(e.target.value)}
                      placeholder="https://drive.google.com/..."
                      className="w-full rounded-xl border border-white/12 bg-[#0A0B10] px-4 py-2.5 text-xs text-white placeholder-white/25 focus:border-[#D6B27C] focus:outline-none"
                    />
                    {errors.referenceLink && (
                      <p className="mt-1 text-[11px] text-red-400">{errors.referenceLink}</p>
                    )}
                  </div>
                </div>
              )}

              {/* STEP 4: Review & 50% Advance Payment */}
              {step === 4 && (
                <div className="space-y-6">
                  <div>
                    <h3 className="text-lg font-display font-bold text-white">
                      Review & 50% Advance Payment
                    </h3>
                    <p className="text-xs text-[#9CA3B2] mt-1">
                      Confirm your brief and submit your booking reservation. All advance payments are verified manually by Harsha.
                    </p>
                  </div>

                  {/* Summary Card */}
                  <div className="rounded-2xl border border-white/10 bg-[#0A0B10] p-5 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                    <div className="space-y-1.5">
                      <span className="text-[#8B92A4] block">Selected Service</span>
                      <p className="font-semibold text-white">{selectedServiceTitle}</p>
                      <span className="text-[#8B92A4] block pt-2">Schedule Request</span>
                      <p className="font-medium text-white">
                        {preferredDate} • {effectiveSlot}
                      </p>
                    </div>
                    <div className="space-y-1.5">
                      <span className="text-[#8B92A4] block">Client</span>
                      <p className="font-medium text-white">
                        {clientName} ({clientEmail})
                      </p>
                      <span className="text-[#8B92A4] block pt-2">50% Advance Breakdown</span>
                      {advanceSplit.totalPriceInr ? (
                        <div className="text-white space-y-0.5">
                          <p>
                            Total: <span className="font-semibold">₹{advanceSplit.totalPriceInr.toLocaleString('en-IN')}</span>
                          </p>
                          <p className="text-[#D6B27C] font-bold">
                            50% Advance Now: ₹{advanceSplit.advanceAmountInr?.toLocaleString('en-IN')}
                          </p>
                          <p className="text-[#9CA3B2]">
                            50% On Delivery: ₹{advanceSplit.remainingAmountInr?.toLocaleString('en-IN')}
                          </p>
                        </div>
                      ) : (
                        <p className="text-[#C9CDD6]">
                          Custom Quote — Harsha confirms your quote and 50% advance amount directly.
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Real Payment QR / UPI Section OR Honest Fallback */}
                  <div className="rounded-2xl border border-[#D6B27C]/30 bg-[#151310] p-5 space-y-4">
                    <div className="flex items-center gap-2 text-xs font-semibold text-[#D6B27C]">
                      <CreditCard className="w-4 h-4" />
                      <span>50% Advance Payment Details</span>
                    </div>

                    {hasPaymentQrOrUpi ? (
                      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5">
                        {studioConfig.paymentQrDataUrl && (
                          <div className="p-2 rounded-xl bg-white flex-shrink-0">
                            <img
                              src={studioConfig.paymentQrDataUrl}
                              alt="Drishya Studio Payment QR Code"
                              className="w-36 h-36 object-contain"
                            />
                          </div>
                        )}
                        <div className="space-y-2.5 text-xs flex-1">
                          {studioConfig.upiId && (
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-[#9CA3B2]">UPI ID:</span>
                              <code className="px-2.5 py-1 rounded bg-[#0A0B10] border border-white/10 text-white font-mono">
                                {studioConfig.upiId}
                              </code>
                              <button
                                type="button"
                                onClick={() => copyText(studioConfig.upiId, 'upi')}
                                className="inline-flex items-center gap-1 px-2 py-1 rounded bg-white/10 hover:bg-white/15 text-white text-[11px]"
                              >
                                {copiedUpi ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                                <span>{copiedUpi ? 'Copied' : 'Copy'}</span>
                              </button>
                            </div>
                          )}
                          {studioConfig.paymentInstructions && (
                            <p className="text-[#C9CDD6] leading-relaxed">
                              {studioConfig.paymentInstructions}
                            </p>
                          )}
                          <p className="text-[11px] text-[#9CA3B2]">
                            After transferring the 50% advance, enter your Transaction ID / UTR below. Status stays <span className="text-amber-300 font-mono">Pending Verification</span> until Harsha confirms receipt.
                          </p>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-start gap-3 text-xs text-[#C9CDD6] leading-relaxed">
                        <QrCode className="w-5 h-5 text-[#D6B27C] flex-shrink-0 mt-0.5" />
                        <div>
                          <p className="font-semibold text-white mb-1">
                            Payment QR & UPI details are not yet published in Studio Setup.
                          </p>
                          <p className="text-[#9CA3B2]">
                            Submit your booking reservation now (no online charge taken here). Harsha will share the verified UPI / QR payment details for the 50% advance directly via Email or {configuredWhatsapp ? 'WhatsApp' : 'Instagram DM'}.
                          </p>
                        </div>
                      </div>
                    )}

                    <div>
                      <label htmlFor="booking-utr" className="block text-xs font-medium text-[#C9CDD6] mb-1.5">
                        Payment Reference / UTR Number{' '}
                        <span className="text-[#8B92A4]">(Optional — fill if you already paid)</span>
                      </label>
                      <input
                        id="booking-utr"
                        type="text"
                        value={paymentReference}
                        onChange={(e) => setPaymentReference(e.target.value)}
                        placeholder="e.g. UTR 412985741023"
                        className="w-full rounded-xl border border-white/12 bg-[#0A0B10] px-4 py-2.5 text-xs font-mono text-white placeholder-white/25 focus:border-[#D6B27C] focus:outline-none"
                      />
                      {errors.paymentReference && (
                        <p className="mt-1 text-[11px] text-red-400">{errors.paymentReference}</p>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Navigation Buttons */}
              <div className="pt-4 border-t border-white/10 flex items-center justify-between gap-3">
                {step > 1 ? (
                  <button
                    type="button"
                    onClick={() => setStep((s) => (s > 1 ? ((s - 1) as 1 | 2 | 3 | 4) : s))}
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-white/12 bg-[#161822] text-xs font-semibold text-white hover:border-white/25 transition-colors"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Back</span>
                  </button>
                ) : (
                  <div className="text-[11px] text-[#8B92A4] flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-[#D6B27C]" />
                    <span>No automated charges • Manual confirmation</span>
                  </div>
                )}

                {step < 4 ? (
                  <button
                    key="booking-next-btn"
                    type="button"
                    onClick={handleNextStep}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#D6B27C] hover:bg-[#E2C290] text-[#0A0B0F] text-xs font-bold uppercase tracking-wider transition-colors ml-auto"
                  >
                    <span>Continue</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    key="booking-submit-btn"
                    type="submit"
                    disabled={isSubmitting}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#D6B27C] hover:bg-[#E2C290] disabled:opacity-50 text-[#0A0B0F] text-xs font-bold uppercase tracking-wider transition-colors ml-auto"
                  >
                    <CalendarCheck2 className="w-4 h-4" />
                    <span>{isSubmitting ? 'Submitting Reservation...' : 'Confirm Booking Request'}</span>
                  </button>
                )}
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  );
};
