'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { useEffect } from 'react';

interface ObjectionSlamProps {
  type: 'objection' | 'hold_it' | 'take_that' | 'order';
  visible: boolean;
  onComplete: () => void;
}

const slamConfig = {
  objection: {
    text: 'OBJECTION!',
    color: '#e53e3e',
    bg: 'from-red-900/90 to-red-800/90',
  },
  hold_it: {
    text: 'HOLD IT!',
    color: '#ecc94b',
    bg: 'from-yellow-900/90 to-yellow-800/90',
  },
  take_that: {
    text: 'TAKE THAT!',
    color: '#4a90d9',
    bg: 'from-blue-900/90 to-blue-800/90',
  },
  order: {
    text: 'ORDER!',
    color: '#d4a017',
    bg: 'from-yellow-900/90 to-orange-800/90',
  },
};

export function ObjectionSlam({ type, visible, onComplete }: ObjectionSlamProps) {
  const config = slamConfig[type];

  useEffect(() => {
    if (visible) {
      const timer = setTimeout(onComplete, 1500);
      return () => clearTimeout(timer);
    }
  }, [visible, onComplete]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          className={`fixed inset-0 z-40 flex items-center justify-center bg-gradient-to-b ${config.bg}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.1 }}
        >
          {/* Speed lines */}
          <div className="absolute inset-0 overflow-hidden">
            {Array.from({ length: 20 }).map((_, i) => (
              <motion.div
                key={i}
                className="absolute bg-white/10"
                style={{
                  width: '2px',
                  height: '200%',
                  left: `${(i / 20) * 100}%`,
                  top: '-50%',
                  transform: `rotate(${-10 + Math.random() * 20}deg)`,
                }}
                initial={{ opacity: 0 }}
                animate={{ opacity: [0, 0.5, 0] }}
                transition={{ duration: 0.5, delay: i * 0.02 }}
              />
            ))}
          </div>

          {/* Main text */}
          <motion.div
            className="animate-shake"
            initial={{ scale: 4, opacity: 0, rotate: -5 }}
            animate={{ scale: 1, opacity: 1, rotate: 0 }}
            transition={{
              type: 'spring',
              stiffness: 500,
              damping: 25,
              duration: 0.3,
            }}
          >
            <h1
              className="font-pixel text-4xl sm:text-6xl lg:text-8xl text-glow select-none"
              style={{ color: config.color }}
            >
              {config.text}
            </h1>
          </motion.div>

          {/* Flash overlay */}
          <motion.div
            className="absolute inset-0 bg-white pointer-events-none"
            initial={{ opacity: 0.8 }}
            animate={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
