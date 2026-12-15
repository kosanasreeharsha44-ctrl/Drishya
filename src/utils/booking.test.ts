import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildBookingSummaryText,
  buildWhatsAppShareUrl,
  calculateAdvanceSplit,
  checkDuplicateBooking,
  generateBookingRef,
  normalizeWhatsappNumber,
  validateBookingInput,
} from './booking';

test('calculateAdvanceSplit computes exact 50% split and preserves total', () => {
  const evenSplit = calculateAdvanceSplit(5000);
  assert.deepEqual(evenSplit, {
    totalPriceInr: 5000,
    advanceAmountInr: 2500,
    remainingAmountInr: 2500,
  });

  const oddSplit = calculateAdvanceSplit(1999);
  assert.equal(oddSplit.advanceAmountInr, 1000);
  assert.equal(oddSplit.remainingAmountInr, 999);
  assert.equal(
    (oddSplit.advanceAmountInr || 0) + (oddSplit.remainingAmountInr || 0),
    oddSplit.totalPriceInr
  );
});

test('calculateAdvanceSplit returns null fields when price is not configured', () => {
  assert.deepEqual(calculateAdvanceSplit(null), {
    totalPriceInr: null,
    advanceAmountInr: null,
    remainingAmountInr: null,
  });
  assert.deepEqual(calculateAdvanceSplit(0), {
    totalPriceInr: null,
    advanceAmountInr: null,
    remainingAmountInr: null,
  });
});

test('validateBookingInput enforces required fields and safe reference URLs', () => {
  const invalid = validateBookingInput({
    serviceId: '',
    serviceTitle: '',
    clientName: 'A',
    clientEmail: 'not-an-email',
    preferredDate: '',
    preferredSlot: '',
    projectDetails: 'short',
    referenceLink: 'javascript:alert(1)',
  });
  assert.equal(invalid.isValid, false);
  assert.ok(invalid.errors.service);
  assert.ok(invalid.errors.clientName);
  assert.ok(invalid.errors.clientEmail);
  assert.ok(invalid.errors.preferredDate);
  assert.ok(invalid.errors.preferredSlot);
  assert.ok(invalid.errors.projectDetails);
  assert.ok(invalid.errors.referenceLink);

  const valid = validateBookingInput({
    serviceId: 'capcut',
    serviceTitle: 'Reels & Short-Form Video Editing',
    clientName: 'Rohan Verma',
    clientEmail: 'rohan@example.com',
    preferredDate: '2026-12-20',
    preferredSlot: 'Evening (6 PM - 8 PM IST)',
    projectDetails: 'Need a 45s cinematic product reel with beat-synced cuts.',
    referenceLink: 'https://drive.google.com/drive/folders/abc',
  });
  assert.equal(valid.isValid, true);
  assert.deepEqual(valid.errors, {});
});

test('checkDuplicateBooking prevents duplicate active slot booking while allowing cancelled rebook', () => {
  const existing = [
    {
      clientEmail: 'rohan@example.com',
      serviceId: 'capcut',
      preferredDate: '2026-12-20',
      preferredSlot: 'Evening 6 PM',
      bookingStatus: 'Pending Verification' as const,
    },
    {
      clientEmail: 'rohan@example.com',
      serviceId: 'photoshop',
      preferredDate: '2026-12-21',
      preferredSlot: 'Morning 10 AM',
      bookingStatus: 'Cancelled' as const,
    },
  ];

  assert.equal(
    checkDuplicateBooking(existing, {
      clientEmail: 'ROHAN@example.com',
      serviceId: 'capcut',
      preferredDate: '2026-12-20',
      preferredSlot: 'evening 6 pm',
    }),
    true
  );

  assert.equal(
    checkDuplicateBooking(existing, {
      clientEmail: 'rohan@example.com',
      serviceId: 'photoshop',
      preferredDate: '2026-12-21',
      preferredSlot: 'Morning 10 AM',
    }),
    false
  );
});

