import React from 'react';
import { useStudio } from '../../context/StudioContext.tsx';
import { StudioSceneCanvas } from '../studio3d/StudioSceneCanvas.tsx';

interface HeroProps {
  onOpenDesktop: () => void;
  onOpenLaptop: () => void;
  onOpenPhone: () => void;
  overlayActive: boolean;
  returnOverviewSignal: number;
}

export const Hero: React.FC<HeroProps> = ({
  onOpenDesktop,
  onOpenLaptop,
  onOpenPhone,
  overlayActive,
  returnOverviewSignal,
}) => {
  const { settings } = useStudio();

  return (
    <section
      id="virtual-studio"
      className="relative pt-4 pb-8 lg:pt-5 lg:pb-10 bg-[#08090D]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
        {/* Quiet Editorial Studio Masthead */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <p className="text-[11px] font-mono uppercase tracking-[0.22em] text-[#D6B27C]">
              Drishya Virtual Editing Studio • By Harsha
            </p>
            <h1 className="text-2xl sm:text-4xl font-display font-bold tracking-tight text-white mt-1">
              {settings.heroHeadline || 'See your story differently.'}
            </h1>
          </div>
          <p className="text-xs text-[#9CA3B2] max-w-md leading-relaxed">
            Explore the 3D desk in full 360° and select the monitor, laptop, or smartphone to browse workflows and book your editing slot.
          </p>
        </div>

        {/* Full-Stage Uncluttered 3D Virtual Editing Studio */}
        <div className="h-[64vh] min-h-[460px] lg:h-[74vh] max-h-[760px]">
          <StudioSceneCanvas
            onOpenDesktop={onOpenDesktop}
            onOpenLaptop={onOpenLaptop}
            onOpenPhone={onOpenPhone}
            overlayActive={overlayActive}
            returnOverviewSignal={returnOverviewSignal}
          />
        </div>
      </div>
    </section>
  );
};
