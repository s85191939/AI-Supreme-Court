export type JusticeId =
  | 'roberts'
  | 'thomas'
  | 'alito'
  | 'sotomayor'
  | 'kagan'
  | 'gorsuch'
  | 'kavanaugh'
  | 'barrett'
  | 'jackson';

export type Expression = 'neutral' | 'angry' | 'surprised' | 'thoughtful' | 'smiling' | 'stern';

export type VoteDirection = 'affirm' | 'reverse' | 'vacate_and_remand';

export type OpinionType = 'majority' | 'concurrence' | 'dissent' | 'concurrence_in_part';

export interface Justice {
  id: JusticeId;
  name: string;
  title: string;
  appointedYear: number;
  appointedBy: string;
  philosophy: string;
  styleNotes: string;
  color: string;
  accentColor: string;
  portraitEmoji: string;
  greetings: string[];
  idleLines: string[];
  caseDiscussion: Record<string, string[]>;
  expressions: Record<Expression, string>;
}

export interface Evidence {
  id: string;
  name: string;
  description: string;
  category: 'brief' | 'precedent' | 'transcript' | 'statute' | 'amendment';
  relevantTo: string[];
  icon: string;
}

export interface CaseData {
  id: string;
  name: string;
  docketNumber: string;
  shortName: string;
  description: string;
  questionPresented: string;
  petitionerArgs: string[];
  respondentArgs: string[];
  relevantPrecedents: string[];
  issueArea: string;
  evidence: Evidence[];
  oralArgumentExcerpts: { speaker: string; text: string }[];
}

export interface ConferenceVote {
  justiceId: JusticeId;
  vote: VoteDirection;
  confidence: number;
  reasoning: string;
  keyPrecedents: string[];
  wantsToWriteSeparately: boolean;
  separateWritingReason?: string;
}

export interface OpinionDraft {
  type: OpinionType;
  authorId: JusticeId;
  joinedBy: JusticeId[];
  text: string;
  syllabus?: string;
}

export interface CaseResult {
  caseId: string;
  votes: ConferenceVote[];
  majorityDirection: VoteDirection;
  opinions: OpinionDraft[];
  majorityAuthor: JusticeId;
  dissentAuthor?: JusticeId;
}

export type GamePhase =
  | 'boot'
  | 'title'
  | 'case_select'
  | 'overworld'
  | 'chamber'
  | 'library'
  | 'courtroom_opening'
  | 'courtroom_examination'
  | 'courtroom_objection'
  | 'conference'
  | 'vote_reveal'
  | 'opinion_output'
  | 'results';

export type OverworldRoom =
  | 'lobby'
  | 'chambers'
  | 'library'
  | 'conference'
  | 'courtroom';

export interface GameState {
  phase: GamePhase;
  selectedCase: CaseData | null;
  currentRoom: OverworldRoom;
  selectedJustice: JusticeId | null;
  collectedEvidence: string[];
  presentedEvidence: string[];
  patienceMeter: number;
  conferenceVotes: ConferenceVote[];
  opinions: OpinionDraft[];
  dialogueHistory: { speaker: string; text: string }[];
  visitedRooms: OverworldRoom[];
  talkedToJustices: JusticeId[];
}

export interface DialogueLine {
  speaker: string;
  text: string;
  expression?: Expression;
  choices?: { label: string; nextId: string }[];
}
