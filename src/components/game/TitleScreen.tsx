'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { PixelButton } from '@/components/ui/PixelButton';

interface TitleScreenProps {
  onStart: () => void;
}

const bootLines = [
  'SCOTUS-OS v1.0 (c) 2026',
  'Initializing judicial neural networks...',
  'Loading 9 justice personality matrices...',
  'Calibrating originalism/pragmatism spectrum...',
  'Importing 230+ years of constitutional precedent...',
  'Compiling oral argument transcripts...',
  'Cross-referencing voting patterns...',
  'Activating conference room simulator...',
  '',
  'ALL SYSTEMS NOMINAL.',
  '',
  'Press START to approach the bench.',
];

export function TitleScreen({ onStart }: TitleScreenProps) {
  const [bootPhase, setBootPhase] = useState<'booting' | 'title'>('booting');
  const [visibleLines, setVisibleLines] = useState<number>(0);

  useEffect(() => {
    if (bootPhase !== 'booting') return;

    const interval = setInterval(() => {
      setVisibleLines((v) => {
        if (v >= bootLines.length) {
          clearInterval(interval);
          setTimeout(() => setBootPhase('title'), 800);
          return v;
        }
        return v + 1;
      });
    }, 200);

    return () => clearInterval(interval);
  }, [bootPhase]);

  return (
    <div className="h-screen w-screen flex items-center justify-center bg-[#05060f] screen-glow">
      <AnimatePresence mode="wait">
        {bootPhase === 'booting' ? (
          <motion.div
            key="boot"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="max-w-2xl w-full px-8 cursor-pointer"
            onClick={() => setBootPhase('title')}
          >
            <div className="font-mono text-green-400 text-sm leading-relaxed">
              {bootLines.slice(0, visibleLines).map((line, i) => (
                <div key={i} className="animate-flicker">
                  {line === '' ? <br /> : (
                    <>
                      <span className="text-green-600">{'>'}</span> {line}
                    </>
                  )}
                </div>
              ))}
              {visibleLines < bootLines.length && (
                <span className="animate-cursor text-green-400">_</span>
              )}
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="title"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8, ease: 'easeOut' }}
            className="text-center flex flex-col items-center"
          >
            {/* Stars background */}
            <div className="fixed inset-0 overflow-hidden pointer-events-none">
              {Array.from({ length: 50 }).map((_, i) => (
                <div
                  key={i}
                  className="star"
                  style={{
                    left: `${Math.random() * 100}%`,
                    top: `${Math.random() * 100}%`,
                    '--duration': `${2 + Math.random() * 4}s`,
                    '--delay': `${Math.random() * 3}s`,
                  } as React.CSSProperties}
                />
              ))}
            </div>

            {/* Court building ASCII art */}
            <motion.pre
              className="text-[#c4b5a0] text-[8px] sm:text-[10px] leading-none mb-6 font-mono"
              initial={{ y: -20 }}
              animate={{ y: 0 }}
              transition={{ delay: 0.3 }}
            >
{`
          _______________________________________________
         /                                               \\
        /    EQUAL JUSTICE UNDER LAW                       \\
       /___________________________________________________\\
       |  ||   ||   ||   ||   ||   ||   ||   ||   ||  ||   |
       |  ||   ||   ||   ||   ||   ||   ||   ||   ||  ||   |
       |  ||   ||   ||   ||   ||   ||   ||   ||   ||  ||   |
       |  ||   ||   ||   ||   ||   ||   ||   ||   ||  ||   |
       |  ||   ||   ||   ||   ||   ||   ||   ||   ||  ||   |
       |__||___||___||___||___||___||___||___||___||__||___|
       |___________________________________________________|
      /  _______________________________________________   \\
     /  /                                               \\   \\
    /__/_________________________________________________\\___\\
`}
            </motion.pre>

            {/* Title */}
            <motion.h1
              className="font-pixel text-2xl sm:text-4xl text-[#d4a017] text-glow mb-2"
              initial={{ scale: 0.5 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.5, type: 'spring', stiffness: 200 }}
            >
              AI SUPREME
            </motion.h1>
            <motion.h1
              className="font-pixel text-3xl sm:text-5xl text-white text-glow mb-4"
              initial={{ scale: 0.5 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.7, type: 'spring', stiffness: 200 }}
            >
              COURT
            </motion.h1>

            <motion.p
              className="font-pixel text-[8px] text-[#4a90d9] mb-2"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 1 }}
            >
              ~ JUSTICE SIMULATOR 2026 ~
            </motion.p>

            <motion.p
              className="font-retro text-lg text-gray-400 mb-8 max-w-md"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 1.2 }}
            >
              Explore the Supreme Court. Talk to the Justices.
              <br />
              Present your case. Shape the law of the land.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 1.5 }}
            >
              <PixelButton variant="golden" size="lg" onClick={onStart}>
                START GAME
              </PixelButton>
            </motion.div>

            <motion.p
              className="font-pixel text-[6px] text-gray-600 mt-8"
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.5 }}
              transition={{ delay: 2 }}
            >
              Capstone Project 2026 - Alan, Jay, Jason, Sanjit
            </motion.p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
