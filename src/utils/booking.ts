import type { Booking } from '../types/index.ts';

export interface AdvanceSplitResult {
  totalPriceInr: number | null;
  advanceAmountInr: number | null;
  remainingAmountInr: number | null;
}

/**
 * Calculate exact 50% advance payment split when a service price is configured.
 * Returns nulls when pricing is not configured (custom quote) so no fake prices are invented.
 */
export function calculateAdvanceSplit(totalPriceInr: number | null | undefined): AdvanceSplitResult {
  if (totalPriceInr === null || totalPriceInr === undefined || Number.isNaN(totalPriceInr) || totalPriceInr <= 0) {
    return {
      totalPriceInr: null,
      advanceAmountInr: null,
      remainingAmountInr: null,
    };
  }

  const roundedTotal = Math.round(totalPriceInr);
  const advanceAmountInr = Math.ceil(roundedTotal / 2);
  const remainingAmountInr = roundedTotal - advanceAmountInr;

  return {
    totalPriceInr: roundedTotal,
    advanceAmountInr,
    remainingAmountInr,
  };
}

export interface BookingFormInput {
  serviceId: string;
  serviceTitle: string;
  clientName: string;
  clientEmail: string;
  clientPhone?: string;
  clientInstagram?: string;
  preferredDate: string;
  preferredSlot: string;
  projectDetails: string;
  referenceLink?: string;
  paymentReference?: string;
}

export function isPastIsoDate(isoDate: string, todayIso?: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return false;
  const referenceToday = todayIso || new Date().toISOString().split('T')[0];
  return isoDate < referenceToday;
}

export function normalizeSlotKey(slotLabel: string): string {
  const cleaned = slotLabel
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return cleaned.slice(0, 64) || 'slot';
}

/**
 * Deterministic ID for PII-free slot reservation locks.
 * Exclusive slots lock by (date + slotKey) across all clients so double-booking is rejected atomically.
 * Open "Flexible / Async Brief" requests include the unique bookingId so multiple async clients can still submit.
 */
export function buildSlotReservationId(
  preferredDate: string,
  preferredSlot: string,
  bookingId: string,
  hasConfiguredFixedSlots: boolean
): string {
  const dateCompact = preferredDate.replace(/[^0-9]/g, '').slice(0, 8) || '00000000';
  const slotKey = normalizeSlotKey(preferredSlot);
  const isFlexibleAsync = !hasConfiguredFixedSlots && slotKey.startsWith('flexible');
  if (isFlexibleAsync) {
    return `slot_${dateCompact}_${slotKey}_${bookingId.replace(/[^a-zA-Z0-9_-]/g, '')}`.slice(0, 120);
  }
  return `slot_${dateCompact}_${slotKey}`.slice(0, 120);
}

export function isSlotReservedOnDate(
  reservations: { preferredDate: string; slotKey: string; preferredSlot: string; status: string }[],
  preferredDate: string,
  slotLabel: string
): boolean {
  const candidateKey = normalizeSlotKey(slotLabel);
  if (candidateKey.startsWith('flexible')) return false;
  return reservations.some(
    (r) =>
      r.preferredDate === preferredDate &&
      (r.status === 'RESERVED' || r.status === 'CONFIRMED') &&
      (r.slotKey === candidateKey || normalizeSlotKey(r.preferredSlot) === candidateKey)
  );
}

