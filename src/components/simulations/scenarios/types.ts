import type * as THREE from 'three';
import type { ArenaPlayMode, GameTip, SimMode } from '../../../types/codex';

export interface SimHudSnapshot {
  hp: number;
  maxHp: number;
  progress: number;
  goal: number;
  wave: number;
  timeLeft: number;
  elapsedSec: number;
  statusLine: string;
  secondaryLabel: string;
  secondaryValue: string;
  cameraLabel: string;
  crosshairInfo?: {
    xPct: number;
    yPct: number;
    spreadPx: number;
    isZeroVel: boolean;
  };
}

export interface SimActionControl {
  id: string;
  label: string;
  hotkey: string;
  variant?: 'primary' | 'secondary' | 'emerald';
}

export interface SimInputFrame {
  heldKeys: Set<string>;
  justPressedKeys: Set<string>;
  pointerNdcX: number;
  pointerNdcY: number;
  pointerClicked: boolean;
  actionTriggered: string | null;
}

export interface ScenarioContext {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  tip: GameTip;
  mode: SimMode;
  playMode: ArenaPlayMode;
  goal: number;
  durationSec: number;
  playerMaxHp: number;
  speedMult: number;
  windowMult: number;
  burst: (x: number, y: number, z: number, colorHex: number, count?: number) => void;
  addTrauma: (amount: number) => void;
  triggerHitstop: (sec: number) => void;
  onFinish: (won: boolean, summary: string, meta?: { waveReached?: number; elapsedSec?: number }) => void;
  onWaveUp: (wave: number) => void;
}

export interface SimScenarioController {
  getActionControls(): SimActionControl[];
  update(dt: number, input: SimInputFrame, raycaster: THREE.Raycaster): SimHudSnapshot;
  dispose(): void;
}
