'use client';

import { ButtonHTMLAttributes } from 'react';

interface PixelButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'golden';
  size?: 'sm' | 'md' | 'lg';
}

const variantStyles = {
  primary:
    'bg-[#4a90d9] hover:bg-[#63b3ed] text-white border-[#2c5282] shadow-[inset_0_-3px_0_rgba(0,0,0,0.3)]',
  secondary:
    'bg-[#2d3748] hover:bg-[#4a5568] text-gray-200 border-[#1a202c] shadow-[inset_0_-3px_0_rgba(0,0,0,0.3)]',
  danger:
    'bg-[#c53030] hover:bg-[#e53e3e] text-white border-[#742a2a] shadow-[inset_0_-3px_0_rgba(0,0,0,0.3)]',
  golden:
    'bg-[#d4a017] hover:bg-[#ecc94b] text-[#1a1408] border-[#8b6914] shadow-[inset_0_-3px_0_rgba(0,0,0,0.3)]',
};

const sizeStyles = {
  sm: 'px-3 py-1 text-[8px]',
  md: 'px-5 py-2 text-[10px]',
  lg: 'px-8 py-3 text-[12px]',
};

export function PixelButton({
  variant = 'primary',
  size = 'md',
  className = '',
  children,
  ...props
}: PixelButtonProps) {
  return (
    <button
      className={`
        font-pixel uppercase tracking-wider border-2 rounded-sm
        transition-all duration-100 cursor-pointer
        active:translate-y-[2px] active:shadow-none
        disabled:opacity-50 disabled:cursor-not-allowed disabled:active:translate-y-0
        ${variantStyles[variant]}
        ${sizeStyles[size]}
        ${className}
      `}
      {...props}
    >
      {children}
    </button>
  );
}
