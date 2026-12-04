import type { SimMode } from '../types/codex';

export function clampDt(rawDt: number): number {
  if (!Number.isFinite(rawDt) || rawDt < 0) return 0;
  return Math.min(rawDt, 0.05);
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
  const deadzone = mode === 'hard' ? 14 : 26;
  if (absVelocity <= deadzone) return 0;
  return Math.min(34, Math.round((absVelocity - deadzone) * 0.16));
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
  const maxAllowedSpread = mode === 'hard' ? 3 : 6;
  if (spread > maxAllowedSpread) return 'miss';

  const dx = Math.abs(crosshairX - targetX);
  const hitWidth = mode === 'hard' ? 15 : 19;
  if (dx > hitWidth) return 'miss';

  const dyHead = Math.abs(crosshairY - targetHeadY);
  if (dyHead <= 14) return 'headshot';
  if (crosshairY > targetHeadY + 14 && crosshairY <= targetHeadY + 46) return 'body';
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
