'use client';

import { motion } from 'framer-motion';

interface HealthBarProps {
  value: number;
  maxValue?: number;
  label?: string;
  className?: string;
}

export function HealthBar({
  value,
  maxValue = 100,
  label = "JUDGE'S PATIENCE",
  className = '',
}: HealthBarProps) {
  const percentage = Math.max(0, Math.min(100, (value / maxValue) * 100));

  const getColor = () => {
    if (percentage > 60) return '#68d391';
    if (percentage > 30) return '#ecc94b';
    return '#fc8181';
  };

  return (
    <div className={`font-pixel ${className}`}>
      <div className="flex justify-between items-center mb-1">
        <span className="text-[8px] text-gray-400 uppercase tracking-wider">
          {label}
        </span>
        <span className="text-[8px]" style={{ color: getColor() }}>
          {Math.round(percentage)}%
        </span>
      </div>
      <div className="h-4 border-2 border-gray-600 bg-[#1a1a2e] rounded-sm overflow-hidden">
        <motion.div
          className="h-full rounded-sm"
          style={{ backgroundColor: getColor() }}
          initial={{ width: '100%' }}
          animate={{ width: `${percentage}%` }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
        />
      </div>
    </div>
  );
}
