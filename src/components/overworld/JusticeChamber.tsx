'use client';

import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { JusticeId, CaseData } from '@/types';
import { getJustice } from '@/data/justices';
import { DialogueBox } from '@/components/ui/DialogueBox';
import { PixelButton } from '@/components/ui/PixelButton';
import { RetroContainer } from '@/components/ui/RetroContainer';

interface JusticeChamberProps {
  justiceId: JusticeId;
  caseData: CaseData;
  onBack: () => void;
}

type ConversationTopic = 'greeting' | 'philosophy' | 'case' | 'precedent';

export function JusticeChamber({ justiceId, caseData, onBack }: JusticeChamberProps) {
  const justice = getJustice(justiceId);
  const [currentTopic, setCurrentTopic] = useState<ConversationTopic>('greeting');
  const [dialogueIndex, setDialogueIndex] = useState(0);

  const dialogues = useMemo(() => {
    const lines: Record<ConversationTopic, string[]> = {
      greeting: justice.greetings,
      philosophy: [
        justice.philosophy,
        ...justice.idleLines,
      ],
      case: [
        `Regarding ${caseData.shortName}... Let me think about this.`,
        `The question presented is ${caseData.questionPresented.slice(0, 120)}...`,
        `I have some thoughts on how the relevant precedents apply here.`,
      ],
      precedent: caseData.relevantPrecedents.map(
        (p) => `${p} is an important case to consider in this context. The question is whether its reasoning controls here.`
      ),
    };
    return lines;
  }, [justice, caseData]);

  const currentDialogue = dialogues[currentTopic][dialogueIndex] || dialogues[currentTopic][0];

  const handleAdvance = () => {
    if (dialogueIndex < dialogues[currentTopic].length - 1) {
      setDialogueIndex((i) => i + 1);
    }
  };

  const switchTopic = (topic: ConversationTopic) => {
    setCurrentTopic(topic);
    setDialogueIndex(0);
  };

  return (
    <div className="h-screen w-screen bg-retro-gradient flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-3 border-b border-gray-800">
        <div className="flex items-center gap-3">
          <span className="text-2xl">{justice.portraitEmoji}</span>
          <div>
            <div className="font-pixel text-[10px] text-white">
              {justice.title}
            </div>
            <div className="font-pixel text-[8px]" style={{ color: justice.accentColor }}>
              {justice.name}
            </div>
          </div>
        </div>
        <PixelButton variant="secondary" size="sm" onClick={onBack}>
          Leave Chamber
        </PixelButton>
      </div>

      {/* Chamber interior */}
      <div className="flex-1 flex flex-col items-center justify-center p-6 gap-6">
        {/* Justice portrait area */}
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="relative"
        >
          <div
            className="w-40 h-40 border-4 rounded-sm flex items-center justify-center text-7xl bg-[#1a1a2e]"
            style={{ borderColor: justice.color }}
          >
            {justice.portraitEmoji}
          </div>
          <div
            className="absolute -bottom-2 left-1/2 -translate-x-1/2 px-3 py-1 font-pixel text-[7px] text-white rounded-sm"
            style={{ backgroundColor: justice.color }}
          >
            {justice.id === 'roberts' ? 'CHIEF JUSTICE' : 'ASSOCIATE JUSTICE'}
          </div>
        </motion.div>

        {/* Info panel */}
        <RetroContainer title="Justice Profile" className="max-w-md w-full">
          <div className="space-y-2 font-retro text-sm">
            <p className="text-gray-400">
              <span className="text-[#d4a017]">Appointed:</span>{' '}
              {justice.appointedYear} by {justice.appointedBy}
            </p>
            <p className="text-gray-400">
              <span className="text-[#d4a017]">Style:</span>{' '}
              {justice.styleNotes}
            </p>
          </div>
        </RetroContainer>

        {/* Conversation topics */}
        <div className="flex gap-2 flex-wrap justify-center">
          {(['greeting', 'philosophy', 'case', 'precedent'] as ConversationTopic[]).map(
            (topic) => (
              <PixelButton
                key={topic}
                variant={currentTopic === topic ? 'golden' : 'secondary'}
                size="sm"
                onClick={() => switchTopic(topic)}
              >
                {topic === 'greeting' && 'Introduce'}
                {topic === 'philosophy' && 'Philosophy'}
                {topic === 'case' && 'This Case'}
                {topic === 'precedent' && 'Precedents'}
              </PixelButton>
            )
          )}
        </div>
      </div>

      {/* Dialogue box at bottom */}
      <div className="p-4">
        <DialogueBox
          speaker={justice.name.split(' ').pop() || justice.name}
          text={currentDialogue}
          portrait={justice.portraitEmoji}
          color={justice.color}
          onAdvance={handleAdvance}
        />
      </div>
    </div>
  );
}
