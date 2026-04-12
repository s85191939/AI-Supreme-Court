'use client';

import { motion } from 'framer-motion';
import { OverworldRoom, JusticeId, CaseData } from '@/types';
import { getAllJustices } from '@/data/justices';
import { PixelButton } from '@/components/ui/PixelButton';

interface OverworldProps {
  currentRoom: OverworldRoom;
  selectedCase: CaseData;
  visitedRooms: OverworldRoom[];
  talkedToJustices: JusticeId[];
  collectedEvidence: string[];
  onNavigate: (room: OverworldRoom) => void;
  onSelectJustice: (id: JusticeId) => void;
  onEnterCourtroom: () => void;
  onEnterLibrary: () => void;
  onEnterConference: () => void;
}

const rooms: { id: OverworldRoom; label: string; icon: string; description: string }[] = [
  { id: 'lobby', label: 'Great Hall', icon: '🏛️', description: 'The main entrance to the Supreme Court' },
  { id: 'chambers', label: 'Chambers', icon: '🚪', description: 'Visit the Justices in their private chambers' },
  { id: 'library', label: 'Library', icon: '📚', description: 'Research case materials and collect evidence' },
  { id: 'conference', label: 'Conference Room', icon: '🤝', description: 'Where the Justices deliberate' },
  { id: 'courtroom', label: 'Courtroom', icon: '⚖️', description: 'Present your arguments before the Court' },
];

export function Overworld({
  selectedCase,
  visitedRooms,
  talkedToJustices,
  collectedEvidence,
  onNavigate,
  onSelectJustice,
  onEnterCourtroom,
  onEnterLibrary,
  onEnterConference,
}: OverworldProps) {
  const justices = getAllJustices();

  return (
    <div className="h-screen w-screen bg-retro-gradient flex flex-col">
      {/* Top bar */}
      <div className="flex items-center justify-between px-6 py-3 border-b border-gray-800">
        <div className="font-pixel text-[8px] text-[#d4a017]">
          CASE: {selectedCase.shortName}
        </div>
        <div className="flex gap-4 font-pixel text-[7px] text-gray-500">
          <span>EVIDENCE: {collectedEvidence.length}/{selectedCase.evidence.length}</span>
          <span>JUSTICES MET: {talkedToJustices.length}/9</span>
        </div>
      </div>

      {/* Main area */}
      <div className="flex-1 flex flex-col items-center justify-center p-4 overflow-auto">
        {/* Court building */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-6"
        >
          <pre className="text-[#c4b5a0] text-[6px] sm:text-[8px] leading-none font-mono text-center">
{`        ___________________________________________
       /  EQUAL  JUSTICE  UNDER  LAW               \\
      /_____________________________________________ \\
      | ||  ||  ||  ||  ||  ||  ||  ||  ||  ||  || |
      | ||  ||  ||  ||  ||  ||  ||  ||  ||  ||  || |
      | ||  ||  ||  ||  ||  ||  ||  ||  ||  ||  || |
      |_||__||__||__||__||__||__||__||__||__||__||_|
     /_______________________________________________\\`}
          </pre>
        </motion.div>

        {/* Room navigation */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mb-6 w-full max-w-4xl">
          {rooms.map((room, i) => {
            const visited = visitedRooms.includes(room.id);
            return (
              <motion.button
                key={room.id}
                className={`p-4 border-2 rounded-sm text-center transition-all cursor-pointer ${
                  visited
                    ? 'border-[#4a90d9]/50 bg-[#4a90d9]/5'
                    : 'border-gray-700 hover:border-[#d4a017]'
                } bg-[#1a1a2e]/80 hover:bg-[#1a1a2e]`}
                onClick={() => {
                  onNavigate(room.id);
                  if (room.id === 'courtroom') onEnterCourtroom();
                  else if (room.id === 'library') onEnterLibrary();
                  else if (room.id === 'conference') onEnterConference();
                }}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                <div className="text-2xl mb-2">{room.icon}</div>
                <div className="font-pixel text-[8px] text-white mb-1">
                  {room.label}
                </div>
                <div className="font-retro text-xs text-gray-500">
                  {room.description}
                </div>
                {visited && (
                  <div className="font-pixel text-[6px] text-[#4a90d9] mt-1">
                    VISITED
                  </div>
                )}
              </motion.button>
            );
          })}
        </div>

        {/* Justice chambers grid */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="w-full max-w-4xl"
        >
          <div className="font-pixel text-[8px] text-gray-400 mb-3 text-center">
            JUSTICE CHAMBERS - Click to visit
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-9 gap-2">
            {justices.map((justice) => {
              const talked = talkedToJustices.includes(justice.id);
              return (
                <motion.button
                  key={justice.id}
                  className={`p-2 border rounded-sm text-center transition-all cursor-pointer ${
                    talked
                      ? 'border-green-600/50 bg-green-900/10'
                      : 'border-gray-700 hover:border-[#d4a017]'
                  } bg-[#1a1a2e]/80`}
                  onClick={() => onSelectJustice(justice.id)}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  <div className="text-xl mb-1">{justice.portraitEmoji}</div>
                  <div className="font-pixel text-[5px] text-gray-300 leading-tight">
                    {justice.id === 'roberts' ? 'CJ' : 'J.'}{' '}
                    {justice.name.split(' ').pop()}
                  </div>
                  {talked && (
                    <div className="text-[6px] text-green-400 mt-0.5">✓</div>
                  )}
                </motion.button>
              );
            })}
          </div>
        </motion.div>
      </div>

      {/* Bottom hint */}
      <div className="px-6 py-2 border-t border-gray-800 flex justify-between items-center">
        <span className="font-retro text-sm text-gray-600">
          Tip: Visit the Library to collect evidence, then enter the Courtroom to argue your case!
        </span>
        <PixelButton variant="primary" size="sm" onClick={onEnterCourtroom}>
          Go to Courtroom
        </PixelButton>
      </div>
    </div>
  );
}
