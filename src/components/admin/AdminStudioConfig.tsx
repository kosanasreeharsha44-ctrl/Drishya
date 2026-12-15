import React, { useEffect, useState } from 'react';
import {
  Settings2,
  Save,
  Plus,
  Trash2,
  Upload,
  CheckCircle2,
  AlertCircle,
  QrCode,
  MessageCircle,
  Clock,
  IndianRupee,
  Mail,
} from 'lucide-react';
import { useStudio } from '../../context/StudioContext.tsx';
import { deleteStorageFileByPath, uploadStudioQrFile } from '../../lib/firebase.ts';
import { STUDIO_APPS } from '../../data/studioApps.ts';
import type { StudioServiceRate } from '../../types/index.ts';
import { compressImageFile } from '../../utils/media.ts';
import { normalizeWhatsappNumber } from '../../utils/booking.ts';

const CONFIGURABLE_SERVICES: { id: string; title: string }[] = [
  { id: 'video_editing', title: 'Cinematic Video Editing (General)' },
  { id: 'poster_photo_editing', title: 'Poster & Photo Editing (General)' },
  ...STUDIO_APPS.map((a) => ({ id: a.id, title: a.bookingServiceTitle })),
];

export const AdminStudioConfig: React.FC = () => {
  const { studioConfig, privateConfig, saveStudioConfig, savePrivateConfig } = useStudio();

  const [whatsappNumber, setWhatsappNumber] = useState(studioConfig.whatsappNumber);
  const [upiId, setUpiId] = useState(studioConfig.upiId);
  const [paymentQrDataUrl, setPaymentQrDataUrl] = useState(studioConfig.paymentQrDataUrl);
  const [paymentQrStoragePath, setPaymentQrStoragePath] = useState(studioConfig.paymentQrStoragePath || '');
  const [paymentInstructions, setPaymentInstructions] = useState(studioConfig.paymentInstructions);
  const [availableSlots, setAvailableSlots] = useState<string[]>(studioConfig.availableSlots);
  const [newSlot, setNewSlot] = useState('');
  const [rates, setRates] = useState<Record<string, { price: string; turnaround: string }>>(() => {
    const map: Record<string, { price: string; turnaround: string }> = {};
    for (const r of studioConfig.serviceRates) {
      map[r.id] = {
        price: r.priceInr ? String(r.priceInr) : '',
        turnaround: r.turnaround || '',
      };
    }
    return map;
  });

  const [contactEmail, setContactEmail] = useState(privateConfig.contactEmail);
  const [instagramHandle, setInstagramHandle] = useState(privateConfig.instagramHandle);
  const [autoReplyTemplate, setAutoReplyTemplate] = useState(privateConfig.autoReplyTemplate);

  const [saving, setSaving] = useState(false);
  const [savedBanner, setSavedBanner] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [qrError, setQrError] = useState<string | null>(null);
  const [qrProgress, setQrProgress] = useState<number | null>(null);

  useEffect(() => {
    setWhatsappNumber(studioConfig.whatsappNumber);
    setUpiId(studioConfig.upiId);
    setPaymentQrDataUrl(studioConfig.paymentQrDataUrl);
    setPaymentQrStoragePath(studioConfig.paymentQrStoragePath || '');
    setPaymentInstructions(studioConfig.paymentInstructions);
    setAvailableSlots(studioConfig.availableSlots);
    const map: Record<string, { price: string; turnaround: string }> = {};
    for (const r of studioConfig.serviceRates) {
      map[r.id] = {
        price: r.priceInr ? String(r.priceInr) : '',
        turnaround: r.turnaround || '',
      };
    }
    setRates(map);
  }, [studioConfig]);

  useEffect(() => {
    setContactEmail(privateConfig.contactEmail);
    setInstagramHandle(privateConfig.instagramHandle);
    setAutoReplyTemplate(privateConfig.autoReplyTemplate);
  }, [privateConfig]);

  const handleQrUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    setQrError(null);
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/jpg', 'image/webp'].includes(file.type)) {
      setQrError('Please select a PNG, JPEG, or WebP image for the payment QR code.');
      return;
    }

    const oldPath = paymentQrStoragePath;
    setQrProgress(10);
    try {
      const asset = await uploadStudioQrFile(file, (pct) => setQrProgress(Math.max(10, pct)));
      setPaymentQrDataUrl(asset.downloadUrl);
      setPaymentQrStoragePath(asset.storagePath);
      setQrProgress(null);
      if (oldPath && oldPath !== asset.storagePath) {
        await deleteStorageFileByPath(oldPath);
      }
    } catch {
      // If Storage bucket rules aren't configured yet, fall back to compressed inline QR (<240KB)
      try {
        const compressed = await compressImageFile(file, 640);
        if (compressed.length > 240000) {
          setQrError('QR image is too large. Please upload a smaller PNG/JPG QR image.');
        } else {
          setPaymentQrDataUrl(compressed);
          setPaymentQrStoragePath('');
        }
      } catch (err) {
        setQrError(err instanceof Error ? err.message : 'Failed to process QR image.');
      } finally {
        setQrProgress(null);
      }
    }
  };

  const handleRemoveQr = async () => {
    const prevPath = paymentQrStoragePath;
    setPaymentQrDataUrl('');
    setPaymentQrStoragePath('');
    if (prevPath) {
      await deleteStorageFileByPath(prevPath);
    }
  };

  const handleAddSlot = () => {
    const clean = newSlot.trim();
    if (!clean || availableSlots.includes(clean) || availableSlots.length >= 24) return;
    setAvailableSlots((prev) => [...prev, clean]);
    setNewSlot('');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedBanner(false);
    setSaveError(null);
    try {
      const serviceRates: StudioServiceRate[] = [];
      for (const svc of CONFIGURABLE_SERVICES) {
        const entry = rates[svc.id];
        if (!entry) continue;
        const parsedPrice = Number(entry.price);
        const hasPrice = Number.isFinite(parsedPrice) && parsedPrice > 0;
        const hasTurnaround = entry.turnaround.trim().length > 0;
        if (hasPrice || hasTurnaround) {
          serviceRates.push({
            id: svc.id,
            title: svc.title,
            priceInr: hasPrice ? Math.round(parsedPrice) : null,
            turnaround: entry.turnaround.trim(),
          });
        }
      }

      await saveStudioConfig({
        whatsappNumber: whatsappNumber.trim(),
        upiId: upiId.trim(),
        paymentQrDataUrl,
        paymentQrStoragePath,
        paymentInstructions: paymentInstructions.trim(),
        availableSlots,
        serviceRates,
      });

      await savePrivateConfig({
        contactEmail: contactEmail.trim(),
        instagramHandle: instagramHandle.trim().replace(/^@/, ''),
        autoReplyTemplate: autoReplyTemplate.trim(),
      });

      setSavedBanner(true);
      setTimeout(() => setSavedBanner(false), 3500);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Could not save studio configuration.');
    } finally {
      setSaving(false);
    }
  };

  const normalizedWa = normalizeWhatsappNumber(whatsappNumber);

  return (
    <form onSubmit={handleSave} className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-display font-bold text-white flex items-center gap-2">
            <Settings2 className="w-5 h-5 text-[#D6B27C]" />
            <span>Studio Setup — Payment QR, WhatsApp, Pricing & Slots</span>
          </h2>
          <p className="text-xs text-[#9AA0B8] mt-1">
            Configure only real studio numbers, QR codes, rates, and available slots. Blank fields fall back honestly to custom quotes or direct email/Instagram.
          </p>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#D6B27C] hover:bg-[#E2C290] disabled:opacity-50 text-[#0A0B0F] text-xs font-bold uppercase tracking-wider transition-colors self-start"
        >
          <Save className="w-4 h-4" />
          <span>{saving ? 'Saving...' : 'Save Studio Setup'}</span>
        </button>
      </div>

      {savedBanner && (
        <div className="p-3.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-xs text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          <span>Studio configuration saved and synced across public and owner views.</span>
        </div>
      )}

      {saveError && (
        <div className="p-3.5 rounded-xl border border-red-500/30 bg-red-500/10 text-xs text-red-300 flex items-center gap-2">
          <AlertCircle className="w-4 h-4" />
          <span>{saveError}</span>
        </div>
      )}

      {/* WhatsApp & UPI / QR Settings */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-white/10 bg-[#0F0F1A] p-6 space-y-4">
          <h3 className="text-sm font-display font-bold text-white flex items-center gap-2">
            <MessageCircle className="w-4 h-4 text-[#D6B27C]" />
            <span>WhatsApp & Payment Instructions</span>
          </h3>

          <div>
            <label htmlFor="cfg-wa" className="block text-xs font-medium text-[#C9CDD6] mb-1.5">
              Studio WhatsApp Number (with country code, e.g. 9198XXXXXXXX)
            </label>
            <input
              id="cfg-wa"
              type="text"
              value={whatsappNumber}
              onChange={(e) => setWhatsappNumber(e.target.value)}
              placeholder="Leave blank until ready"
              className="w-full rounded-xl border border-white/12 bg-[#07070D] px-4 py-2.5 text-xs text-white focus:border-[#D6B27C] focus:outline-none"
            />
            {whatsappNumber.trim() && (
              <p className="mt-1 text-[11px] text-[#9AA0B8]">
                {normalizedWa
                  ? `Active wa.me/${normalizedWa} share link enabled after booking.`
                  : 'Enter 10-15 digits including country code (e.g. 91...).'}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="cfg-upi" className="block text-xs font-medium text-[#C9CDD6] mb-1.5">
              UPI ID for 50% Advance Transfers
            </label>
            <input
              id="cfg-upi"
              type="text"
              value={upiId}
              onChange={(e) => setUpiId(e.target.value)}
              placeholder="e.g. name@upi"
              className="w-full rounded-xl border border-white/12 bg-[#07070D] px-4 py-2.5 text-xs font-mono text-white focus:border-[#D6B27C] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="cfg-instr" className="block text-xs font-medium text-[#C9CDD6] mb-1.5">
              Payment Note Shown to Clients
            </label>
            <textarea
              id="cfg-instr"
              rows={3}
              value={paymentInstructions}
              onChange={(e) => setPaymentInstructions(e.target.value)}
              placeholder="e.g. Please pay 50% advance via UPI and paste the 12-digit UTR reference above."
              className="w-full rounded-xl border border-white/12 bg-[#07070D] px-4 py-2.5 text-xs text-white focus:border-[#D6B27C] focus:outline-none resize-none"
            />
          </div>
        </div>

        {/* Payment QR Upload & Available Slots */}
        <div className="space-y-6">
          <div className="rounded-2xl border border-white/10 bg-[#0F0F1A] p-6 space-y-4">
            <h3 className="text-sm font-display font-bold text-white flex items-center gap-2">
              <QrCode className="w-4 h-4 text-[#D6B27C]" />
              <span>Payment QR Code Image</span>
            </h3>

            <div className="flex flex-wrap items-center gap-4">
              {paymentQrDataUrl ? (
                <div className="p-2 rounded-xl bg-white">
                  <img src={paymentQrDataUrl} alt="Studio Payment QR" className="w-28 h-28 object-contain" />
                </div>
              ) : (
                <div className="w-28 h-28 rounded-xl border border-dashed border-white/15 bg-[#07070D] flex items-center justify-center text-[11px] text-[#9AA0B8] text-center p-2">
                  No QR uploaded
                </div>
              )}

              <div className="space-y-2">
                <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-white/15 bg-[#07070D] hover:border-[#D6B27C]/50 text-xs text-white cursor-pointer">
                  <Upload className="w-3.5 h-3.5 text-[#D6B27C]" />
                  <span>{qrProgress !== null ? `Uploading ${qrProgress}%` : 'Upload QR Image'}</span>
                  <input type="file" accept="image/png,image/jpeg,image/webp" onChange={handleQrUpload} className="hidden" />
                </label>
                {paymentQrDataUrl && (
                  <button
                    type="button"
                    onClick={handleRemoveQr}
                    className="block text-[11px] text-red-400 hover:underline"
                  >
                    Remove QR Code
                  </button>
                )}
                {qrError && <p className="text-[11px] text-red-400">{qrError}</p>}
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#0F0F1A] p-6 space-y-4">
            <h3 className="text-sm font-display font-bold text-white flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#D6B27C]" />
              <span>Real Available Booking Slots</span>
            </h3>

            <div className="flex gap-2">
              <input
                type="text"
                value={newSlot}
                onChange={(e) => setNewSlot(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddSlot();
                  }
                }}
                placeholder="e.g. 11:00 AM - 1:00 PM IST"
                className="flex-1 rounded-xl border border-white/12 bg-[#07070D] px-3.5 py-2 text-xs text-white focus:border-[#D6B27C] focus:outline-none"
              />
              <button
                type="button"
                onClick={handleAddSlot}
                className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold text-white"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add</span>
              </button>
            </div>

            {availableSlots.length === 0 ? (
              <p className="text-[11px] text-[#9AA0B8]">
                No fixed slots configured. Visitors will select a preferred window request instead of seeing fake slots.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {availableSlots.map((slot) => (
                  <span
                    key={slot}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border border-white/10 bg-[#07070D] text-xs text-white"
                  >
                    <span>{slot}</span>
                    <button
                      type="button"
                      aria-label={`Remove slot ${slot}`}
                      onClick={() => setAvailableSlots((prev) => prev.filter((s) => s !== slot))}
                      className="text-[#9AA0B8] hover:text-red-400"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Private Studio Contact & Auto-Reply Config (/studio_config/private) */}
      <div className="rounded-2xl border border-white/10 bg-[#0F0F1A] p-6 space-y-4">
        <h3 className="text-sm font-display font-bold text-white flex items-center gap-2">
          <Mail className="w-4 h-4 text-[#D6B27C]" />
          <span>Studio Contact & Auto-Reply Config (Owner Private)</span>
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="cfg-email" className="block text-xs font-medium text-[#C9CDD6] mb-1.5">
              Studio Contact Email
            </label>
            <input
              id="cfg-email"
              type="email"
              value={contactEmail}
              onChange={(e) => setContactEmail(e.target.value)}
              className="w-full rounded-xl border border-white/12 bg-[#07070D] px-4 py-2.5 text-xs text-white focus:border-[#D6B27C] focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="cfg-ig" className="block text-xs font-medium text-[#C9CDD6] mb-1.5">
              Instagram Handle (without @)
            </label>
            <input
              id="cfg-ig"
              type="text"
              value={instagramHandle}
              onChange={(e) => setInstagramHandle(e.target.value)}
              className="w-full rounded-xl border border-white/12 bg-[#07070D] px-4 py-2.5 text-xs text-white focus:border-[#D6B27C] focus:outline-none"
            />
          </div>
        </div>
        <div>
          <label htmlFor="cfg-reply" className="block text-xs font-medium text-[#C9CDD6] mb-1.5">
            Default Client Auto-Reply Message Template
          </label>
          <textarea
            id="cfg-reply"
            rows={3}
            value={autoReplyTemplate}
            onChange={(e) => setAutoReplyTemplate(e.target.value)}
            className="w-full rounded-xl border border-white/12 bg-[#07070D] px-4 py-2.5 text-xs text-white focus:border-[#D6B27C] focus:outline-none resize-none"
          />
        </div>
      </div>

      {/* Optional Service Rates Table */}
      <div className="rounded-2xl border border-white/10 bg-[#0F0F1A] p-6 space-y-4">
        <div>
          <h3 className="text-sm font-display font-bold text-white flex items-center gap-2">
            <IndianRupee className="w-4 h-4 text-[#D6B27C]" />
            <span>Service Pricing (50% Advance Auto-Calculated)</span>
          </h3>
          <p className="text-[11px] text-[#9AA0B8] mt-1">
            Leave Price blank on any service to keep it as "Custom Quote" in the public booking flow.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {CONFIGURABLE_SERVICES.map((svc) => {
            const val = rates[svc.id] || { price: '', turnaround: '' };
            return (
              <div
                key={svc.id}
                className="rounded-xl border border-white/8 bg-[#07070D] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
              >
                <span className="text-xs font-medium text-white truncate">{svc.title}</span>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <input
                    type="number"
                    min={0}
                    value={val.price}
                    onChange={(e) =>
                      setRates((prev) => ({
                        ...prev,
                        [svc.id]: { ...val, price: e.target.value },
                      }))
                    }
                    placeholder="Price INR"
                    className="w-24 rounded-lg border border-white/12 bg-[#0F0F1A] px-2.5 py-1.5 text-xs text-white focus:border-[#D6B27C] focus:outline-none"
                  />
                  <input
                    type="text"
                    value={val.turnaround}
                    onChange={(e) =>
                      setRates((prev) => ({
                        ...prev,
                        [svc.id]: { ...val, turnaround: e.target.value },
                      }))
                    }
                    placeholder="e.g. 48h"
                    className="w-20 rounded-lg border border-white/12 bg-[#0F0F1A] px-2.5 py-1.5 text-xs text-white focus:border-[#D6B27C] focus:outline-none"
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </form>
  );
};
