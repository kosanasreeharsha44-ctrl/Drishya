import React from 'react';

interface BrandLogoProps {
  className?: string;
  showWordmark?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  className = '',
  showWordmark = true,
  size = 'md',
}) => {
  const iconSizes = {
    sm: 'w-7 h-7',
    md: 'w-9 h-9',
    lg: 'w-12 h-12',
  };

  const textSizes = {
    sm: 'text-base',
    md: 'text-xl',
    lg: 'text-2xl',
  };

  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      {/* Metallic Silver & Champagne D + Lens Emblem */}
      <div className={`relative ${iconSizes[size]} flex-shrink-0 group`}>
        <svg
          viewBox="0 0 100 100"
          className="relative w-full h-full"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <rect width="100" height="100" rx="22" fill="#101219" stroke="rgba(214,178,124,0.35)" strokeWidth="2.5" />

          <path
            d="M 28 22 L 50 22 C 72 22 82 35 82 50 C 82 65 72 78 50 78 L 28 78 Z"
            stroke="url(#studioDGrad)"
            strokeWidth="7"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          <path
            d="M 37 50 C 44 40 56 40 63 50 C 56 60 44 60 37 50 Z"
            stroke="#C9CDD6"
            strokeWidth="4"
            strokeLinecap="round"
          />

          <circle cx="50" cy="50" r="5" fill="#D6B27C" />
          <circle cx="52" cy="48" r="1.5" fill="#FFFFFF" />

          <defs>
            <linearGradient id="studioDGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#E6C798" />
              <stop offset="50%" stopColor="#C9CDD6" />
              <stop offset="100%" stopColor="#8E795B" />
            </linearGradient>
          </defs>
        </svg>
      </div>

      {showWordmark && (
        <span
          className={`font-display font-extrabold tracking-wider bg-gradient-to-r from-white via-[#EAECEF] to-[#9CA3B2] bg-clip-text text-transparent uppercase ${textSizes[size]}`}
        >
          Drishya
        </span>
      )}
    </div>
  );
};
