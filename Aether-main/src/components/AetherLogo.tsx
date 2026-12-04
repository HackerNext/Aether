import React from 'react';

interface AetherLogoProps {
  className?: string;
  animate?: boolean;
}

export const AetherLogo: React.FC<AetherLogoProps> = ({
  className = 'w-9 h-6',
  animate = false,
}) => (
  <svg
    viewBox="0 0 120 76"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-label="AETHER"
  >
    <defs>
      <linearGradient id="aetherStrokeGrad" x1="6" y1="54" x2="114" y2="22" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#059669" />
        <stop offset="55%" stopColor="#00D084" />
        <stop offset="100%" stopColor="#34D399" />
      </linearGradient>
    </defs>

    <path
      d="M6 54 C20 49 30 37 38 26 L44 37 L56 10 L65 29 L73 48 C75 51 79 50 81 45 L84 39 L88 47 L93 21 L98 64 L103 45 C105 42 110 43 115 44"
      stroke="url(#aetherStrokeGrad)"
      strokeWidth="4.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={animate ? 'aether-logo-draw' : undefined}
    />
    <path
      d="M22 49 C34 45 43 40 50 28"
      stroke="#00D084"
      strokeOpacity="0.68"
      strokeWidth="2.5"
      strokeLinecap="round"
      className={animate ? 'aether-logo-draw-accent' : undefined}
    />
  </svg>
);
