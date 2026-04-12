'use client';

import { useTypewriter } from '@/hooks/useTypewriter';

interface TypewriterTextProps {
  text: string;
  speed?: number;
  className?: string;
  onComplete?: () => void;
  onClick?: () => void;
}

export function TypewriterText({
  text,
  speed = 25,
  className = '',
  onClick,
}: TypewriterTextProps) {
  const { displayed, isComplete, skip } = useTypewriter(text, speed);

  return (
    <div
      className={`cursor-pointer ${className}`}
      onClick={() => {
        if (!isComplete) {
          skip();
        } else {
          onClick?.();
        }
      }}
    >
      <span>{displayed}</span>
      {!isComplete && (
        <span className="animate-pulse text-[#4a90d9]">_</span>
      )}
      {isComplete && (
        <span className="animate-bounce inline-block ml-1 text-[#4a90d9]">
          &#9660;
        </span>
      )}
    </div>
  );
}
