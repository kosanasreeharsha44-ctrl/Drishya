import React, { useState } from 'react';
import {
  CalendarCheck2,
  CheckCircle2,
  Trash2,
  ExternalLink,
  CreditCard,
  IndianRupee,
  History,
  XCircle,
  AlertCircle,
} from 'lucide-react';
import { useStudio } from '../../context/StudioContext.tsx';
import { resolveCanonicalBookingStatus } from '../../services/studioApi.ts';
import type { ApiCanonicalStatus, BookingPaymentStatus, BookingStatus } from '../../types/index.ts';

const CANONICAL_STATUS_BADGE: Record<ApiCanonicalStatus, string> = {
  PENDING: 'bg-white/10 text-[#C9CDD6] border-white/15',
  'PAYMENT PENDING': 'bg-amber-500/15 text-amber-300 border-amber-500/35',
  PAID: 'bg-sky-500/15 text-sky-300 border-sky-500/35',
  CONFIRMED: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35',
  'IN PROGRESS': 'bg-[#D6B27C]/15 text-[#D6B27C] border-[#D6B27C]/40',
  COMPLETED: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40',
  CANCELLED: 'bg-red-500/15 text-red-300 border-red-500/35',
};

const BOOKING_STATUSES: BookingStatus[] = [
  'Pending Verification',
  'Confirmed',
  'In Progress',
  'Completed',
  'Cancelled',
];

const PAYMENT_STATUSES: BookingPaymentStatus[] = [
  'Not Paid Yet',
  'Pending Verification',
  'Advance Verified',
  'Paid in Full',
];

