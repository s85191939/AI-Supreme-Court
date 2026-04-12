'use client';

import { useState, useCallback } from 'react';
import { DialogueLine } from '@/types';

export function useDialogue(lines: DialogueLine[]) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isActive, setIsActive] = useState(false);

  const currentLine = isActive && currentIndex < lines.length ? lines[currentIndex] : null;
  const isComplete = currentIndex >= lines.length;

  const start = useCallback(() => {
    setCurrentIndex(0);
    setIsActive(true);
  }, []);

  const advance = useCallback(() => {
    if (currentIndex < lines.length - 1) {
      setCurrentIndex((i) => i + 1);
    } else {
      setIsActive(false);
    }
  }, [currentIndex, lines.length]);

  const reset = useCallback(() => {
    setCurrentIndex(0);
    setIsActive(false);
  }, []);

  return { currentLine, isComplete, isActive, start, advance, reset };
}
