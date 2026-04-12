'use client';

import { motion } from 'framer-motion';
import { CaseResult, CaseData } from '@/types';
import { getJustice, SENIORITY_ORDER } from '@/data/justices';
import { RetroContainer } from '@/components/ui/RetroContainer';
import { PixelButton } from '@/components/ui/PixelButton';

interface ResultsScreenProps {
  result: CaseResult;
  caseData: CaseData;
  onPlayAgain: () => void;
  onMainMenu: () => void;
}

export function ResultsScreen({ result, caseData, onPlayAgain, onMainMenu }: ResultsScreenProps) {
  const affirmCount = result.votes.filter((v) => v.vote === 'affirm').length;
  const reverseCount = result.votes.filter((v) => v.vote === 'reverse').length;
  const majorityAuthor = getJustice(result.majorityAuthor);
  const dissentAuthor = result.dissentAuthor ? getJustice(result.dissentAuthor) : null;

  return (
    <div className="h-screen w-screen bg-retro-gradient flex flex-col items-center justify-center p-4 overflow-auto">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="max-w-2xl w-full space-y-6"
      >
        {/* Victory banner */}
        <div className="text-center mb-6">
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', stiffness: 200, delay: 0.2 }}
          >
            <h1 className="font-pixel text-2xl text-[#d4a017] text-glow mb-2">
              CASE COMPLETE
            </h1>
          </motion.div>
          <p className="font-pixel text-[10px] text-white">
            {caseData.name}
          </p>
          <p className="font-retro text-lg text-gray-400 mt-1">
            {caseData.docketNumber}
          </p>
        </div>

        {/* Score card */}
        <RetroContainer title="Case Summary" variant="golden">
          <div className="space-y-4">
            {/* Vote tally */}
            <div className="text-center">
              <div className="font-pixel text-2xl text-[#d4a017] mb-1">
                {Math.max(affirmCount, reverseCount)}-{Math.min(affirmCount, reverseCount)}
              </div>
              <div className="font-pixel text-[10px] text-white">
                {affirmCount >= reverseCount ? 'AFFIRMED' : 'REVERSED'}
              </div>
            </div>

            {/* Vote breakdown */}
            <div className="grid grid-cols-9 gap-1">
              {SENIORITY_ORDER.map((justiceId) => {
                const justice = getJustice(justiceId);
                const vote = result.votes.find((v) => v.justiceId === justiceId);
                const isMajority =
                  vote?.vote === (affirmCount >= reverseCount ? 'affirm' : 'reverse');
                return (
                  <div key={justiceId} className="text-center">
                    <div
                      className={`text-lg mx-auto w-8 h-8 flex items-center justify-center rounded-sm border ${
                        isMajority
                          ? 'border-[#4a90d9] bg-[#4a90d9]/10'
                          : 'border-[#e07020] bg-[#e07020]/10'
                      }`}
                    >
                      {justice.portraitEmoji}
                    </div>
                    <div className="font-pixel text-[4px] text-gray-500 mt-0.5">
                      {justice.name.split(' ').pop()}
                    </div>
                    <div
                      className={`font-pixel text-[5px] ${
                        isMajority ? 'text-[#4a90d9]' : 'text-[#e07020]'
                      }`}
                    >
                      {vote?.vote === 'affirm' ? 'AFF' : 'REV'}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Opinion authors */}
            <div className="grid grid-cols-2 gap-4">
              <div className="p-3 border border-[#4a90d9]/30 rounded-sm">
                <span className="font-pixel text-[7px] text-[#4a90d9]">
                  MAJORITY AUTHOR
                </span>
                <div className="flex items-center gap-2 mt-1">
                  <span className="text-xl">{majorityAuthor.portraitEmoji}</span>
                  <span className="font-retro text-base text-gray-300">
                    {majorityAuthor.name}
                  </span>
                </div>
              </div>
              {dissentAuthor && (
                <div className="p-3 border border-[#e07020]/30 rounded-sm">
                  <span className="font-pixel text-[7px] text-[#e07020]">
                    DISSENT AUTHOR
                  </span>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-xl">{dissentAuthor.portraitEmoji}</span>
                    <span className="font-retro text-base text-gray-300">
                      {dissentAuthor.name}
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Stats */}
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="p-2 bg-[#1a1a2e] rounded-sm">
                <div className="font-pixel text-[14px] text-[#d4a017]">
                  {result.opinions.length}
                </div>
                <div className="font-pixel text-[6px] text-gray-500">OPINIONS</div>
              </div>
              <div className="p-2 bg-[#1a1a2e] rounded-sm">
                <div className="font-pixel text-[14px] text-[#d4a017]">
                  {result.opinions.filter((o) => o.type === 'concurrence').length}
                </div>
                <div className="font-pixel text-[6px] text-gray-500">CONCURRENCES</div>
              </div>
              <div className="p-2 bg-[#1a1a2e] rounded-sm">
                <div className="font-pixel text-[14px] text-[#d4a017]">
                  {result.votes.filter((v) => v.wantsToWriteSeparately).length}
                </div>
                <div className="font-pixel text-[6px] text-gray-500">SEPARATE WRITINGS</div>
              </div>
            </div>
          </div>
        </RetroContainer>

        {/* Actions */}
        <div className="flex justify-center gap-4">
          <PixelButton variant="primary" onClick={onPlayAgain}>
            New Case
          </PixelButton>
          <PixelButton variant="golden" onClick={onMainMenu}>
            Main Menu
          </PixelButton>
        </div>

        <p className="font-pixel text-[6px] text-gray-600 text-center">
          AI SUPREME COURT v1.0 - CAPSTONE PROJECT 2026
        </p>
      </motion.div>
    </div>
  );
}
