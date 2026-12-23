export type GameMode = 'estimate' | 'exact';

export type ChallengeType = '30s' | '60s' | '5q' | '10q';

export type AppTab = 'play' | 'progress' | 'android';

export type PlayStage = 'setup' | 'playing' | 'summary';

export type AnswerGrade = 'spot_on' | 'close' | 'good' | 'rough' | 'miss';

export interface TipQuestion {
  id: string;
  bill: number;
  tipPercent: number;
  exactTip: number;
  hint: string;
}

export interface QuestionResult {
  question: TipQuestion;
  guess: number;
  diffDollars: number;
  errorPercent: number;
  timeSeconds: number;
  accuracyPoints: number;
  speedBonus: number;
  totalPoints: number;
  grade: AnswerGrade;
  gradeLabel: string;
}

export interface SessionRecord {
  id: string;
  timestamp: number;
  mode: GameMode;
  challenge: ChallengeType;
  tipPercents: number[];
  score: number;
  questionsAnswered: number;
  avgTimeSeconds: number;
  avgErrorPercent: number;
  avgDollarError: number;
  spotOnCount: number;
  results: QuestionResult[];
}

export interface GameSettings {
  mode: GameMode;
  challenge: ChallengeType;
  tipPercents: number[];
  soundEnabled: boolean;
  showHints: boolean;
}

export interface DailyAdState {
  enabled: boolean;
  lastShownDate: string | null; // YYYY-MM-DD local date
}

export const AVAILABLE_TIP_PERCENTS = [10, 12, 15, 18, 20, 22, 25] as const;

export const CHALLENGE_OPTIONS: {
  id: ChallengeType;
  label: string;
  detail: string;
  durationSec?: number;
  questionCount?: number;
}[] = [
  { id: '30s', label: '30s Sprint', detail: 'Timed rush', durationSec: 30 },
  { id: '60s', label: '60s Timed', detail: 'Standard round', durationSec: 60 },
  { id: '5q', label: '5 Checks', detail: 'Quick warm-up', questionCount: 5 },
  { id: '10q', label: '10 Checks', detail: 'Full set', questionCount: 10 },
];
