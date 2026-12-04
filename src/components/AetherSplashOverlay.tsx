import React, { useEffect, useState } from 'react';
import { AetherLogo } from './AetherLogo';

interface AetherSplashOverlayProps {
  onComplete?: () => void;
}

export const AetherSplashOverlay: React.FC<AetherSplashOverlayProps> = ({ onComplete }) => {
  const [phase, setPhase] = useState<'in' | 'out' | 'done'>('in');

  useEffect(() => {
    const t1 = window.setTimeout(() => setPhase('out'), 760);
    const t2 = window.setTimeout(() => {
      setPhase('done');
      onComplete?.();
    }, 1140);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [onComplete]);

  if (phase === 'done') return null;

  return (
    <div
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#07090D] ${
        phase === 'out' ? 'aether-splash-out' : ''
      }`}
    >
      <div className="pointer-events-none absolute h-56 w-56 rounded-full bg-emerald-500/10 blur-3xl" />
      <AetherLogo className="relative h-20 w-32 drop-shadow-[0_0_24px_rgba(0,208,132,0.4)]" animate />
      <span className="aether-splash-wordmark mt-4 text-xs font-bold uppercase tracking-[0.42em] text-slate-200">
        AETHER
      </span>
    </div>
  );
};
