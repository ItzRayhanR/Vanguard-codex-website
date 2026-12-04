import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateInterestBonus,
  clampDt,
  computeFpsSpread,
  evaluateDodgeDirection,
  evaluateFpsShot,
  isTimingWindowHit,
  isWaveFreezeHealthy,
} from './simulationRules';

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

test('computeFpsSpread and evaluateFpsShot reward zero-velocity headshots', () => {
  assert.equal(computeFpsSpread(5, 'standard'), 0);
  assert.ok(computeFpsSpread(180, 'standard') > 10);
  assert.equal(evaluateFpsShot(200, 110, 202, 112, 0, 'standard'), 'headshot');
  assert.equal(evaluateFpsShot(200, 138, 202, 112, 0, 'standard'), 'body');
  assert.equal(evaluateFpsShot(200, 110, 202, 112, 18, 'standard'), 'miss');
});

test('isWaveFreezeHealthy requires 3-4 casters outside tower range', () => {
  assert.equal(isWaveFreezeHealthy(3, 210, 150), true);
  assert.equal(isWaveFreezeHealthy(2, 210, 150), false);
  assert.equal(isWaveFreezeHealthy(4, 120, 150), false);
});

test('isTimingWindowHit narrows tolerance in hard mode', () => {
  assert.equal(isTimingWindowHit(310, 260, 420, 'standard'), true);
  assert.equal(isTimingWindowHit(265, 260, 420, 'standard'), true);
  assert.equal(isTimingWindowHit(265, 260, 420, 'hard'), false);
});

test('calculateInterestBonus calculates +1 per 10g up to cap', () => {
  assert.equal(calculateInterestBonus(29), 2);
  assert.equal(calculateInterestBonus(30), 3);
  assert.equal(calculateInterestBonus(75), 5);
});