export function validateBookingInput(input: BookingFormInput): {
  isValid: boolean;
  errors: Record<string, string>;
} {
  const errors: Record<string, string> = {};

  if (!input.serviceId || !input.serviceTitle.trim()) {
    errors.service = 'Please select a creative service.';
  }

  if (!input.clientName || input.clientName.trim().length < 2 || input.clientName.trim().length > 120) {
    errors.clientName = 'Please enter your full name (2 to 120 characters).';
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!input.clientEmail || !emailRegex.test(input.clientEmail.trim()) || input.clientEmail.trim().length > 160) {
    errors.clientEmail = 'Please enter a valid email address.';
  }

  if (!input.preferredDate || !/^\d{4}-\d{2}-\d{2}$/.test(input.preferredDate)) {
    errors.preferredDate = 'Please choose a preferred date.';
  } else if (isPastIsoDate(input.preferredDate)) {
    errors.preferredDate = 'Please choose today or an upcoming date.';
  }

  if (!input.preferredSlot || input.preferredSlot.trim().length < 2 || input.preferredSlot.trim().length > 80) {
    errors.preferredSlot = 'Please choose a time slot or enter a preferred time window.';
  }

  if (!input.projectDetails || input.projectDetails.trim().length < 10 || input.projectDetails.trim().length > 3000) {
    errors.projectDetails = 'Please describe your project scope (10 to 3000 characters).';
  }

  if (input.paymentReference && input.paymentReference.trim().length > 0) {
    const cleanUtr = input.paymentReference.trim();
    if (cleanUtr.length < 6 || cleanUtr.length > 120 || !/^[a-zA-Z0-9 _\-/.]+$/.test(cleanUtr)) {
      errors.paymentReference = 'Enter a valid UTR / transaction reference (6–120 alphanumeric characters).';
    }
  }

  if (input.referenceLink && input.referenceLink.trim().length > 0) {
    try {
      const parsed = new URL(input.referenceLink.trim());
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        errors.referenceLink = 'Reference link must start with https:// or http://.';
      }
    } catch {
      errors.referenceLink = 'Please enter a valid URL (e.g. https://drive.google.com/...).';
    }
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}

export function checkDuplicateBooking(
  existingBookings: Pick<Booking, 'clientEmail' | 'serviceId' | 'preferredDate' | 'preferredSlot' | 'bookingStatus'>[],
  candidate: {
    clientEmail: string;
    serviceId: string;
    preferredDate: string;
    preferredSlot: string;
  }
): boolean {
  const normEmail = candidate.clientEmail.trim().toLowerCase();
  const normSlot = candidate.preferredSlot.trim().toLowerCase();

  return existingBookings.some(
    (b) =>
      b.bookingStatus !== 'Cancelled' &&
      b.clientEmail.trim().toLowerCase() === normEmail &&
      b.serviceId === candidate.serviceId &&
      b.preferredDate === candidate.preferredDate &&
      b.preferredSlot.trim().toLowerCase() === normSlot
  );
}

export function normalizeWhatsappNumber(raw: string | undefined | null): string {
  if (!raw) return '';
  const digits = raw.replace(/\D/g, '');
  if (digits.length < 10 || digits.length > 15) return '';
  return digits;
}

export function generateBookingRef(date = new Date(), randomSeed?: number): string {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  const rand = randomSeed !== undefined ? randomSeed : Math.floor(1000 + Math.random() * 9000);
  return `DRS-${yyyy}${mm}${dd}-${String(rand).slice(0, 4)}`;
}

export function buildBookingSummaryText(booking: {
  bookingRef: string;
  serviceTitle: string;
  appName?: string;
  clientName: string;
  clientEmail: string;
  clientPhone?: string;
  clientInstagram?: string;
  preferredDate: string;
  preferredSlot: string;
  totalPriceInr: number | null;
  advanceAmountInr: number | null;
  paymentStatus: string;
  paymentReference?: string;
  projectDetails: string;
  referenceLink?: string;
}): string {
  const lines = [
    `Drishya Studio Booking Summary (${booking.bookingRef})`,
    `Service: ${booking.serviceTitle}`,
    ...(booking.appName ? [`Workflow App: ${booking.appName}`] : []),
    `Client: ${booking.clientName} (${booking.clientEmail})`,
    ...(booking.clientPhone ? [`Phone / WhatsApp: ${booking.clientPhone}`] : []),
    ...(booking.clientInstagram ? [`Instagram: ${booking.clientInstagram}`] : []),
    `Preferred Date & Time: ${booking.preferredDate} • ${booking.preferredSlot}`,
    booking.totalPriceInr
      ? `Total: ₹${booking.totalPriceInr} | 50% Advance: ₹${booking.advanceAmountInr} (${booking.paymentStatus})`
      : `Pricing: Custom quote requested (${booking.paymentStatus})`,
    ...(booking.paymentReference ? [`Payment Ref / UTR: ${booking.paymentReference}`] : []),
    `Project Brief: ${booking.projectDetails}`,
    ...(booking.referenceLink ? [`Footage / Ref Link: ${booking.referenceLink}`] : []),
  ];
  return lines.join('\n');
}

export function buildWhatsAppShareUrl(rawNumber: string | undefined | null, summaryText: string): string | null {
  const digits = normalizeWhatsappNumber(rawNumber);
  if (!digits) return null;
  return `https://wa.me/${digits}?text=${encodeURIComponent(summaryText)}`;
}
