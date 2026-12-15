import React, { useState } from 'react';
import {
  Instagram,
  Mail,
  MessageCircle,
  Send,
  CheckCircle2,
  Clock,
  Sparkles,
  AlertCircle,
  ArrowUpRight,
} from 'lucide-react';
import { useStudio } from '../../context/StudioContext.tsx';
import type { ServiceType } from '../../types/index.ts';
import { validateInquiryForm, checkRateLimit } from '../../utils/pricing.ts';
import { buildWhatsAppShareUrl } from '../../utils/booking.ts';
import { TurnstileCaptcha } from '../common/TurnstileCaptcha.tsx';

export const ContactSection: React.FC = () => {
  const { settings, studioConfig, submitInquiry } = useStudio();

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    service: 'video_editing' as ServiceType,
    deadline: '',
    details: '',
    referenceLink: '',
  });

  const [captchaToken, setCaptchaToken] = useState<string>('');
  const [lastSubmissionTime, setLastSubmissionTime] = useState<number | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedInquiry, setSubmittedInquiry] = useState<{
    id: string;
    name: string;
    email: string;
    service: string;
  } | null>(null);

  const whatsappDirectUrl = buildWhatsAppShareUrl(
    studioConfig.whatsappNumber,
    'Hi Harsha, I explored the Drishya Virtual Studio and would like to ask about an editing project.'
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    const rateCheck = checkRateLimit(lastSubmissionTime, 15000);
    if (!rateCheck.allowed) {
      setErrors({ form: `Please wait ${rateCheck.remainingSeconds}s before submitting again.` });
      return;
    }

    const validation = validateInquiryForm(formData);
    if (!validation.isValid) {
      setErrors(validation.errors);
      return;
    }

    if (!captchaToken) {
      setErrors({ captcha: 'Please complete the anti-spam verification check below.' });
      return;
    }

    setErrors({});
    setIsSubmitting(true);

    try {
      const res = await submitInquiry({
        name: formData.name.trim(),
        email: formData.email.trim(),
        phone: formData.phone.trim() || undefined,
        service: formData.service,
        deadline: formData.deadline || undefined,
        details: formData.details.trim(),
        referenceLink: formData.referenceLink.trim() || undefined,
      });

      if (!res.success || !res.inquiry) {
        setErrors({ form: res.error || 'Could not submit your query. Please try again.' });
        return;
      }

      setLastSubmissionTime(Date.now());
      setSubmittedInquiry(res.inquiry);
      setFormData({
        name: '',
        email: '',
        phone: '',
        service: 'video_editing',
        deadline: '',
        details: '',
        referenceLink: '',
      });
      setCaptchaToken('');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section
      id="contact"
      className="py-16 lg:py-24 relative scroll-mt-20 border-t border-white/8 bg-[#08090D]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
          {/* Left Column: Direct Channels */}
          <div className="lg:col-span-5 flex flex-col justify-between">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md border border-[#D6B27C]/30 bg-[#141210] text-xs font-mono uppercase tracking-wider text-[#D6B27C] mb-4">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Contact & Queries</span>
              </div>
              <h2 className="text-3xl sm:text-5xl font-display font-bold text-white tracking-tight mb-4">
                Share Your Files & Questions.
              </h2>
              <p className="text-xs sm:text-sm text-[#9CA3B2] leading-relaxed mb-8">
                Have questions before booking, or ready to share your raw footage and photos with Harsha? Reach out via Instagram, email, WhatsApp, or the inquiry form.
              </p>

              <div className="space-y-3 mb-8">
                {whatsappDirectUrl && (
                  <a
                    href={whatsappDirectUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between p-4 rounded-2xl border border-emerald-500/25 bg-[#101219] hover:border-emerald-400/50 hover:bg-[#141720] transition-all group"
                  >
                    <div className="flex items-center gap-3">
                      <div className="p-2.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400">
                        <MessageCircle className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="text-xs font-bold text-white group-hover:text-emerald-300 transition-colors">
                          Message on WhatsApp
                        </div>
                        <div className="text-[11px] text-[#9CA3B2]">Direct chat & project file coordination</div>
                      </div>
                    </div>
                    <ArrowUpRight className="w-4 h-4 text-[#9CA3B2] group-hover:text-white transition-colors" />
                  </a>
                )}

                <a
                  href={`https://www.instagram.com/${settings.instagramHandle}/`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between p-4 rounded-2xl border border-white/10 bg-[#101219] hover:border-[#D6B27C]/50 hover:bg-[#15171F] transition-all group"
                >
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 rounded-xl bg-[#181B24] border border-[#D6B27C]/30 text-[#D6B27C]">
                      <Instagram className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-white group-hover:text-[#D6B27C] transition-colors">
                        Direct Message on Instagram
                      </div>
                      <div className="text-[11px] text-[#9CA3B2]">@{settings.instagramHandle}</div>
                    </div>
                  </div>
                  <ArrowUpRight className="w-4 h-4 text-[#9CA3B2] group-hover:text-white transition-colors" />
                </a>

                <a
                  href={`mailto:${settings.contactEmail}?subject=${encodeURIComponent(
                    'Project Query & Files - Drishya'
                  )}&body=${encodeURIComponent(
                    'Hi Harsha,\n\nI explored Drishya Virtual Studio and would like to ask about / share files for an edit.\n\nProject Type: Video Editing / Color Grading / Photo & Poster Design\nPreferred Timeline: \n\nProject Details:\n\nOriginal Files (attach files or paste Google Drive / WeTransfer / Dropbox link here):\n'
                  )}`}
                  className="flex items-start justify-between p-4 sm:p-5 rounded-2xl border border-white/10 bg-[#101219] hover:border-[#D6B27C]/60 hover:bg-[#15171F] transition-all group"
                  aria-label={`Email ${settings.contactEmail} to send files`}
                >
                  <div className="flex items-start gap-3.5">
                    <div className="p-2.5 rounded-xl bg-[#181B24] border border-[#D6B27C]/30 text-[#D6B27C] flex-shrink-0">
                      <Mail className="w-5 h-5" />
                    </div>
                    <div className="space-y-1">
                      <div className="text-xs font-bold text-white group-hover:text-[#D6B27C] transition-colors flex items-center gap-1.5">
                        <span>Direct Email & File Transfer</span>
                        <ArrowUpRight className="w-3.5 h-3.5 text-[#9CA3B2] group-hover:text-white transition-colors" />
                      </div>
                      <div className="text-xs font-mono text-[#D6B27C]">
                        {settings.contactEmail}
                      </div>
                      <p className="text-[11px] text-[#9CA3B2] leading-relaxed pt-1">
                        Send footage, RAW photos, or Google Drive & WeTransfer links directly to Harsha.
                      </p>
                    </div>
                  </div>
                </a>
              </div>
            </div>

            <div className="p-4 rounded-2xl border border-white/10 bg-[#101219] flex items-center gap-3">
              <Clock className="w-5 h-5 text-[#D6B27C] flex-shrink-0" />
              <div className="text-xs text-[#9CA3B2]">
                <strong className="text-white block font-semibold">Personal Studio Review</strong>
                Every project inquiry and raw file brief is reviewed directly by Harsha.
              </div>
            </div>
          </div>

          {/* Right Column: Project Query Form */}
          <div className="lg:col-span-7">
            <div className="rounded-3xl border border-white/10 bg-[#101219] p-6 sm:p-10 shadow-2xl">
              <h3 className="text-xl font-display font-bold text-white mb-2">Send a Query</h3>
              <p className="text-xs text-[#9CA3B2] mb-6">
                Ask about custom timelines, deliverables, or file requirements before booking your slot.
              </p>

              {submittedInquiry ? (
                <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-6 text-left space-y-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-full bg-emerald-500/20 text-emerald-400">
                      <CheckCircle2 className="w-6 h-6" />
                    </div>
                    <div>
                      <h4 className="text-base font-bold text-white">Query Received</h4>
                      <p className="text-xs text-emerald-200">
                        Thank you, {submittedInquiry.name}. Harsha has been notified.
                      </p>
                    </div>
                  </div>

                  <div className="p-4 rounded-xl bg-[#08090D] border border-white/5 space-y-2 text-xs text-[#9CA3B2]">
                    <div className="flex justify-between">
                      <span className="text-white/60">Reference ID:</span>
                      <span className="font-mono text-white">{submittedInquiry.id}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-white/60">Topic:</span>
                      <span className="text-white font-medium">
                        {submittedInquiry.service.replace(/_/g, ' ').toUpperCase()}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSubmittedInquiry(null)}
                    className="w-full py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold text-white transition-colors"
                  >
                    Send Another Query
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                  {errors.form && (
                    <div className="p-3.5 rounded-xl border border-red-500/30 bg-red-500/10 text-xs text-red-300 flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 flex-shrink-0" />
                      <span>{errors.form}</span>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="contact-name" className="block text-xs font-medium text-[#F2F4FF] mb-1">
                        Your Name <span className="text-[#D6B27C]">*</span>
                      </label>
                      <input
                        id="contact-name"
                        type="text"
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        placeholder="e.g. Siddharth Rao"
                        className="w-full rounded-xl border border-white/10 bg-[#08090D] px-4 py-2.5 text-xs text-white placeholder-white/25 focus:border-[#D6B27C] focus:outline-none"
                      />
                      {errors.name && <p className="mt-1 text-[11px] text-red-400">{errors.name}</p>}
                    </div>

                    <div>
                      <label htmlFor="contact-email" className="block text-xs font-medium text-[#F2F4FF] mb-1">
                        Email Address <span className="text-[#D6B27C]">*</span>
                      </label>
                      <input
                        id="contact-email"
                        type="email"
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        placeholder="siddharth@example.com"
                        className="w-full rounded-xl border border-white/10 bg-[#08090D] px-4 py-2.5 text-xs text-white placeholder-white/25 focus:border-[#D6B27C] focus:outline-none"
                      />
                      {errors.email && <p className="mt-1 text-[11px] text-red-400">{errors.email}</p>}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="contact-phone" className="block text-xs font-medium text-[#F2F4FF] mb-1">
                        Phone / WhatsApp <span className="text-[#9CA3B2]">(Optional)</span>
                      </label>
                      <input
                        id="contact-phone"
                        type="tel"
                        value={formData.phone}
                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                        placeholder="+91 98765 43210"
                        className="w-full rounded-xl border border-white/10 bg-[#08090D] px-4 py-2.5 text-xs text-white placeholder-white/25 focus:border-[#D6B27C] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label htmlFor="contact-service" className="block text-xs font-medium text-[#F2F4FF] mb-1">
                        Inquiry Topic <span className="text-[#D6B27C]">*</span>
                      </label>
                      <select
                        id="contact-service"
                        value={formData.service}
                        onChange={(e) => setFormData({ ...formData, service: e.target.value as ServiceType })}
                        className="w-full rounded-xl border border-white/10 bg-[#08090D] px-3 py-2.5 text-xs text-white focus:border-[#D6B27C] focus:outline-none"
                      >
                        <option value="video_editing" className="bg-[#08090D]">Video Editing & Reels</option>
                        <option value="color_grading_vfx" className="bg-[#08090D]">Color Grading, Motion & VFX</option>
                        <option value="poster_photo_editing" className="bg-[#08090D]">Poster & Photo Editing</option>
                        <option value="general_query" className="bg-[#08090D]">General Query</option>
                      </select>
                      {errors.service && <p className="mt-1 text-[11px] text-red-400">{errors.service}</p>}
                    </div>
                  </div>

                  <div>
                    <label htmlFor="contact-deadline" className="block text-xs font-medium text-[#F2F4FF] mb-1">
                      Target Delivery Date <span className="text-[#9CA3B2]">(Optional)</span>
                    </label>
                    <input
                      id="contact-deadline"
                      type="date"
                      value={formData.deadline}
                      onChange={(e) => setFormData({ ...formData, deadline: e.target.value })}
                      className="w-full rounded-xl border border-white/10 bg-[#08090D] px-4 py-2.5 text-xs text-white placeholder-white/25 focus:border-[#D6B27C] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label htmlFor="contact-details" className="block text-xs font-medium text-[#F2F4FF] mb-1">
                      Message & File Notes <span className="text-[#D6B27C]">*</span>
                    </label>
                    <textarea
                      id="contact-details"
                      rows={3}
                      value={formData.details}
                      onChange={(e) => setFormData({ ...formData, details: e.target.value })}
                      placeholder="Describe your footage, editing style, or question..."
                      className="w-full rounded-xl border border-white/10 bg-[#08090D] px-4 py-2.5 text-xs text-white placeholder-white/25 focus:border-[#D6B27C] focus:outline-none resize-none"
                    />
                    <p className="mt-1 text-[11px] text-[#9CA3B2]">
                      Send files directly to{' '}
                      <a href={`mailto:${settings.contactEmail}`} className="text-[#D6B27C] underline">
                        {settings.contactEmail}
                      </a>.
                    </p>
                    {errors.details && <p className="mt-1 text-[11px] text-red-400">{errors.details}</p>}
                  </div>

                  <div>
                    <label htmlFor="contact-ref" className="block text-xs font-medium text-[#F2F4FF] mb-1">
                      Footage / Reference Link <span className="text-[#9CA3B2]">(Optional)</span>
                    </label>
                    <input
                      id="contact-ref"
                      type="url"
                      value={formData.referenceLink}
                      onChange={(e) => setFormData({ ...formData, referenceLink: e.target.value })}
                      placeholder="Google Drive, Dropbox, YouTube, or Instagram link"
                      className="w-full rounded-xl border border-white/10 bg-[#08090D] px-4 py-2.5 text-xs text-white placeholder-white/25 focus:border-[#D6B27C] focus:outline-none"
                    />
                  </div>

                  <div>
                    <TurnstileCaptcha
                      isVerified={!!captchaToken}
                      onVerify={(token) => {
                        setCaptchaToken(token);
                        if (errors.captcha) {
                          setErrors((prev) => {
                            const next = { ...prev };
                            delete next.captcha;
                            return next;
                          });
                        }
                      }}
                    />
                    {errors.captcha && <p className="mt-1 text-[11px] text-red-400">{errors.captcha}</p>}
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full py-3.5 rounded-xl bg-[#D6B27C] hover:bg-[#E2C290] text-xs font-bold text-[#0A0B0F] uppercase tracking-wider active:scale-95 transition-all flex items-center justify-center gap-2"
                  >
                    {isSubmitting ? (
                      <span>Sending Query...</span>
                    ) : (
                      <>
                        <Send className="w-3.5 h-3.5" />
                        <span>Send Query</span>
                      </>
                    )}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
