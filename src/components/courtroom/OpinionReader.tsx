'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { CaseResult, OpinionDraft, OpinionType } from '@/types';
import { getJustice } from '@/data/justices';
import { PixelButton } from '@/components/ui/PixelButton';
import { RetroContainer } from '@/components/ui/RetroContainer';

interface OpinionReaderProps {
  result: CaseResult;
  caseName: string;
  docketNumber: string;
  onComplete: () => void;
}

const tabLabels: Record<OpinionType, string> = {
  majority: 'Majority',
  concurrence: 'Concurrence',
  dissent: 'Dissent',
  concurrence_in_part: 'Concur. in Part',
};

export function OpinionReader({ result, caseName, docketNumber, onComplete }: OpinionReaderProps) {
  const [activeTab, setActiveTab] = useState<number>(0);
  const opinion = result.opinions[activeTab];

  if (!opinion) return null;

  const author = getJustice(opinion.authorId);
  const joinedByNames = opinion.joinedBy.map(
    (id) => getJustice(id).name.split(' ').pop()
  );

  const affirmCount = result.votes.filter((v) => v.vote === 'affirm').length;
  const reverseCount = result.votes.filter((v) => v.vote === 'reverse').length;

  return (
    <div className="h-screen w-screen bg-[#0f0e0a] flex flex-col">
      {/* Slip opinion header */}
      <div className="bg-[#1a1810] border-b border-[#3a3520] p-4 text-center">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          <p className="font-retro text-sm text-[#8b7355]">
            SUPREME COURT OF THE UNITED STATES
          </p>
          <div className="my-2 border-t border-[#3a3520]" />
          <p className="font-retro text-lg text-[#c4b5a0]">
            {caseName}
          </p>
          <p className="font-retro text-sm text-[#8b7355]">
            No. {docketNumber}
          </p>
          <p className="font-retro text-xs text-[#6b5b45] mt-1">
            [{Math.max(affirmCount, reverseCount)}-{Math.min(affirmCount, reverseCount)}{' '}
            {affirmCount >= reverseCount ? 'AFFIRMED' : 'REVERSED'}]
          </p>
        </motion.div>
      </div>

      {/* Opinion tabs */}
      <div className="flex gap-1 px-4 pt-3 bg-[#0f0e0a]">
        {result.opinions.map((op, i) => {
          const tabAuthor = getJustice(op.authorId);
          return (
            <button
              key={i}
              className={`px-3 py-2 font-pixel text-[7px] border-t-2 border-x rounded-t-sm transition-colors cursor-pointer ${
                activeTab === i
                  ? 'border-[#d4a017] bg-[#1a1810] text-[#d4a017] border-b-0'
                  : 'border-gray-700 bg-[#0a0905] text-gray-500 hover:text-gray-300'
              }`}
              onClick={() => setActiveTab(i)}
            >
              {tabLabels[op.type]} ({tabAuthor.name.split(' ').pop()})
            </button>
          );
        })}
      </div>

      {/* Opinion text */}
      <div className="flex-1 overflow-auto bg-[#1a1810] mx-4 border-x border-b border-[#3a3520] rounded-b-sm">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.3 }}
          className="p-6 max-w-3xl mx-auto"
        >
          {/* Opinion header */}
          <div className="mb-6 text-center">
            <p className="font-retro text-base text-[#8b7355] uppercase">
              {opinion.type === 'majority'
                ? 'Opinion of the Court'
                : opinion.type === 'dissent'
                ? 'Dissenting Opinion'
                : 'Concurring Opinion'}
            </p>
            <p className="font-retro text-sm text-[#6b5b45] mt-1">
              {author.name}, {opinion.type === 'majority' ? 'delivered the opinion of the Court' :
                opinion.type === 'dissent' ? 'filed a dissenting opinion' : 'filed a concurring opinion'}
              {joinedByNames.length > 0 && (
                <>, in which {joinedByNames.join(', ')} joined</>
              )}
              .
            </p>
          </div>

          {/* Syllabus */}
          {opinion.syllabus && (
            <div className="mb-6 p-4 border border-[#3a3520] rounded-sm bg-[#0f0e0a]">
              <p className="font-pixel text-[7px] text-[#d4a017] mb-2">SYLLABUS</p>
              <p className="font-retro text-base text-[#a09080] leading-relaxed italic">
                {opinion.syllabus}
              </p>
            </div>
          )}

          {/* Opinion body */}
          <div className="font-retro text-lg text-[#c4b5a0] leading-relaxed whitespace-pre-wrap">
            {opinion.text}
          </div>
        </motion.div>
      </div>

      {/* Bottom bar */}
      <div className="p-4 bg-[#0f0e0a] flex justify-between items-center border-t border-[#3a3520]">
        <div className="font-pixel text-[7px] text-gray-600">
          {activeTab + 1} of {result.opinions.length} opinions
        </div>
        <div className="flex gap-3">
          {activeTab < result.opinions.length - 1 && (
            <PixelButton
              variant="secondary"
              size="sm"
              onClick={() => setActiveTab((t) => t + 1)}
            >
              Next Opinion
            </PixelButton>
          )}
          <PixelButton variant="golden" onClick={onComplete}>
            Case Complete
          </PixelButton>
        </div>
      </div>
    </div>
  );
}
