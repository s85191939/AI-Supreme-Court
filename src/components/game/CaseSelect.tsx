'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { cases } from '@/data/cases';
import { CaseData } from '@/types';
import { RetroContainer } from '@/components/ui/RetroContainer';
import { PixelButton } from '@/components/ui/PixelButton';

interface CaseSelectProps {
  onSelect: (caseData: CaseData) => void;
  onBack: () => void;
}

export function CaseSelect({ onSelect, onBack }: CaseSelectProps) {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const selected = selectedIndex !== null ? cases[selectedIndex] : null;

  return (
    <div className="h-screen w-screen flex items-center justify-center bg-retro-gradient p-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-4xl w-full"
      >
        <RetroContainer title="Case Docket - Select a Case" variant="golden">
          <div className="mb-4">
            <p className="font-pixel text-[8px] text-[#d4a017] mb-4">
              SELECT A PENDING CASE TO ARGUE BEFORE THE COURT
            </p>

            <div className="grid gap-3">
              {cases.map((c, i) => (
                <motion.button
                  key={c.id}
                  className={`text-left p-4 border-2 rounded-sm transition-all cursor-pointer ${
                    selectedIndex === i
                      ? 'border-[#d4a017] bg-[#d4a017]/10'
                      : 'border-gray-700 hover:border-gray-500 bg-[#1a1a2e]/50'
                  }`}
                  onClick={() => setSelectedIndex(i)}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.1 }}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-1">
                        <span className="font-pixel text-[10px] text-white">
                          {c.shortName}
                        </span>
                        <span className="font-pixel text-[7px] text-gray-500">
                          {c.docketNumber}
                        </span>
                      </div>
                      <p className="font-retro text-base text-gray-300">
                        {c.name}
                      </p>
                      <p className="font-retro text-sm text-gray-500 mt-1">
                        {c.issueArea}
                      </p>
                    </div>
                    <div className="font-pixel text-[16px]">
                      {selectedIndex === i ? '>' : ' '}
                    </div>
                  </div>
                </motion.button>
              ))}
            </div>
          </div>

          {/* Case details panel */}
          {selected && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              className="mt-4"
            >
              <RetroContainer title={`Case Brief: ${selected.shortName}`}>
                <div className="space-y-3">
                  <div>
                    <span className="font-pixel text-[8px] text-[#4a90d9]">
                      QUESTION PRESENTED:
                    </span>
                    <p className="font-retro text-base text-gray-300 mt-1">
                      {selected.questionPresented}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <span className="font-pixel text-[8px] text-green-400">
                        PETITIONER ARGUES:
                      </span>
                      <ul className="mt-1 space-y-1">
                        {selected.petitionerArgs.slice(0, 2).map((arg, i) => (
                          <li
                            key={i}
                            className="font-retro text-sm text-gray-400"
                          >
                            - {arg.slice(0, 80)}...
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <span className="font-pixel text-[8px] text-red-400">
                        RESPONDENT ARGUES:
                      </span>
                      <ul className="mt-1 space-y-1">
                        {selected.respondentArgs.slice(0, 2).map((arg, i) => (
                          <li
                            key={i}
                            className="font-retro text-sm text-gray-400"
                          >
                            - {arg.slice(0, 80)}...
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div>
                    <span className="font-pixel text-[8px] text-[#d4a017]">
                      EVIDENCE AVAILABLE: {selected.evidence.length} items
                    </span>
                  </div>
                </div>
              </RetroContainer>
            </motion.div>
          )}

          <div className="flex justify-between mt-6">
            <PixelButton variant="secondary" onClick={onBack}>
              Back
            </PixelButton>
            <PixelButton
              variant="golden"
              disabled={!selected}
              onClick={() => selected && onSelect(selected)}
            >
              Take the Case
            </PixelButton>
          </div>
        </RetroContainer>
      </motion.div>
    </div>
  );
}
