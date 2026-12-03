import React from 'react';

interface GoodFoodLogoProps {
  size?: number;
  showWord?: boolean;
}

export const GoodFoodLogo: React.FC<GoodFoodLogoProps> = ({ size = 36, showWord = true }) => {
  return (
    <span className="inline-flex items-center gap-2.5 select-none whitespace-nowrap shrink-0">
      <span
        style={{ width: size, height: size, borderRadius: Math.round(size * 0.28) }}
        className="inline-flex items-center justify-center bg-[#F5297F] shrink-0"
        aria-hidden="true"
      >
        <svg viewBox="0 0 40 40" className="w-[70%] h-[70%] text-white fill-current">
          <path d="M8 25c0-6.627 5.373-12 12-12s12 5.373 12 12H8z" />
          <circle cx="20" cy="10" r="2.3" />
          <rect x="6" y="27" width="28" height="3.2" rx="1.6" />
        </svg>
      </span>
      {showWord && (
        <span
          style={{ fontSize: Math.round(size * 0.6) }}
          className="font-extrabold tracking-tight leading-none"
        >
          <span className="text-[#071C46] dark:text-[#F8FAFC]">GOOD</span>
          <span className="text-[#F5297F]">FOOD</span>
        </span>
      )}
    </span>
  );
};
