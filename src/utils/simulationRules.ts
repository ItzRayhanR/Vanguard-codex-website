import type { ArenaPlayMode, SimConfig, SimMode } from '../types/codex';

export function clampDt(rawDt: number): number {
  if (!Number.isFinite(rawDt) || rawDt < 0) return 0;
  return Math.min(rawDt, 0.05);
}

export interface ResolvedSimRunParams {
  goal: number;
  durationSec: number;
  playerMaxHp: number;
  speedMult: number;
  windowMult: number;
}

export function resolveSimRunParams(
  simConfig: SimConfig,
  mode: SimMode,
  playMode: ArenaPlayMode,
): ResolvedSimRunParams {
  const playerMaxHp = mode === 'nightmare' ? 1 : mode === 'hard' ? 2 : 3;
  const speedMult = mode === 'nightmare' ? 1.48 : mode === 'hard' ? 1.24 : 1.0;
  const windowMult = mode === 'nightmare' ? 0.68 : mode === 'hard' ? 0.84 : 1.0;

  if (playMode === 'endless') {
    return {
      goal: 9999,
      durationSec: 0,
      playerMaxHp,
      speedMult,
      windowMult,
    };
  }

  if (playMode === 'time-attack') {
    const baseGoal = simConfig.timeAttackGoal ?? simConfig.hardGoal;
    const baseSec = simConfig.timeAttackSec ?? Math.max(14, simConfig.hardDurationSec - 5);
    const goal = mode === 'nightmare' ? baseGoal + 2 : baseGoal;
    const durationSec = mode === 'nightmare' ? Math.max(12, baseSec - 2) : baseSec;
    return {
      goal,
      durationSec,
      playerMaxHp,
      speedMult: speedMult * 1.12,
      windowMult,
    };
  }

  const goal =
    mode === 'nightmare'
      ? (simConfig.nightmareGoal ?? Math.ceil(simConfig.hardGoal * 1.4))
      : mode === 'hard'
        ? simConfig.hardGoal
        : simConfig.standardGoal;

  const durationSec =
    mode === 'nightmare'
      ? (simConfig.nightmareDurationSec ?? Math.max(14, simConfig.hardDurationSec - 4))
      : mode === 'hard'
        ? simConfig.hardDurationSec
        : simConfig.standardDurationSec;

  return {
    goal,
    durationSec,
    playerMaxHp,
    speedMult,
    windowMult,
  };
}

export function computeEndlessWaveParams(wave: number, mode: SimMode): {
  speedMult: number;
  hazardDensity: number;
  cooldownMult: number;
} {
  const safeWave = Math.max(1, Math.floor(wave));
  const baseSpeed = mode === 'nightmare' ? 1.38 : mode === 'hard' ? 1.18 : 1.0;
  const speedMult = Number(Math.min(2.4, baseSpeed + (safeWave - 1) * 0.1).toFixed(2));
  const hazardDensity = Math.min(6, 1 + Math.floor((safeWave - 1) / 2));
  const cooldownMult = Number(Math.max(0.45, 1 / speedMult).toFixed(2));
  return { speedMult, hazardDensity, cooldownMult };
}

export function evaluateTimeAttackMedal(elapsedSec: number, limitSec: number): 'S' | 'A' | 'B' {
  const safeLimit = Math.max(1, limitSec);
  const ratio = elapsedSec / safeLimit;
  if (ratio <= 0.65) return 'S';
  if (ratio <= 0.85) return 'A';
  return 'B';
}

// Action RPG: evaluate whether a player dodge direction is inward (opposite swing) vs backward
export function evaluateDodgeDirection(
  playerX: number,
  playerY: number,
  bossX: number,
  bossY: number,
  moveDx: number,
  moveDy: number,
): 'inward' | 'backward' | 'neutral' {
  const toBossX = bossX - playerX;
  const toBossY = bossY - playerY;
  const dist = Math.hypot(toBossX, toBossY);
  const moveLen = Math.hypot(moveDx, moveDy);
  if (dist < 1 || moveLen < 0.01) return 'neutral';

  const dot = (toBossX / dist) * (moveDx / moveLen) + (toBossY / dist) * (moveDy / moveLen);
  if (dot >= 0.25) return 'inward';
  if (dot <= -0.25) return 'backward';
  return 'neutral';
}