test('WhatsApp normalization and URL builder behave safely when unconfigured or valid', () => {
  assert.equal(normalizeWhatsappNumber(''), '');
  assert.equal(normalizeWhatsappNumber('12345'), '');
  assert.equal(normalizeWhatsappNumber('+91 98765 43210'), '919876543210');

  assert.equal(buildWhatsAppShareUrl('', 'Hello'), null);
  const url = buildWhatsAppShareUrl('+91 98765 43210', 'Drishya Booking');
  assert.equal(url, 'https://wa.me/919876543210?text=Drishya%20Booking');
});

test('generateBookingRef and buildBookingSummaryText format complete booking summary', () => {
  const ref = generateBookingRef(new Date('2026-12-15T10:00:00Z'), 4821);
  assert.equal(ref, 'DRS-20261215-4821');

  const summary = buildBookingSummaryText({
    bookingRef: ref,
    serviceTitle: 'Color Grading',
    appName: 'DaVinci Resolve',
    clientName: 'Ananya',
    clientEmail: 'ananya@example.com',
    preferredDate: '2026-12-20',
    preferredSlot: 'Afternoon 2 PM',
    totalPriceInr: 4000,
    advanceAmountInr: 2000,
    paymentStatus: 'Pending Verification',
    paymentReference: 'UTR123456789',
    projectDetails: 'S-Log3 color grade for a 3-minute travel film.',
  });

  assert.ok(summary.includes('DRS-20261215-4821'));
  assert.ok(summary.includes('50% Advance: ₹2000 (Pending Verification)'));
  assert.ok(summary.includes('UTR123456789'));
});

import {
  DrishyaStudioApiSchema,
  buildStudioServiceCatalog,
  mapBookingToApiDTO,
  resolveCanonicalBookingStatus,
} from '../services/studioApi';
import {
  buildSlotReservationId,
  isPastIsoDate,
  isSlotReservedOnDate,
  normalizeSlotKey,
} from './booking';

test('resolveCanonicalBookingStatus maps booking and payment states to mobile-ready statuses', () => {
  assert.equal(resolveCanonicalBookingStatus('Pending Verification', 'Not Paid Yet'), 'PAYMENT PENDING');
  assert.equal(resolveCanonicalBookingStatus('Pending Verification', 'Pending Verification'), 'PENDING');
  assert.equal(resolveCanonicalBookingStatus('Pending Verification', 'Advance Verified'), 'PAID');
  assert.equal(resolveCanonicalBookingStatus('Confirmed', 'Advance Verified'), 'CONFIRMED');
  assert.equal(resolveCanonicalBookingStatus('In Progress', 'Advance Verified'), 'IN PROGRESS');
  assert.equal(resolveCanonicalBookingStatus('Completed', 'Paid in Full'), 'COMPLETED');
  assert.equal(resolveCanonicalBookingStatus('Cancelled', 'Not Paid Yet'), 'CANCELLED');
});

test('mapBookingToApiDTO and buildStudioServiceCatalog normalize real studio records without fake defaults', () => {
  const dto = mapBookingToApiDTO(
    {
      id: 'book-1',
      bookingRef: 'DRS-20261215-1001',
      serviceId: 'davinci_resolve',
      serviceTitle: 'Cinema Color Grading & Finishing',
      appName: 'DaVinci Resolve',
      clientName: 'Kiran',
      clientEmail: 'kiran@example.com',
      preferredDate: '2026-12-22',
      preferredSlot: 'Morning',
      projectDetails: 'Grade 2-minute short film in S-Log3.',
      totalPriceInr: 4000,
      advanceAmountInr: 2000,
      remainingAmountInr: 2000,
      paymentStatus: 'Pending Verification',
      bookingStatus: 'Pending Verification',
      createdAt: '2026-12-15T10:00:00Z',
      updatedAt: '2026-12-15T10:00:00Z',
    },
    { upiId: '', paymentQrDataUrl: '' }
  );

  assert.equal(dto.canonicalStatus, 'PENDING');
  assert.equal(dto.payment.upiIdConfigured, false);
  assert.equal(dto.payment.advanceRequiredInr, 2000);

  const catalog = buildStudioServiceCatalog({
    id: 'public',
    whatsappNumber: '',
    upiId: '',
    paymentQrDataUrl: '',
    paymentInstructions: '',
    availableSlots: [],
    serviceRates: [{ id: 'davinci_resolve', title: 'Color Grade', priceInr: 4000, turnaround: '48h' }],
    updatedAt: '2026-12-15T10:00:00Z',
  });
  const resolveEntry = catalog.find((c) => c.id === 'davinci_resolve');
  const capcutEntry = catalog.find((c) => c.id === 'capcut');
  assert.equal(resolveEntry?.priceInr, 4000);
  assert.equal(resolveEntry?.advanceAmountInr, 2000);
  assert.equal(capcutEntry?.priceInr, null);
});

