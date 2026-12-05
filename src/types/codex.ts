export type GameGenre =
  | 'Action RPG'
  | 'Tactical FPS'
  | 'MOBA'
  | 'Fighting'
  | 'Roguelike'
  | 'Battle Royale'
  | 'RTS'
  | 'Platformer';

export type TipDifficulty = 'Foundations' | 'Intermediate' | 'Advanced' | 'Expert';

export type MasteryFilter = 'All' | 'Unmastered' | 'Mastered';

export type DiagramKind =
  | 'iframe-arc'
  | 'angle-geometry'
  | 'wave-freeze'
  | 'frame-timeline'
  | 'deck-curve'
  | 'storm-rotation'
  | 'concave-flank'
  | 'coyote-arc';

export type SimMode = 'standard' | 'hard' | 'nightmare';

export type ArenaPlayMode = 'trial' | 'time-attack' | 'endless';

export type SimVariant =
  | 'dodge-inward'
  | 'stamina-floor'
  | 'stagger-reset'
  | 'head-level'
  | 'angle-geometry'
  | 'counter-strafe'
  | 'wave-freeze'
  | 'map-glance'
  | 'objective-setup'
  | 'hit-confirm'
  | 'frame-trap'
  | 'delay-tech'
  | 'deck-thin'
  | 'elite-hp'
  | 'interest-cap'
  | 'high-ground-rotate'
  | 'armor-swap'
  | 'zone-gatekeep'
  | 'worker-macro'
  | 'concave-flank'
  | 'scout-denial'
  | 'coyote-jump'
  | 'apex-control'
  | 'momentum-dash';

export interface SimConfig {
  variant: SimVariant;
  objectiveLabel: string;
  controlsHint: string;
  standardGoal: number;
  hardGoal: number;
  nightmareGoal?: number;
  standardDurationSec: number;
  hardDurationSec: number;
  nightmareDurationSec?: number;
  timeAttackGoal?: number;
  timeAttackSec?: number;
  cameraLabel?: string;
}

export interface TipMetric {
  label: string;
  value: string;
}

export interface DrillChallenge {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface GameTip {
  id: string;
  index: string;
  title: string;
  genre: GameGenre;
  difficulty: TipDifficulty;
  readTime: string;
  impact: string;
  summary: string;
  steps: string[];
  commonMistake: string;
  drill: string;
  inputs: string[];
  metrics: TipMetric[];
  diagramKind: DiagramKind;
  drillChallenge: DrillChallenge;
  simConfig: SimConfig;
}

export interface CodexProgress {
  masteredCount: number;
  drillCount: number;
  simStandardCount: number;
  simHardCount: number;
  simNightmareCount: number;
  timeAttackCount: number;
  endlessBestWave: number;
  endlessBonusXp: number;
  totalXp: number;
  rankTitle: string;
  nextRankTitle: string | null;
  nextRankXp: number | null;
  progressPercent: number;
}
