import React from 'react';
import { X, ShieldAlert, Award, FileText, CheckCircle2 } from 'lucide-react';

interface TermsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const TermsModal: React.FC<TermsModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
      <div className="relative w-full max-w-2xl max-h-[85vh] flex flex-col rounded-2xl border border-white/10 bg-[#0F0F1A] shadow-2xl text-left overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-white/10 bg-[#07070D]">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-[#D6B27C]/10 text-[#D6B27C]">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-white font-display">Terms of Service & Studio Policy</h3>
              <p className="text-xs text-[#9AA0B8]">Drishya Virtual Editing Studio • Harsha</p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close Terms modal"
            className="p-1.5 rounded-lg text-[#9AA0B8] hover:text-white hover:bg-white/5 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 text-xs text-[#9AA0B8] leading-relaxed">
          <section>
            <h4 className="text-sm font-semibold text-white mb-2 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-[#D6B27C]" />
              1. General Engagement & Service Scope
            </h4>
            <p>
              Drishya is directed by Harsha. By engaging Drishya for video editing, color grading, VFX, poster art, or photo retouching, clients agree to provide necessary raw assets and adhere to payment milestones agreed upon in the project quote.
            </p>
          </section>

          <section>
            <h4 className="text-sm font-semibold text-white mb-2 flex items-center gap-1.5">
              <Award className="w-4 h-4 text-[#D6B27C]" />
              2. Booking Slots & 50% Advance Verification
            </h4>
            <div className="p-3.5 rounded-xl border border-[#D6B27C]/25 bg-[#D6B27C]/5 space-y-2 text-white/90">
              <p className="font-medium text-white">
                Transparent Studio Reservation Terms:
              </p>
              <ul className="list-disc pl-4 space-y-1 text-xs text-[#9AA0B8]">
                <li><strong className="text-white">Slot Hold:</strong> Editing slots are locked once Harsha manually verifies your 50% advance transfer or confirms custom project scope.</li>
                <li><strong className="text-white">Original Footage:</strong> Raw clips, audio stems, and briefs are transferred outside the site via direct email or cloud link after booking.</li>
                <li><strong className="text-white">Balance Milestone:</strong> Remaining balance is settled upon preview approval prior to final unwatermarked master delivery.</li>
              </ul>
            </div>
          </section>

          <section>
            <h4 className="text-sm font-semibold text-white mb-2 flex items-center gap-1.5">
              <ShieldAlert className="w-4 h-4 text-[#D6B27C]" />
              3. Revision Policy & Asset Delivery
            </h4>
            <p>
              Every custom project includes 2 complimentary revision cycles. Additional revisions outside the agreed brief are billed at standard hourly or task-based studio rates. Final master files (4K ProRes, H.264/265, CMYK prints) are delivered upon receipt of full milestone payment.
            </p>
          </section>

          <section>
            <h4 className="text-sm font-semibold text-white mb-2">4. Intellectual Property & Portfolio Rights</h4>
            <p>
              Unless an exclusive NDA is executed in writing prior to kickoff, Drishya reserves the right to display completed cuts, posters, and before/after breakdowns in public portfolio showreels and case studies.
            </p>
          </section>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-white/10 bg-[#07070D] flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold text-white transition-colors"
          >
            I Understand & Agree
          </button>
        </div>
      </div>
    </div>
  );
};