// Tactical FPS: compute crosshair spread radius based on lateral movement speed and mode
export function computeFpsSpread(absVelocity: number, mode: SimMode): number {
  const deadzone = mode === 'nightmare' ? 9 : mode === 'hard' ? 14 : 26;
  if (absVelocity <= deadzone) return 0;
  const scale = mode === 'nightmare' ? 0.22 : 0.16;
  return Math.min(36, Math.round((absVelocity - deadzone) * scale));
}

// Tactical FPS: check whether shot lands at head height vs body vs miss
export function evaluateFpsShot(
  crosshairX: number,
  crosshairY: number,
  targetX: number,
  targetHeadY: number,
  spread: number,
  mode: SimMode,
): 'headshot' | 'body' | 'miss' {
  const maxAllowedSpread = mode === 'nightmare' ? 2 : mode === 'hard' ? 3 : 6;
  if (spread > maxAllowedSpread) return 'miss';

  const dx = Math.abs(crosshairX - targetX);
  const hitWidth = mode === 'nightmare' ? 12 : mode === 'hard' ? 15 : 19;
  if (dx > hitWidth) return 'miss';

  const dyHead = Math.abs(crosshairY - targetHeadY);
  const headTol = mode === 'nightmare' ? 11 : 14;
  if (dyHead <= headTol) return 'headshot';
  if (crosshairY > targetHeadY + headTol && crosshairY <= targetHeadY + 46) return 'body';
  return 'miss';
}

// MOBA: determine if a lane wave freeze is valid (3-4 casters outside turret range)
export function isWaveFreezeHealthy(
  enemyCasterCount: number,
  waveCenterX: number,
  turretRangeX: number,
): boolean {
  return enemyCasterCount >= 3 && enemyCasterCount <= 4 && waveCenterX > turretRangeX;
}

// Fighting: check if current elapsed frame offset lands inside the valid timing window
export function isTimingWindowHit(
  elapsedMs: number,
  windowStartMs: number,
  windowEndMs: number,
  mode: SimMode,
): boolean {
  if (mode === 'nightmare') {
    const center = (windowStartMs + windowEndMs) / 2;
    const halfWidth = (windowEndMs - windowStartMs) * 0.22;
    return elapsedMs >= center - halfWidth && elapsedMs <= center + halfWidth;
  }
  if (mode === 'hard') {
    const center = (windowStartMs + windowEndMs) / 2;
    const halfWidth = (windowEndMs - windowStartMs) * 0.32;
    return elapsedMs >= center - halfWidth && elapsedMs <= center + halfWidth;
  }
  return elapsedMs >= windowStartMs && elapsedMs <= windowEndMs;
}

// Roguelike: calculate interest gold earned at end of round (+1 per 10g up to cap)
export function calculateInterestBonus(gold: number, cap = 50): number {
  const clamped = Math.max(0, Math.min(cap, Math.floor(gold)));
  return Math.floor(clamped / 10);
}

// Battle Royale: evaluate high-ground storm rotation advantage
export function evaluateHighGroundRotation(
  playerElevation: number,
  enemyElevation: number,
  insideSafeZone: boolean,
): 'dominant' | 'contested' | 'storm-exposed' {
  if (!insideSafeZone) return 'storm-exposed';
  if (playerElevation > enemyElevation + 0.4) return 'dominant';
  return 'contested';
}

// RTS: evaluate concave flank efficiency from arc spread degrees & idle workers
export function evaluateRtsConcaveEfficiency(arcSpreadDeg: number, idleWorkers: number): number {
  const spreadScore = Math.min(100, Math.max(25, Math.round((arcSpreadDeg / 130) * 100)));
  const penalty = Math.max(0, idleWorkers) * 8;
  return Math.max(10, spreadScore - penalty);
}

// Platformer: check if jump can legally trigger from ground, coyote grace, or jump buffer
export function canTriggerPlatformerJump(
  isGrounded: boolean,
  timeSinceLedgeSec: number,
  mode: SimMode,
): boolean {
  if (isGrounded) return true;
  const coyoteLimit = mode === 'nightmare' ? 0.08 : mode === 'hard' ? 0.1 : 0.13;
  return timeSinceLedgeSec >= 0 && timeSinceLedgeSec <= coyoteLimit;
}
