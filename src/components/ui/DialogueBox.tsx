'use client';

import { TypewriterText } from './TypewriterText';

interface DialogueBoxProps {
  speaker: string;
  text: string;
  portrait?: string;
  color?: string;
  onAdvance?: () => void;
  choices?: { label: string; onClick: () => void }[];
}

export function DialogueBox({
  speaker,
  text,
  portrait,
  color = '#4a90d9',
  onAdvance,
  choices,
}: DialogueBoxProps) {
  return (
    <div className="w-full">
      <div
        className="border-2 rounded-sm bg-[#0a0e27]/95 backdrop-blur-sm"
        style={{ borderColor: color }}
      >
        {/* Speaker name plate */}
        <div
          className="inline-block px-3 py-1 -mt-3 ml-3 rounded-sm border-2 text-white font-pixel text-[10px] uppercase tracking-wider"
          style={{
            backgroundColor: color,
            borderColor: color,
          }}
        >
          {speaker}
        </div>

        <div className="flex gap-4 p-4 pt-2">
          {/* Portrait */}
          {portrait && (
            <div
              className="flex-shrink-0 w-20 h-20 border-2 rounded-sm flex items-center justify-center text-4xl bg-[#1a1a2e]"
              style={{ borderColor: color }}
            >
              {portrait}
            </div>
          )}

          {/* Text */}
          <div className="flex-1 min-h-[60px] flex flex-col justify-between">
            <TypewriterText
              text={text}
              speed={20}
              className="text-white font-pixel text-[10px] leading-relaxed"
              onClick={onAdvance}
            />
          </div>
        </div>

        {/* Choice buttons */}
        {choices && choices.length > 0 && (
          <div className="flex flex-col gap-2 px-4 pb-4">
            {choices.map((choice, i) => (
              <button
                key={i}
                onClick={choice.onClick}
                className="text-left font-pixel text-[9px] text-[#4a90d9] hover:text-white hover:bg-[#4a90d9]/20 px-3 py-2 border border-[#4a90d9]/30 rounded-sm transition-colors cursor-pointer"
              >
                {'>'} {choice.label}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
