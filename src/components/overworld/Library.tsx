'use client';

import { motion } from 'framer-motion';
import { CaseData, Evidence } from '@/types';
import { RetroContainer } from '@/components/ui/RetroContainer';
import { PixelButton } from '@/components/ui/PixelButton';

interface LibraryProps {
  caseData: CaseData;
  collectedEvidence: string[];
  onCollect: (evidenceId: string) => void;
  onBack: () => void;
}

export function Library({ caseData, collectedEvidence, onCollect, onBack }: LibraryProps) {
  return (
    <div className="h-screen w-screen bg-retro-gradient flex flex-col">
      <div className="flex items-center justify-between px-6 py-3 border-b border-gray-800">
        <div className="flex items-center gap-3">
          <span className="text-2xl">📚</span>
          <div className="font-pixel text-[10px] text-[#d4a017]">
            SUPREME COURT LIBRARY
          </div>
        </div>
        <PixelButton variant="secondary" size="sm" onClick={onBack}>
          Back to Hall
        </PixelButton>
      </div>

      <div className="flex-1 overflow-auto p-6">
        <div className="max-w-4xl mx-auto space-y-6">
          {/* Case brief */}
          <RetroContainer title={`Case Brief: ${caseData.shortName}`} variant="golden">
            <div className="space-y-4">
              <div>
                <span className="font-pixel text-[8px] text-[#d4a017]">
                  QUESTION PRESENTED
                </span>
                <p className="font-retro text-lg text-gray-300 mt-1">
                  {caseData.questionPresented}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-3 border border-green-800/30 rounded-sm bg-green-900/5">
                  <span className="font-pixel text-[7px] text-green-400">
                    PETITIONER ARGUMENTS
                  </span>
                  <ul className="mt-2 space-y-2">
                    {caseData.petitionerArgs.map((arg, i) => (
                      <li key={i} className="font-retro text-sm text-gray-400">
                        {i + 1}. {arg}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="p-3 border border-red-800/30 rounded-sm bg-red-900/5">
                  <span className="font-pixel text-[7px] text-red-400">
                    RESPONDENT ARGUMENTS
                  </span>
                  <ul className="mt-2 space-y-2">
                    {caseData.respondentArgs.map((arg, i) => (
                      <li key={i} className="font-retro text-sm text-gray-400">
                        {i + 1}. {arg}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Oral argument excerpts */}
              <div>
                <span className="font-pixel text-[8px] text-[#4a90d9]">
                  ORAL ARGUMENT EXCERPTS
                </span>
                <div className="mt-2 space-y-2">
                  {caseData.oralArgumentExcerpts.map((excerpt, i) => (
                    <div
                      key={i}
                      className="p-2 border-l-2 border-[#4a90d9]/30 pl-3"
                    >
                      <span className="font-pixel text-[6px] text-[#4a90d9]">
                        {excerpt.speaker}:
                      </span>
                      <p className="font-retro text-sm text-gray-400 italic mt-0.5">
                        &ldquo;{excerpt.text}&rdquo;
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </RetroContainer>

          {/* Evidence collection */}
          <RetroContainer title="Evidence Locker" variant="default">
            <p className="font-pixel text-[7px] text-gray-400 mb-3">
              COLLECT EVIDENCE TO USE IN THE COURTROOM
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {caseData.evidence.map((evidence, i) => {
                const collected = collectedEvidence.includes(evidence.id);
                return (
                  <motion.div
                    key={evidence.id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.1 }}
                    className={`p-3 border rounded-sm flex items-start gap-3 ${
                      collected
                        ? 'border-green-600/50 bg-green-900/10'
                        : 'border-gray-700 bg-[#1a1a2e]/50'
                    }`}
                  >
                    <span className="text-2xl flex-shrink-0">{evidence.icon}</span>
                    <div className="flex-1">
                      <div className="font-pixel text-[8px] text-white">
                        {evidence.name}
                      </div>
                      <div className="font-retro text-sm text-gray-400 mt-0.5">
                        {evidence.description}
                      </div>
                      <div className="font-pixel text-[6px] text-gray-600 mt-1">
                        {evidence.category.toUpperCase()}
                      </div>
                    </div>
                    <PixelButton
                      variant={collected ? 'secondary' : 'primary'}
                      size="sm"
                      disabled={collected}
                      onClick={() => onCollect(evidence.id)}
                    >
                      {collected ? 'GOT IT' : 'COLLECT'}
                    </PixelButton>
                  </motion.div>
                );
              })}
            </div>
            <div className="mt-3 font-pixel text-[7px] text-gray-500 text-center">
              {collectedEvidence.length}/{caseData.evidence.length} EVIDENCE COLLECTED
            </div>
          </RetroContainer>
        </div>
      </div>
    </div>
  );
}
