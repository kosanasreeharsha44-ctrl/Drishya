import type {
  ApiBookingDTO,
  ApiCanonicalStatus,
  ApiServiceDTO,
  Booking,
  BookingPaymentStatus,
  BookingStatus,
  PortfolioItem,
  StudioPublicConfig,
} from '../types/index.ts';
import { STUDIO_APPS } from '../data/studioApps.ts';
import { calculateAdvanceSplit } from '../utils/booking.ts';

/**
 * Resolve a normalized canonical status label compatible with both
 * Firestore rules and future Drishya mobile client APIs.
 */
export function resolveCanonicalBookingStatus(
  bookingStatus: BookingStatus,
  paymentStatus: BookingPaymentStatus
): ApiCanonicalStatus {
  if (bookingStatus === 'Cancelled') return 'CANCELLED';
  if (bookingStatus === 'Completed') return 'COMPLETED';
  if (bookingStatus === 'In Progress') return 'IN PROGRESS';
  if (bookingStatus === 'Confirmed') return 'CONFIRMED';

  // Pending Verification branch
  if (paymentStatus === 'Advance Verified' || paymentStatus === 'Paid in Full') {
    return 'PAID';
  }
  if (paymentStatus === 'Not Paid Yet') {
    return 'PAYMENT PENDING';
  }
  return 'PENDING';
}

export function mapBookingToApiDTO(
  booking: Booking,
  studioConfig?: Pick<StudioPublicConfig, 'upiId' | 'paymentQrDataUrl'>
): ApiBookingDTO {
  const canonicalStatus = resolveCanonicalBookingStatus(
    booking.bookingStatus,
    booking.paymentStatus
  );

  return {
    id: booking.id,
    bookingRef: booking.bookingRef,
    customer: {
      id: `cust-${booking.clientEmail.trim().toLowerCase()}`,
      name: booking.clientName,
      email: booking.clientEmail,
      phone: booking.clientPhone,
      instagramHandle: booking.clientInstagram,
    },
    service: {
      id: booking.serviceId,
      title: booking.serviceTitle,
      appName: booking.appName,
    },
    schedule: {
      date: booking.preferredDate,
      slot: booking.preferredSlot,
    },
    projectDetails: booking.projectDetails,
    referenceLink: booking.referenceLink,
    payment: {
      bookingId: booking.id,
      totalAmountInr: booking.totalPriceInr,
      advanceRequiredInr: booking.advanceAmountInr,
      remainingBalanceInr: booking.remainingAmountInr,
      upiIdConfigured: Boolean(studioConfig?.upiId?.trim()),
      qrConfigured: Boolean(studioConfig?.paymentQrDataUrl?.trim()),
      paymentReference: booking.paymentReference,
      paymentStatus: booking.paymentStatus,
      canonicalStatus,
    },
    bookingStatus: booking.bookingStatus,
    canonicalStatus,
    createdAt: booking.createdAt,
    updatedAt: booking.updatedAt,
  };
}

export function buildStudioServiceCatalog(
  config: StudioPublicConfig,
  persistedServices: {
    id: string;
    title: string;
    category: ApiServiceDTO['category'];
    priceInr: number | null;
    turnaround?: string;
    isActive: boolean;
  }[] = []
): ApiServiceDTO[] {
  const activeServicesMap = new Map(
    persistedServices.filter((s) => s.isActive).map((s) => [s.id, s])
  );

  return STUDIO_APPS.map((app) => {
    const svc = activeServicesMap.get(app.id);
    const rate =
      config.serviceRates.find((r) => r.id === app.id) ||
      config.serviceRates.find((r) => r.id === app.bookingServiceKey) ||
      null;
    const priceInr = svc?.priceInr ?? rate?.priceInr ?? null;
    const split = calculateAdvanceSplit(priceInr);
    return {
      id: app.id,
      title: svc?.title || app.bookingServiceTitle,
      category: svc?.category || app.category,
      priceInr: split.totalPriceInr,
      advanceAmountInr: split.advanceAmountInr,
      turnaround: svc?.turnaround || rate?.turnaround || '',
    };
  });
}

export function getPublishedPortfolioFeed(items: PortfolioItem[]): PortfolioItem[] {
  return [...items]
    .filter((item) => item.isVisible)
    .sort((a, b) => a.order - b.order);
}

/**
 * Clean client-ready API facade exposing normalized studio endpoints & collection contracts
 * for web components and future Android / iOS mobile client bindings.
 */
export const DrishyaStudioApiSchema = {
  version: '2.0',
  collections: {
    adminUsers: 'admins',
    customers: 'customers',
    services: 'services',
    bookings: 'bookings',
    availableSlots: 'available_slots',
    slotReservations: 'slot_reservations',
    paymentRecords: 'payment_records',
    paymentVerifications: 'payment_verifications',
    portfolio: 'portfolio',
    portfolioMedia: 'portfolio_media',
    inquiries: 'inquiries',
    statusHistory: 'status_history',
    studioConfigPublic: 'studio_config/public',
    studioConfigPrivate: 'studio_config/private',
  },
  statuses: [
    'PENDING',
    'PAYMENT PENDING',
    'PAID',
    'CONFIRMED',
    'IN PROGRESS',
    'COMPLETED',
    'CANCELLED',
  ] as const satisfies readonly ApiCanonicalStatus[],
};
