'use client';

import { useGameState } from '@/hooks/useGameState';
import { TitleScreen } from '@/components/game/TitleScreen';
import { CaseSelect } from '@/components/game/CaseSelect';
import { ResultsScreen } from '@/components/game/ResultsScreen';
import { Overworld } from '@/components/overworld/Overworld';
import { JusticeChamber } from '@/components/overworld/JusticeChamber';
import { Library } from '@/components/overworld/Library';
import { Courtroom } from '@/components/courtroom/Courtroom';
import { VoteReveal } from '@/components/courtroom/VoteReveal';
import { OpinionReader } from '@/components/courtroom/OpinionReader';
import { getMockResult } from '@/data/mockResponses';
import { CaseData } from '@/types';

export default function Home() {
  const {
    state,
    setPhase,
    selectCase,
    navigateRoom,
    selectJustice,
    collectEvidence,
    setConferenceVotes,
    setOpinions,
    resetGame,
  } = useGameState();

  const handleSelectCase = (caseData: CaseData) => {
    selectCase(caseData);
  };

  const handleEnterCourtroom = () => {
    setPhase('courtroom_opening');
  };

  const handleEnterLibrary = () => {
    setPhase('library');
  };

  const handleEnterConference = () => {
    if (!state.selectedCase) return;
    const result = getMockResult(state.selectedCase.id);
    if (result) {
      setConferenceVotes(result.votes);
      setOpinions(result.opinions);
    }
    setPhase('conference');
  };

  const handleCourtroomComplete = () => {
    if (!state.selectedCase) return;
    const result = getMockResult(state.selectedCase.id);
    if (result) {
      setConferenceVotes(result.votes);
      setOpinions(result.opinions);
    }
    setPhase('vote_reveal');
  };

  const handleVoteRevealComplete = () => {
    setPhase('opinion_output');
  };

  const handleOpinionComplete = () => {
    setPhase('results');
  };

  const mockResult = state.selectedCase
    ? getMockResult(state.selectedCase.id)
    : undefined;

  // Render current phase
  switch (state.phase) {
    case 'boot':
    case 'title':
      return <TitleScreen onStart={() => setPhase('case_select')} />;

    case 'case_select':
      return (
        <CaseSelect
          onSelect={handleSelectCase}
          onBack={() => setPhase('title')}
        />
      );

    case 'overworld':
      if (!state.selectedCase) return null;
      return (
        <Overworld
          currentRoom={state.currentRoom}
          selectedCase={state.selectedCase}
          visitedRooms={state.visitedRooms}
          talkedToJustices={state.talkedToJustices}
          collectedEvidence={state.collectedEvidence}
          onNavigate={navigateRoom}
          onSelectJustice={(id) => selectJustice(id)}
          onEnterCourtroom={handleEnterCourtroom}
          onEnterLibrary={handleEnterLibrary}
          onEnterConference={handleEnterConference}
        />
      );

    case 'chamber':
      if (!state.selectedCase || !state.selectedJustice) return null;
      return (
        <JusticeChamber
          justiceId={state.selectedJustice}
          caseData={state.selectedCase}
          onBack={() => {
            selectJustice(null);
            setPhase('overworld');
          }}
        />
      );

    case 'library':
      if (!state.selectedCase) return null;
      return (
        <Library
          caseData={state.selectedCase}
          collectedEvidence={state.collectedEvidence}
          onCollect={collectEvidence}
          onBack={() => setPhase('overworld')}
        />
      );

    case 'courtroom_opening':
    case 'courtroom_examination':
    case 'courtroom_objection':
      if (!state.selectedCase) return null;
      return (
        <Courtroom
          caseData={state.selectedCase}
          collectedEvidence={state.collectedEvidence}
          onComplete={handleCourtroomComplete}
          onBack={() => setPhase('overworld')}
        />
      );

    case 'conference':
      if (!state.selectedCase) return null;
      // Go directly to vote reveal from conference
      return (
        <VoteReveal
          votes={state.conferenceVotes}
          onComplete={handleVoteRevealComplete}
        />
      );

    case 'vote_reveal':
      return (
        <VoteReveal
          votes={state.conferenceVotes}
          onComplete={handleVoteRevealComplete}
        />
      );

    case 'opinion_output':
      if (!state.selectedCase || !mockResult) return null;
      return (
        <OpinionReader
          result={mockResult}
          caseName={state.selectedCase.name}
          docketNumber={state.selectedCase.docketNumber}
          onComplete={handleOpinionComplete}
        />
      );

    case 'results':
      if (!state.selectedCase || !mockResult) return null;
      return (
        <ResultsScreen
          result={mockResult}
          caseData={state.selectedCase}
          onPlayAgain={() => {
            resetGame();
            setPhase('case_select');
          }}
          onMainMenu={() => {
            resetGame();
            setPhase('title');
          }}
        />
      );

    default:
      return <TitleScreen onStart={() => setPhase('case_select')} />;
  }
}
