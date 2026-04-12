'use client';

import { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CaseData, Evidence, JusticeId } from '@/types';
import { getAllJustices, getJustice } from '@/data/justices';
import { DialogueBox } from '@/components/ui/DialogueBox';
import { PixelButton } from '@/components/ui/PixelButton';
import { HealthBar } from '@/components/ui/HealthBar';
import { RetroContainer } from '@/components/ui/RetroContainer';
import { ObjectionSlam } from './ObjectionSlam';

interface CourtroomProps {
  caseData: CaseData;
  collectedEvidence: string[];
  onComplete: () => void;
  onBack: () => void;
}

type CourtroomPhase = 'opening' | 'examination' | 'closing';

interface ExaminationState {
  currentJustice: JusticeId;
  justiceStatement: string;
  playerOptions: string[];
  hasObjected: boolean;
}

export function Courtroom({ caseData, collectedEvidence, onComplete, onBack }: CourtroomProps) {
  const [phase, setPhase] = useState<CourtroomPhase>('opening');
  const [patience, setPatience] = useState(100);
  const [showObjection, setShowObjection] = useState(false);
  const [objectionType, setObjectionType] = useState<'objection' | 'hold_it' | 'take_that'>('objection');
  const [currentJusticeIdx, setCurrentJusticeIdx] = useState(0);
  const [showEvidence, setShowEvidence] = useState(false);
  const [dialogue, setDialogue] = useState({
    speaker: 'Chief Justice Roberts',
    text: 'This Court will hear oral arguments in ' + caseData.name + '. Counsel for the petitioner, you may proceed.',
    portrait: '👨‍⚖️',
    color: '#1a365d',
  });

  const justices = getAllJustices();
  const examinationJustices: JusticeId[] = ['roberts', 'thomas', 'sotomayor', 'kagan', 'gorsuch', 'alito', 'kavanaugh', 'barrett', 'jackson'];

  const currentExamJustice = examinationJustices[currentJusticeIdx];
  const currentJusticeData = currentExamJustice ? getJustice(currentExamJustice) : null;

  const triggerObjection = useCallback((type: 'objection' | 'hold_it' | 'take_that') => {
    setObjectionType(type);
    setShowObjection(true);
  }, []);

  const handlePresentEvidence = useCallback((evidence: Evidence) => {
    setShowEvidence(false);
    const isRelevant = evidence.relevantTo.includes(currentExamJustice);

    if (isRelevant) {
      triggerObjection('take_that');
      setTimeout(() => {
        setDialogue({
          speaker: 'You',
          text: `Your Honor, I present ${evidence.name} — ${evidence.description}`,
          portrait: '👤',
          color: '#4a90d9',
        });
        setTimeout(() => {
          if (currentJusticeData) {
            setDialogue({
              speaker: currentJusticeData.name.split(' ').pop() || '',
              text: 'That is... a compelling piece of evidence, counsel. The Court will take note.',
              portrait: currentJusticeData.portraitEmoji,
              color: currentJusticeData.color,
            });
          }
        }, 2000);
      }, 1500);
    } else {
      setPatience((p) => Math.max(0, p - 15));
      setDialogue({
        speaker: 'Chief Justice Roberts',
        text: 'Counsel, I fail to see the relevance of that evidence to the current line of questioning. The Court\'s patience is not unlimited.',
        portrait: '👨‍⚖️',
        color: '#c53030',
      });
    }
  }, [currentExamJustice, currentJusticeData, triggerObjection]);

  const advanceExamination = useCallback(() => {
    if (currentJusticeIdx < examinationJustices.length - 1) {
      const nextIdx = currentJusticeIdx + 1;
      setCurrentJusticeIdx(nextIdx);
      const nextJustice = getJustice(examinationJustices[nextIdx]);
      const excerpts = caseData.oralArgumentExcerpts;
      const justiceExcerpt = excerpts.find(
        (e) => e.speaker.toLowerCase().includes(nextJustice.name.split(' ').pop()?.toLowerCase() || '')
      );

      setDialogue({
        speaker: nextJustice.name.split(' ').pop() || '',
        text: justiceExcerpt?.text || nextJustice.idleLines[0],
        portrait: nextJustice.portraitEmoji,
        color: nextJustice.color,
      });
    } else {
      setPhase('closing');
      setDialogue({
        speaker: 'Chief Justice Roberts',
        text: 'The case is submitted. The Court will now retire to conference.',
        portrait: '👨‍⚖️',
        color: '#1a365d',
      });
    }
  }, [currentJusticeIdx, caseData.oralArgumentExcerpts, examinationJustices]);

  const startExamination = useCallback(() => {
    setPhase('examination');
    const firstJustice = getJustice(examinationJustices[0]);
    setDialogue({
      speaker: firstJustice.name.split(' ').pop() || '',
      text: firstJustice.greetings[0],
      portrait: firstJustice.portraitEmoji,
      color: firstJustice.color,
    });
  }, [examinationJustices]);

  const availableEvidence = caseData.evidence.filter(
    (e) => collectedEvidence.includes(e.id) || true // Show all evidence for now
  );

  return (
    <div className="h-screen w-screen bg-[#1a0a0a] flex flex-col relative">
      {/* Objection overlay */}
      <ObjectionSlam
        type={objectionType}
        visible={showObjection}
        onComplete={() => setShowObjection(false)}
      />

      {/* Courtroom header */}
      <div className="flex items-center justify-between px-4 py-2 border-b border-red-900/30 bg-[#0a0505]">
        <div className="font-pixel text-[8px] text-red-400">
          ORAL ARGUMENTS - {caseData.shortName}
        </div>
        <HealthBar value={patience} className="w-48" />
      </div>

      {/* Courtroom scene */}
      <div className="flex-1 flex flex-col relative overflow-hidden">
        {/* Bench - Justices */}
        <div className="bg-gradient-to-b from-[#2a1a0a] to-[#1a0f05] border-b-4 border-[#8b6914] p-3">
          <div className="flex justify-center gap-1 sm:gap-2">
            {justices.map((j, i) => {
              const isActive = phase === 'examination' && j.id === currentExamJustice;
              return (
                <motion.div
                  key={j.id}
                  className={`flex flex-col items-center p-1.5 rounded-sm border transition-all ${
                    isActive
                      ? 'border-[#d4a017] bg-[#d4a017]/10 scale-110'
                      : 'border-transparent'
                  }`}
                  animate={isActive ? { y: [0, -3, 0] } : {}}
                  transition={{ repeat: isActive ? Infinity : 0, duration: 2 }}
                >
                  <span className={`text-lg sm:text-xl ${isActive ? '' : 'opacity-60'}`}>
                    {j.portraitEmoji}
                  </span>
                  <span className="font-pixel text-[4px] sm:text-[5px] text-gray-400 mt-0.5">
                    {j.name.split(' ').pop()}
                  </span>
                </motion.div>
              );
            })}
          </div>
          <div className="text-center font-pixel text-[6px] text-[#8b6914] mt-1">
            THE SUPREME COURT OF THE UNITED STATES
          </div>
        </div>

        {/* Attorney area */}
        <div className="flex-1 flex items-center justify-center bg-gradient-to-b from-[#1a0f05] to-[#0a0505] p-4">
          <div className="flex gap-12 items-end">
            {/* Petitioner side */}
            <div className="text-center">
              <div className="text-3xl mb-1">👤</div>
              <div className="font-pixel text-[6px] text-blue-400">PETITIONER</div>
            </div>

            {/* Podium */}
            <div className="text-center">
              <div className="text-4xl mb-1">🎙️</div>
              <div className="font-pixel text-[6px] text-[#d4a017]">YOU</div>
            </div>

            {/* Respondent side */}
            <div className="text-center">
              <div className="text-3xl mb-1">👤</div>
              <div className="font-pixel text-[6px] text-red-400">RESPONDENT</div>
            </div>
          </div>
        </div>

        {/* Action buttons */}
        <AnimatePresence>
          {phase === 'examination' && !showEvidence && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
              className="absolute right-4 top-1/2 -translate-y-1/2 flex flex-col gap-2"
            >
              <PixelButton
                variant="danger"
                size="sm"
                onClick={() => triggerObjection('objection')}
              >
                OBJECTION!
              </PixelButton>
              <PixelButton
                variant="golden"
                size="sm"
                onClick={() => triggerObjection('hold_it')}
              >
                HOLD IT!
              </PixelButton>
              <PixelButton
                variant="primary"
                size="sm"
                onClick={() => setShowEvidence(true)}
              >
                PRESENT
              </PixelButton>
              <PixelButton variant="secondary" size="sm" onClick={advanceExamination}>
                NEXT
              </PixelButton>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Evidence panel overlay */}
        <AnimatePresence>
          {showEvidence && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/80 flex items-center justify-center p-4 z-30"
            >
              <RetroContainer title="Court Record - Select Evidence" variant="golden" className="max-w-lg w-full max-h-[80vh] overflow-auto">
                <div className="grid gap-2">
                  {availableEvidence.map((evidence) => (
                    <motion.button
                      key={evidence.id}
                      className="flex items-center gap-3 p-3 border border-gray-700 hover:border-[#d4a017] rounded-sm text-left transition-colors cursor-pointer bg-[#1a1a2e]/50"
                      onClick={() => handlePresentEvidence(evidence)}
                      whileHover={{ x: 4 }}
                    >
                      <span className="text-2xl">{evidence.icon}</span>
                      <div>
                        <div className="font-pixel text-[8px] text-white">
                          {evidence.name}
                        </div>
                        <div className="font-retro text-sm text-gray-400">
                          {evidence.description.slice(0, 80)}...
                        </div>
                        <div className="font-pixel text-[6px] text-gray-600 mt-0.5">
                          {evidence.category.toUpperCase()}
                        </div>
                      </div>
                    </motion.button>
                  ))}
                </div>
                <div className="mt-4 text-center">
                  <PixelButton
                    variant="secondary"
                    size="sm"
                    onClick={() => setShowEvidence(false)}
                  >
                    Cancel
                  </PixelButton>
                </div>
              </RetroContainer>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Dialogue / action area */}
      <div className="p-4 bg-[#0a0505]">
        {phase === 'opening' && (
          <div>
            <DialogueBox
              speaker={dialogue.speaker}
              text={dialogue.text}
              portrait={dialogue.portrait}
              color={dialogue.color}
              onAdvance={startExamination}
            />
          </div>
        )}

        {phase === 'examination' && (
          <DialogueBox
            speaker={dialogue.speaker}
            text={dialogue.text}
            portrait={dialogue.portrait}
            color={dialogue.color}
            onAdvance={advanceExamination}
          />
        )}

        {phase === 'closing' && (
          <div>
            <DialogueBox
              speaker={dialogue.speaker}
              text={dialogue.text}
              portrait={dialogue.portrait}
              color={dialogue.color}
              onAdvance={onComplete}
            />
            <div className="mt-3 text-center">
              <PixelButton variant="golden" onClick={onComplete}>
                Proceed to Conference
              </PixelButton>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