export const AdminBookings: React.FC = () => {
  const {
    bookings,
    paymentRecords,
    paymentVerifications,
    statusHistory,
    updateBooking,
    verifyPaymentSubmission,
    deleteBooking,
  } = useStudio();

  const [filterStatus, setFilterStatus] = useState<'All' | BookingStatus>('All');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [editingPriceId, setEditingPriceId] = useState<string | null>(null);
  const [priceDraft, setPriceDraft] = useState<string>('');
  const [expandedHistoryId, setExpandedHistoryId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const filtered =
    filterStatus === 'All'
      ? bookings
      : bookings.filter((b) => b.bookingStatus === filterStatus);

  const pendingCount = bookings.filter((b) => b.bookingStatus === 'Pending Verification').length;
  const activeCount = bookings.filter(
    (b) => b.bookingStatus === 'Confirmed' || b.bookingStatus === 'In Progress'
  ).length;
  const completedCount = bookings.filter((b) => b.bookingStatus === 'Completed').length;

  const runAction = async (fn: () => Promise<void>) => {
    setActionError(null);
    try {
      await fn();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Database update failed.');
    }
  };

  const handleSavePrice = async (id: string) => {
    const parsed = Number(priceDraft);
    await runAction(() =>
      updateBooking(id, {
        totalPriceInr: Number.isFinite(parsed) && parsed > 0 ? Math.round(parsed) : null,
      })
    );
    setEditingPriceId(null);
    setPriceDraft('');
  };

  return (
    <div className="space-y-6">
      {/* Header & Summary */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-display font-bold text-white flex items-center gap-2">
            <CalendarCheck2 className="w-5 h-5 text-[#D6B27C]" />
            <span>Studio Bookings & 50% Advance Verification</span>
          </h2>
          <p className="text-xs text-[#9AA0B8] mt-1">
            Review incoming reservations, approve or reject submitted UTR proofs, and confirm client slots atomically.
          </p>
        </div>

        <div className="flex flex-wrap gap-2 text-xs font-mono">
          <span className="px-3 py-1.5 rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-300">
            Pending: {pendingCount}
          </span>
          <span className="px-3 py-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-300">
            Active: {activeCount}
          </span>
          <span className="px-3 py-1.5 rounded-xl border border-white/10 bg-[#0F0F1A] text-white">
            Completed: {completedCount}
          </span>
        </div>
      </div>

      {actionError && (
        <div className="p-3.5 rounded-xl border border-red-500/30 bg-red-500/10 text-xs text-red-300 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{actionError}</span>
        </div>
      )}

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-1.5 p-1 rounded-xl border border-white/10 bg-[#0F0F1A] w-fit">
        {(['All', ...BOOKING_STATUSES] as const).map((status) => (
          <button
            key={status}
            type="button"
            onClick={() => setFilterStatus(status)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              filterStatus === status
                ? 'bg-[#D6B27C] text-[#0A0B0F]'
                : 'text-[#9AA0B8] hover:text-white'
            }`}
          >
            {status}
          </button>
        ))}
      </div>

      {/* Bookings List */}
      {filtered.length === 0 ? (
        <div className="rounded-3xl border border-white/10 bg-[#0F0F1A] p-10 text-center space-y-2">
          <CalendarCheck2 className="w-8 h-8 text-[#D6B27C] mx-auto opacity-75" />
          <p className="text-sm font-display font-bold text-white">No bookings under this filter</p>
          <p className="text-xs text-[#9AA0B8]">
            Client bookings submitted from the studio website appear here in real time.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((booking) => {
            const canonicalStatus = resolveCanonicalBookingStatus(
              booking.bookingStatus,
              booking.paymentStatus
            );
            const paymentRec = paymentRecords.find(
              (p) => p.id === booking.paymentRecordId || p.bookingId === booking.id
            );
            const pendingUtrs = paymentVerifications.filter(
              (v) => v.bookingId === booking.id && v.verificationStatus === 'Pending'
            );
            const bookingHistory = statusHistory.filter((h) => h.entityId === booking.id);
            const isHistoryOpen = expandedHistoryId === booking.id;

            return (
              <div
                key={booking.id}
                className="rounded-2xl border border-white/10 bg-[#0F0F1A] p-5 sm:p-6 space-y-4"
              >
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-white/5 border border-white/10 text-[#D6B27C]">
                        {booking.bookingRef}
                      </span>
                      <span
                        className={`text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded border ${CANONICAL_STATUS_BADGE[canonicalStatus]}`}
                      >
                        {canonicalStatus}
                      </span>
                      <span className="text-[11px] font-mono text-[#9AA0B8]">
                        {new Date(booking.createdAt).toLocaleString()}
                      </span>
                    </div>
                    <h3 className="text-base font-display font-bold text-white">
                      {booking.serviceTitle}{' '}
                      {booking.appName && (
                        <span className="text-xs font-mono text-[#D6B27C]">• {booking.appName}</span>
                      )}
                    </h3>
                    <p className="text-xs text-[#C9CDD6]">
                      <strong>{booking.clientName}</strong> • {booking.clientEmail}
                      {booking.clientPhone ? ` • ${booking.clientPhone}` : ''}
                      {booking.clientInstagram ? ` • ${booking.clientInstagram}` : ''}
                    </p>
                    <p className="text-xs text-[#9AA0B8]">
                      Preferred Slot:{' '}
                      <span className="text-white font-medium">
                        {booking.preferredDate} • {booking.preferredSlot}
                      </span>
                    </p>
                    {booking.verifiedAt && (
                      <p className="text-[11px] text-emerald-300 font-mono">
                        Verified by {booking.verifiedBy || 'owner'} on{' '}
                        {new Date(booking.verifiedAt).toLocaleString()}
                      </p>
                    )}
                  </div>

                  {/* Controls */}
                  <div className="flex flex-wrap items-center gap-2.5">
                    <div>
                      <label className="block text-[10px] uppercase font-mono text-[#9AA0B8] mb-1">
                        Payment Verification
                      </label>
                      <select
                        value={booking.paymentStatus}
                        onChange={(e) =>
                          runAction(() =>
                            updateBooking(booking.id, {
                              paymentStatus: e.target.value as BookingPaymentStatus,
                            })
                          )
                        }
                        className="rounded-lg border border-white/15 bg-[#07070D] px-2.5 py-1.5 text-xs text-white focus:border-[#D6B27C] focus:outline-none"
                      >
                        {PAYMENT_STATUSES.map((ps) => (
                          <option key={ps} value={ps} className="bg-[#07070D]">
                            {ps}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[10px] uppercase font-mono text-[#9AA0B8] mb-1">
                        Booking Status
                      </label>
                      <select
                        value={booking.bookingStatus}
                        onChange={(e) =>
                          runAction(() =>
                            updateBooking(booking.id, {
                              bookingStatus: e.target.value as BookingStatus,
                            })
                          )
                        }
                        className="rounded-lg border border-white/15 bg-[#07070D] px-2.5 py-1.5 text-xs text-white focus:border-[#D6B27C] focus:outline-none"
                      >
                        {BOOKING_STATUSES.map((bs) => (
                          <option key={bs} value={bs} className="bg-[#07070D]">
                            {bs}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                {/* Pending UTR Verification Proofs Queue */}
                {pendingUtrs.length > 0 && (
                  <div className="space-y-2">
                    {pendingUtrs.map((ver) => (
                      <div
                        key={ver.id}
                        className="rounded-xl border border-amber-500/35 bg-amber-500/10 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                      >
                        <div>
                          <span className="text-amber-300 font-semibold block">
                            Client UTR Proof Submitted
                          </span>
                          <span className="font-mono text-white">
                            {ver.submittedUtr}
                          </span>
                          <span className="text-[#9AA0B8] ml-2">
                            • {new Date(ver.submittedAt).toLocaleString()}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              runAction(() =>
                                verifyPaymentSubmission({
                                  verificationId: ver.id,
                                  bookingId: booking.id,
                                  decision: 'Verified',
                                })
                              )
                            }
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/30 font-semibold"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Approve UTR</span>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              runAction(() =>
                                verifyPaymentSubmission({
                                  verificationId: ver.id,
                                  bookingId: booking.id,
                                  decision: 'Rejected',
                                })
                              )
                            }
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-500/15 border border-red-500/35 text-red-300 hover:bg-red-500/25 font-semibold"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            <span>Reject</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Brief & Reference */}
                <div className="rounded-xl border border-white/8 bg-[#07070D] p-3.5 text-xs text-[#C9CDD6] space-y-2">
                  <p className="leading-relaxed">{booking.projectDetails}</p>
                  {booking.referenceLink && (
                    <a
                      href={booking.referenceLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-[#D6B27C] hover:underline"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Open Footage / Reference Link</span>
                    </a>
                  )}
                </div>

                {/* Payment Reference, Pricing Quote & Delete */}
                <div className="pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="flex flex-wrap items-center gap-4">
                    <div className="flex items-center gap-1.5 text-[#C9CDD6]">
                      <CreditCard className="w-3.5 h-3.5 text-[#D6B27C]" />
                      <span>UTR / Ref:</span>
                      <span className="font-mono text-white">
                        {booking.paymentReference || 'Not submitted'}
                      </span>
                    </div>

                    {editingPriceId === booking.id ? (
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          min={0}
                          value={priceDraft}
                          onChange={(e) => setPriceDraft(e.target.value)}
                          placeholder="Total INR"
                          className="w-28 rounded-lg border border-white/20 bg-[#07070D] px-2.5 py-1 text-xs text-white"
                        />
                        <button
                          type="button"
                          onClick={() => handleSavePrice(booking.id)}
                          className="px-2.5 py-1 rounded-lg bg-[#D6B27C] text-[#0A0B0F] font-bold text-[11px]"
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingPriceId(null)}
                          className="px-2 py-1 text-[11px] text-[#9AA0B8]"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingPriceId(booking.id);
                          setPriceDraft(booking.totalPriceInr ? String(booking.totalPriceInr) : '');
                        }}
                        className="inline-flex items-center gap-1 text-[#C9CDD6] hover:text-[#D6B27C] transition-colors"
                      >
                        <IndianRupee className="w-3.5 h-3.5" />
                        {booking.totalPriceInr ? (
                          <span>
                            Total INR {booking.totalPriceInr.toLocaleString('en-IN')} (50% Adv: INR{' '}
                            {booking.advanceAmountInr?.toLocaleString('en-IN')}
                            {paymentRec ? ` • Paid: INR ${paymentRec.paidAmountInr.toLocaleString('en-IN')}` : ''})
                          </span>
                        ) : (
                          <span>Set Custom Quote INR</span>
                        )}
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setExpandedHistoryId(isHistoryOpen ? null : booking.id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-white/10 text-[#9AA0B8] hover:text-white"
                    >
                      <History className="w-3.5 h-3.5" />
                      <span>History ({bookingHistory.length})</span>
                    </button>

                    {booking.paymentStatus === 'Pending Verification' && (
                      <button
                        type="button"
                        onClick={() =>
                          runAction(() =>
                            updateBooking(booking.id, {
                              paymentStatus: 'Advance Verified',
                              bookingStatus: 'Confirmed',
                            })
                          )
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 hover:bg-emerald-500/25 font-semibold"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Verify 50% & Confirm</span>
                      </button>
                    )}
                    {booking.paymentStatus !== 'Paid in Full' && booking.bookingStatus !== 'Cancelled' && (
                      <button
                        type="button"
                        onClick={() =>
                          runAction(() =>
                            updateBooking(booking.id, {
                              paymentStatus: 'Paid in Full',
                              bookingStatus:
                                booking.bookingStatus === 'Pending Verification'
                                  ? 'Confirmed'
                                  : booking.bookingStatus,
                            })
                          )
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#D6B27C]/15 border border-[#D6B27C]/35 text-[#D6B27C] hover:bg-[#D6B27C]/25 font-semibold"
                      >
                        <span>Mark Paid</span>
                      </button>
                    )}

                    {confirmDeleteId === booking.id ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={async () => {
                            await runAction(() => deleteBooking(booking.id));
                            setConfirmDeleteId(null);
                          }}
                          className="px-2.5 py-1 rounded-lg bg-red-600 text-white font-semibold"
                        >
                          Confirm Delete
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2 py-1 text-[#9AA0B8]"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(booking.id)}
                        aria-label="Delete booking"
                        className="p-1.5 rounded-lg border border-white/10 text-[#9AA0B8] hover:text-red-400 hover:border-red-400/40 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Expandable Status Audit Trail */}
                {isHistoryOpen && (
                  <div className="rounded-xl border border-white/10 bg-[#07070D] p-3.5 space-y-2 text-[11px]">
                    <p className="font-mono uppercase text-[#D6B27C]">Immutable Status History</p>
                    {bookingHistory.length === 0 ? (
                      <p className="text-[#9AA0B8]">No recorded status changes yet.</p>
                    ) : (
                      <div className="space-y-1.5">
                        {bookingHistory.map((h) => (
                          <div key={h.id} className="flex flex-wrap items-center justify-between gap-2 text-[#C9CDD6]">
                            <span>
                              <strong className="text-white">{h.newStatus}</strong>
                              {h.previousStatus ? ` (from ${h.previousStatus})` : ''} — {h.changedBy}
                              {h.note ? ` • ${h.note}` : ''}
                            </span>
                            <span className="font-mono text-[#9AA0B8]">
                              {new Date(h.createdAt).toLocaleString()}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
