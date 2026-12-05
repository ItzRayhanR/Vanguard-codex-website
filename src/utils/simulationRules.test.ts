import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateInterestBonus,
  canTriggerPlatformerJump,
  clampDt,
  computeEndlessWaveParams,
  computeFpsSpread,
  evaluateDodgeDirection,
  evaluateFpsShot,
  evaluateHighGroundRotation,
  evaluateRtsConcaveEfficiency,
  evaluateTimeAttackMedal,
  isTimingWindowHit,
  isWaveFreezeHealthy,
  resolveSimRunParams,
} from './simulationRules';
import type { SimConfig } from '../types/codex';

const MOCK_SIM_CONFIG: SimConfig = {
  variant: 'dodge-inward',
  objectiveLabel: 'Evade 3 sweeps',
  controlsHint: 'WASD + Space',
  standardGoal: 3,
  hardGoal: 5,
  nightmareGoal: 7,
  standardDurationSec: 32,
  hardDurationSec: 28,
  nightmareDurationSec: 24,
  timeAttackGoal: 6,
  timeAttackSec: 20,
};

test('clampDt caps frame delta time at 50ms and rejects negatives', () => {
  assert.equal(clampDt(0.25), 0.05);
  assert.equal(clampDt(0.016), 0.016);
  assert.equal(clampDt(-0.1), 0);
});

test('evaluateDodgeDirection detects inward vs backward dodges', () => {
  assert.equal(evaluateDodgeDirection(300, 200, 200, 200, -1, 0), 'inward');
  assert.equal(evaluateDodgeDirection(300, 200, 200, 200, 1, 0), 'backward');
  assert.equal(evaluateDodgeDirection(300, 200, 200, 200, 0, 0), 'neutral');
});

test('computeFpsSpread and evaluateFpsShot reward zero-velocity headshots and tighten on nightmare', () => {
  assert.equal(computeFpsSpread(5, 'standard'), 0);
  assert.ok(computeFpsSpread(180, 'standard') > 10);
  assert.equal(evaluateFpsShot(200, 110, 202, 112, 0, 'standard'), 'headshot');
  assert.equal(evaluateFpsShot(200, 110, 202, 112, 3, 'nightmare'), 'miss');
  assert.equal(evaluateFpsShot(200, 138, 202, 112, 0, 'standard'), 'body');
});

test('isWaveFreezeHealthy requires 3-4 casters outside tower range', () => {
  assert.equal(isWaveFreezeHealthy(3, 210, 150), true);
  assert.equal(isWaveFreezeHealthy(2, 210, 150), false);
  assert.equal(isWaveFreezeHealthy(4, 120, 150), false);
});

test('isTimingWindowHit narrows tolerance progressively in hard and nightmare mode', () => {
  assert.equal(isTimingWindowHit(310, 260, 420, 'standard'), true);
  assert.equal(isTimingWindowHit(265, 260, 420, 'standard'), true);
  assert.equal(isTimingWindowHit(265, 260, 420, 'hard'), false);
  assert.equal(isTimingWindowHit(300, 260, 420, 'hard'), true);
  assert.equal(isTimingWindowHit(300, 260, 420, 'nightmare'), false);
  assert.equal(isTimingWindowHit(340, 260, 420, 'nightmare'), true);
});

test('calculateInterestBonus calculates +1 per 10g up to cap', () => {
  assert.equal(calculateInterestBonus(29), 2);
  assert.equal(calculateInterestBonus(30), 3);
  assert.equal(calculateInterestBonus(75), 5);
});

test('resolveSimRunParams configures nightmare 1-HP, time attack, and endless params', () => {
  const nightmare = resolveSimRunParams(MOCK_SIM_CONFIG, 'nightmare', 'trial');
  assert.equal(nightmare.playerMaxHp, 1);
  assert.equal(nightmare.goal, 7);
  assert.equal(nightmare.durationSec, 24);

  const timeAttack = resolveSimRunParams(MOCK_SIM_CONFIG, 'standard', 'time-attack');
  assert.equal(timeAttack.goal, 6);
  assert.equal(timeAttack.durationSec, 20);

  const endless = resolveSimRunParams(MOCK_SIM_CONFIG, 'hard', 'endless');
  assert.equal(endless.durationSec, 0);
  assert.equal(endless.playerMaxHp, 2);
});

test('computeEndlessWaveParams escalates speed and hazards across waves', () => {
  const wave1 = computeEndlessWaveParams(1, 'standard');
  const wave5 = computeEndlessWaveParams(5, 'nightmare');
  assert.ok(wave5.speedMult > wave1.speedMult);
  assert.ok(wave5.hazardDensity > wave1.hazardDensity);
});

test('evaluateTimeAttackMedal, Battle Royale, RTS, and Platformer helpers compute valid outcomes', () => {
  assert.equal(evaluateTimeAttackMedal(10, 20), 'S');
  assert.equal(evaluateTimeAttackMedal(16, 20), 'A');
  assert.equal(evaluateTimeAttackMedal(19, 20), 'B');
  assert.equal(evaluateHighGroundRotation(2.0, 0.2, true), 'dominant');
  assert.equal(evaluateHighGroundRotation(2.0, 0.2, false), 'storm-exposed');
  assert.ok(evaluateRtsConcaveEfficiency(120, 0) > evaluateRtsConcaveEfficiency(50, 3));
  assert.equal(canTriggerPlatformerJump(false, 0.09, 'standard'), true);
  assert.equal(canTriggerPlatformerJump(false, 0.09, 'nightmare'), false);
});
