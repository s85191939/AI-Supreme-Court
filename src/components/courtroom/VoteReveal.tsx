'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ConferenceVote, JusticeId } from '@/types';
import { getJustice, SENIORITY_ORDER } from '@/data/justices';
import { PixelButton } from '@/components/ui/PixelButton';

interface VoteRevealProps {
  votes: ConferenceVote[];
  onComplete: () => void;
}

export function VoteReveal({ votes, onComplete }: VoteRevealProps) {
  const [revealedCount, setRevealedCount] = useState(0);
  const [showSummary, setShowSummary] = useState(false);

  useEffect(() => {
    if (revealedCount >= SENIORITY_ORDER.length) {
      setTimeout(() => setShowSummary(true), 1000);
      return;
    }

    const timer = setTimeout(() => {
      setRevealedCount((c) => c + 1);
    }, 800);

    return () => clearTimeout(timer);
  }, [revealedCount]);

  const getVote = (justiceId: JusticeId) =>
    votes.find((v) => v.justiceId === justiceId);

  const majorityCount = votes.filter((v) => v.vote === votes[0]?.vote).length;
  const majorityVote = majorityCount >= 5
    ? votes[0]?.vote
    : votes.filter((v) => v.vote !== votes[0]?.vote)[0]?.vote;

  const affirmCount = votes.filter((v) => v.vote === 'affirm').length;
  const reverseCount = votes.filter((v) => v.vote === 'reverse').length;
  const majorityDirection = affirmCount >= reverseCount ? 'affirm' : 'reverse';

  return (
    <div className="h-screen w-screen bg-[#05060f] flex flex-col items-center justify-center p-4">
      {/* Conference header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-8 text-center"
      >
        <h2 className="font-pixel text-[12px] text-[#d4a017] mb-2">
          THE CONFERENCE
        </h2>
        <p className="font-retro text-lg text-gray-400">
          The Justices have cast their votes in private conference.
        </p>
      </motion.div>

      {/* Vote grid */}
      <div className="grid grid-cols-3 sm:grid-cols-9 gap-3 sm:gap-4 mb-8 max-w-4xl w-full">
        {SENIORITY_ORDER.map((justiceId, i) => {
          const justice = getJustice(justiceId);
          const vote = getVote(justiceId);
          const isRevealed = i < revealedCount;
          const isAffirm = vote?.vote === 'affirm';
          const isMajority = vote?.vote === majorityDirection;

          return (
            <motion.div
              key={justiceId}
              className="flex flex-col items-center"
              initial={{ opacity: 0.3 }}
              animate={{ opacity: isRevealed ? 1 : 0.3 }}
            >
              {/* Portrait with vote color */}
              <motion.div
                className={`w-14 h-14 sm:w-16 sm:h-16 border-3 rounded-sm flex items-center justify-center text-2xl sm:text-3xl relative overflow-hidden ${
                  isRevealed
                    ? isMajority
                      ? 'border-[#4a90d9] bg-[#4a90d9]/10'
                      : 'border-[#e07020] bg-[#e07020]/10'
                    : 'border-gray-700 bg-[#1a1a2e]'
                }`}
                animate={
                  isRevealed
                    ? {
                        scale: [1, 1.15, 1],
                        borderColor: isMajority ? '#4a90d9' : '#e07020',
                      }
                    : {}
                }
                transition={{ duration: 0.4 }}
              >
                {justice.portraitEmoji}

                {/* Vote indicator flash */}
                <AnimatePresence>
                  {isRevealed && i === revealedCount - 1 && (
                    <motion.div
                      className="absolute inset-0"
                      style={{
                        backgroundColor: isMajority
                          ? 'rgba(74, 144, 217, 0.4)'
                          : 'rgba(224, 112, 32, 0.4)',
                      }}
                      initial={{ opacity: 1 }}
                      animate={{ opacity: 0 }}
                      transition={{ duration: 0.6 }}
                    />
                  )}
                </AnimatePresence>
              </motion.div>

              {/* Name */}
              <span className="font-pixel text-[5px] sm:text-[6px] text-gray-400 mt-1">
                {justice.name.split(' ').pop()}
              </span>

              {/* Vote label */}
              <AnimatePresence>
                {isRevealed && vote && (
                  <motion.span
                    initial={{ opacity: 0, scale: 0 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className={`font-pixel text-[6px] sm:text-[7px] mt-0.5 ${
                      isMajority ? 'text-[#4a90d9]' : 'text-[#e07020]'
                    }`}
                  >
                    {vote.vote === 'affirm' ? 'AFFIRM' : vote.vote === 'reverse' ? 'REVERSE' : 'V&R'}
                  </motion.span>
                )}
              </AnimatePresence>
            </motion.div>
          );
        })}
      </div>

      {/* Tally */}
      <AnimatePresence>
        {revealedCount > 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex gap-8 mb-6 font-pixel text-sm"
          >
            <div className="text-[#4a90d9]">
              AFFIRM: {votes.filter((v) => v.vote === 'affirm').slice(0, revealedCount).length}
            </div>
            <div className="text-[#e07020]">
              REVERSE: {votes.filter((v) => v.vote === 'reverse').slice(0, revealedCount).length}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Summary */}
      <AnimatePresence>
        {showSummary && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-center"
          >
            <div className="font-pixel text-lg text-[#d4a017] mb-2">
              {affirmCount}-{reverseCount}
            </div>
            <div className="font-pixel text-[10px] text-white mb-1">
              JUDGMENT: {majorityDirection === 'affirm' ? 'AFFIRMED' : 'REVERSED'}
            </div>
            <p className="font-retro text-base text-gray-400 mb-6 max-w-md">
              The judgment of the lower court is{' '}
              {majorityDirection === 'affirm' ? 'affirmed' : 'reversed'} by a vote of{' '}
              {Math.max(affirmCount, reverseCount)} to{' '}
              {Math.min(affirmCount, reverseCount)}.
            </p>

            <PixelButton variant="golden" onClick={onComplete}>
              Read the Opinions
            </PixelButton>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
