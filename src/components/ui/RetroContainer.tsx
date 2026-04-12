'use client';

import { ReactNode } from 'react';

interface RetroContainerProps {
  title?: string;
  children: ReactNode;
  className?: string;
  variant?: 'default' | 'dark' | 'golden';
}

const variants = {
  default: {
    border: 'border-[#4a90d9]',
    titleBg: 'bg-gradient-to-r from-[#1a365d] to-[#2c5282]',
    bg: 'bg-[#0a0e27]',
    shadow: 'shadow-[0_0_20px_rgba(74,144,217,0.3)]',
  },
  dark: {
    border: 'border-[#333]',
    titleBg: 'bg-gradient-to-r from-[#1a1a2e] to-[#16213e]',
    bg: 'bg-[#0a0a0a]',
    shadow: 'shadow-[0_0_10px_rgba(0,0,0,0.5)]',
  },
  golden: {
    border: 'border-[#d4a017]',
    titleBg: 'bg-gradient-to-r from-[#5a3e1b] to-[#8b6914]',
    bg: 'bg-[#1a1408]',
    shadow: 'shadow-[0_0_20px_rgba(212,160,23,0.3)]',
  },
};

export function RetroContainer({
  title,
  children,
  className = '',
  variant = 'default',
}: RetroContainerProps) {
  const v = variants[variant];

  return (
    <div
      className={`${v.border} ${v.bg} ${v.shadow} border-2 rounded-sm ${className}`}
      style={{ imageRendering: 'pixelated' }}
    >
      {title && (
        <div
          className={`${v.titleBg} px-3 py-1.5 border-b ${v.border} flex items-center gap-2`}
        >
          <div className="flex gap-1">
            <div className="w-2.5 h-2.5 rounded-full bg-red-500" />
            <div className="w-2.5 h-2.5 rounded-full bg-yellow-500" />
            <div className="w-2.5 h-2.5 rounded-full bg-green-500" />
          </div>
          <span className="font-pixel text-[10px] text-white uppercase tracking-wider">
            {title}
          </span>
        </div>
      )}
      <div className="p-4">{children}</div>
    </div>
  );
}