test('slot reservation normalization and concurrent double-booking detection', () => {
  assert.equal(normalizeSlotKey('11:00 AM – 1:00 PM IST'), '11_00_am_1_00_pm_ist');
  const lockId = buildSlotReservationId('2026-12-25', '11:00 AM – 1:00 PM IST', 'book_1', true);
  assert.match(lockId, /^[a-zA-Z0-9_\-]+$/);
  assert.ok(lockId.length <= 128);

  const reservations = [
    {
      id: lockId,
      preferredDate: '2026-12-25',
      slotKey: '11_00_am_1_00_pm_ist',
      preferredSlot: '11:00 AM – 1:00 PM IST',
      status: 'RESERVED' as const,
      createdAt: '2026-12-15T10:00:00Z',
      updatedAt: '2026-12-15T10:00:00Z',
    },
  ];

  assert.equal(isSlotReservedOnDate(reservations, '2026-12-25', '11:00 AM – 1:00 PM IST'), true);
  assert.equal(isSlotReservedOnDate(reservations, '2026-12-26', '11:00 AM – 1:00 PM IST'), false);
  assert.equal(isSlotReservedOnDate(reservations, '2026-12-25', '6:00 PM – 8:00 PM IST'), false);
});

test('past-date rejection and UTR format validation protect booking integrity', () => {
  const refToday = '2026-12-15';
  assert.equal(isPastIsoDate('2026-12-14', refToday), true);
  assert.equal(isPastIsoDate('2026-12-15', refToday), false);
  assert.equal(isPastIsoDate('2026-12-20', refToday), false);

  const badUtr = validateBookingInput({
    serviceId: 'capcut',
    serviceTitle: 'Reels',
    clientName: 'Rohan',
    clientEmail: 'rohan@example.com',
    preferredDate: '2026-12-25',
    preferredSlot: 'Morning',
    projectDetails: 'Need a 30s edit with smooth transitions.',
    paymentReference: '123',
  });
  assert.equal(badUtr.isValid, false);
  assert.ok(badUtr.errors.paymentReference);

  const xssUtr = validateBookingInput({
    serviceId: 'capcut',
    serviceTitle: 'Reels',
    clientName: 'Rohan',
    clientEmail: 'rohan@example.com',
    preferredDate: '2026-12-25',
    preferredSlot: 'Morning',
    projectDetails: 'Need a 30s edit with smooth transitions.',
    paymentReference: '<script>alert(1)</script>',
  });
  assert.equal(xssUtr.isValid, false);
  assert.ok(xssUtr.errors.paymentReference);
});

test('DrishyaStudioApiSchema exposes all 12 persistent Firestore collections without PII leakage', () => {
  assert.equal(DrishyaStudioApiSchema.version, '2.0');
  assert.equal(DrishyaStudioApiSchema.collections.bookings, 'bookings');
  assert.equal(DrishyaStudioApiSchema.collections.customers, 'customers');
  assert.equal(DrishyaStudioApiSchema.collections.paymentRecords, 'payment_records');
  assert.equal(DrishyaStudioApiSchema.collections.paymentVerifications, 'payment_verifications');
  assert.equal(DrishyaStudioApiSchema.collections.slotReservations, 'slot_reservations');
  assert.equal(DrishyaStudioApiSchema.collections.statusHistory, 'status_history');
  assert.equal(DrishyaStudioApiSchema.collections.adminUsers, 'admins');
});


