import React, { useState } from 'react';
import { Instagram, Heart, ArrowUp } from 'lucide-react';
import { BrandLogo } from './BrandLogo.tsx';
import { ObfuscatedEmail } from './ObfuscatedEmail.tsx';
import { TermsModal } from '../modals/TermsModal.tsx';
import { PrivacyModal } from '../modals/PrivacyModal.tsx';
import { useStudio } from '../../context/StudioContext.tsx';

interface FooterProps {
  onOpenAdmin?: () => void;
}

export const Footer: React.FC<FooterProps> = ({ onOpenAdmin }) => {
  const { settings } = useStudio();
  const [showTerms, setShowTerms] = useState(false);
  const [showPrivacy, setShowPrivacy] = useState(false);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="border-t border-white/10 bg-[#08090D] pt-14 pb-10 relative text-xs text-[#9CA3B2]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10 mb-10">
          {/* Brand & Direct Channels */}
          <div className="space-y-4 md:col-span-2">
            <BrandLogo size="md" />
            <p className="text-sm text-white/85 font-display font-medium max-w-sm">
              "See your story differently."
            </p>
            <p className="text-xs text-[#9CA3B2] max-w-md leading-relaxed">
              Drishya Virtual Editing Studio by Harsha — cinematic video editing, color grading, VFX, poster key art, and photo retouching.
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <a
                href={`https://www.instagram.com/${settings.instagramHandle}/`}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Instagram handle @${settings.instagramHandle}`}
                className="flex items-center gap-2 px-3 py-1.5 rounded-xl border border-white/10 bg-[#101219] text-[#C9CDD6] hover:text-[#D6B27C] hover:border-[#D6B27C]/45 transition-colors"
              >
                <Instagram className="w-4 h-4" />
                <span>@{settings.instagramHandle}</span>
              </a>
              <ObfuscatedEmail />
            </div>
          </div>

          {/* Studio Navigation */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-white mb-4">
              Studio
            </h4>
            <ul className="space-y-2.5">
              <li>
                <a href="#virtual-studio" className="hover:text-[#D6B27C] transition-colors">
                  3D Virtual Studio
                </a>
              </li>
              <li>
                <a href="#portfolio" className="hover:text-[#D6B27C] transition-colors">
                  My Work
                </a>
              </li>
              <li>
                <a href="#booking" className="hover:text-[#D6B27C] transition-colors font-medium">
                  Book Slot
                </a>
              </li>
              <li>
                <a href="#contact" className="hover:text-[#D6B27C] transition-colors">
                  Contact & Queries
                </a>
              </li>
            </ul>
          </div>

          {/* Legal & Owner Portal */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-white mb-4">
              Legal & Portal
            </h4>
            <ul className="space-y-2.5">
              <li>
                <button
                  type="button"
                  onClick={() => setShowTerms(true)}
                  className="hover:text-white transition-colors text-left"
                >
                  Terms of Service
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setShowPrivacy(true)}
                  className="hover:text-white transition-colors text-left"
                >
                  Privacy & Media Security
                </button>
              </li>
              <li className="pt-2">
                <a
                  href="#admin"
                  onClick={(e) => {
                    if (onOpenAdmin) {
                      e.preventDefault();
                      onOpenAdmin();
                    }
                  }}
                  className="text-[11px] text-[#9CA3B2]/70 hover:text-[#D6B27C] transition-colors"
                >
                  Owner Studio Control
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="pt-8 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px]">
          <p>© {new Date().getFullYear()} Drishya by Harsha. All rights reserved.</p>
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1 text-[#9CA3B2]">
              Crafted with <Heart className="w-3 h-3 text-[#D6B27C] fill-[#D6B27C]" /> in India
            </span>
            <button
              type="button"
              onClick={scrollToTop}
              aria-label="Scroll back to top"
              className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-white transition-colors"
            >
              <ArrowUp className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      <TermsModal isOpen={showTerms} onClose={() => setShowTerms(false)} />
      <PrivacyModal isOpen={showPrivacy} onClose={() => setShowPrivacy(false)} />
    </footer>
  );
};
