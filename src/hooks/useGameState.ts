'use client';

import { useState, useCallback } from 'react';
import { GameState, GamePhase, OverworldRoom, JusticeId, CaseData, ConferenceVote, OpinionDraft } from '@/types';

const initialState: GameState = {
  phase: 'boot',
  selectedCase: null,
  currentRoom: 'lobby',
  selectedJustice: null,
  collectedEvidence: [],
  presentedEvidence: [],
  patienceMeter: 100,
  conferenceVotes: [],
  opinions: [],
  dialogueHistory: [],
  visitedRooms: [],
  talkedToJustices: [],
};

export function useGameState() {
  const [state, setState] = useState<GameState>(initialState);

  const setPhase = useCallback((phase: GamePhase) => {
    setState((s) => ({ ...s, phase }));
  }, []);

  const selectCase = useCallback((caseData: CaseData) => {
    setState((s) => ({ ...s, selectedCase: caseData, phase: 'overworld' }));
  }, []);

  const navigateRoom = useCallback((room: OverworldRoom) => {
    setState((s) => ({
      ...s,
      currentRoom: room,
      visitedRooms: s.visitedRooms.includes(room)
        ? s.visitedRooms
        : [...s.visitedRooms, room],
    }));
  }, []);

  const selectJustice = useCallback((justiceId: JusticeId | null) => {
    setState((s) => ({
      ...s,
      selectedJustice: justiceId,
      phase: justiceId ? 'chamber' : 'overworld',
      talkedToJustices:
        justiceId && !s.talkedToJustices.includes(justiceId)
          ? [...s.talkedToJustices, justiceId]
          : s.talkedToJustices,
    }));
  }, []);

  const collectEvidence = useCallback((evidenceId: string) => {
    setState((s) => ({
      ...s,
      collectedEvidence: s.collectedEvidence.includes(evidenceId)
        ? s.collectedEvidence
        : [...s.collectedEvidence, evidenceId],
    }));
  }, []);

  const presentEvidence = useCallback((evidenceId: string) => {
    setState((s) => ({
      ...s,
      presentedEvidence: [...s.presentedEvidence, evidenceId],
    }));
  }, []);

  const drainPatience = useCallback((amount: number) => {
    setState((s) => ({
      ...s,
      patienceMeter: Math.max(0, s.patienceMeter - amount),
    }));
  }, []);

  const setConferenceVotes = useCallback((votes: ConferenceVote[]) => {
    setState((s) => ({ ...s, conferenceVotes: votes }));
  }, []);

  const setOpinions = useCallback((opinions: OpinionDraft[]) => {
    setState((s) => ({ ...s, opinions }));
  }, []);

  const addDialogue = useCallback((speaker: string, text: string) => {
    setState((s) => ({
      ...s,
      dialogueHistory: [...s.dialogueHistory, { speaker, text }],
    }));
  }, []);

  const resetGame = useCallback(() => {
    setState(initialState);
  }, []);

  return {
    state,
    setPhase,
    selectCase,
    navigateRoom,
    selectJustice,
    collectEvidence,
    presentEvidence,
    drainPatience,
    setConferenceVotes,
    setOpinions,
    addDialogue,
    resetGame,
  };
}
