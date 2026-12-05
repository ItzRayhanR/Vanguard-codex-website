import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateCodexProgress,
  filterTips,
  formatLoadoutExport,
  getNextTipId,
  toggleIdInList,
  validateFieldNote,
} from './codexLogic';
import type { GameTip } from '../types/codex';

const SAMPLE_TIPS: GameTip[] = [
  {
    id: 'rpg-1',
    index: '01',
    title: 'Dodge Into Active Swings',
    genre: 'Action RPG',
    difficulty: 'Foundations',
    readTime: '2 min drill',
    impact: 'Survival',
    summary: 'Roll through weapon arcs instead of rolling away.',
    steps: ['Read shoulder windup', 'Roll inward at 45 degrees'],
    commonMistake: 'Rolling backward into the lingering blade tip.',
    drill: 'Spend 60s dodging without attacking.',
    inputs: ['L-Stick Forward', 'Space'],
    metrics: [{ label: 'Window', value: '13 frames' }],
    diagramKind: 'iframe-arc',
    drillChallenge: {
      question: 'Why dodge inward?',
      options: ['Minimize overlap frames', 'Gain mana'],
      correctIndex: 0,
      explanation: 'Moving opposite the swing reduces hitbox overlap.',
    },
    simConfig: {
      variant: 'dodge-inward',
      objectiveLabel: 'Evade 3 swings inward',
      controlsHint: 'WASD Move · Space Dodge',
      standardGoal: 3,
      hardGoal: 4,
      standardDurationSec: 30,
      hardDurationSec: 25,
    },
  },
  {
    id: 'fps-1',
    index: '02',
    title: 'Head-Level Crosshair Discipline',
    genre: 'Tactical FPS',
    difficulty: 'Intermediate',
    readTime: '3 min drill',
    impact: 'First-Shot Accuracy',
    summary: 'Keep crosshair anchored on common head-height lines.',
    steps: ['Use wall seams as elevation cues'],
    commonMistake: 'Aiming at the floor while rotating.',
    drill: 'Clear angles in deathmatch with only horizontal mouse movement.',
    inputs: ['Mouse', 'A / D'],
    metrics: [{ label: 'TTK Saved', value: '180 ms' }],
    diagramKind: 'angle-geometry',
    drillChallenge: {
      question: 'What visual cue anchors head height?',
      options: ['Door frames & box tops', 'Floor shadows'],
      correctIndex: 0,
      explanation: 'Environment props align closely with player eye level.',
    },
    simConfig: {
      variant: 'head-level',
      objectiveLabel: 'Land 4 headshots',
      controlsHint: 'Mouse Aim · Click Shoot',
      standardGoal: 4,
      hardGoal: 6,
      standardDurationSec: 25,
      hardDurationSec: 20,
    },
  },
  {
    id: 'moba-1',
    index: '03',
    title: 'Three-Caster Wave Freeze',
    genre: 'MOBA',
    difficulty: 'Advanced',
    readTime: '4 min drill',
    impact: 'Lane Control',
    summary: 'Hold three enemy caster minions outside tower range.',
    steps: ['Trim melee minions first'],
    commonMistake: 'Pulling wave under friendly tower.',
    drill: 'Hold a freeze for two full waves in practice tool.',
    inputs: ['S', 'Right Click'],
    metrics: [{ label: 'Hold Count', value: '3–4 casters' }],
    diagramKind: 'wave-freeze',
    drillChallenge: {
      question: 'How many extra enemy casters maintain a freeze?',
      options: ['3 to 4 casters', '1 melee'],
      correctIndex: 0,
      explanation: 'Three to four ranged minions stall the wave outside tower aggro.',
    },
    simConfig: {
      variant: 'wave-freeze',
      objectiveLabel: 'Hold freeze for 12s',
      controlsHint: 'Click Last-Hit · S Freeze',
      standardGoal: 12,
      hardGoal: 15,
      standardDurationSec: 25,
      hardDurationSec: 25,
    },
  },
];

test('filterTips filters by genre, difficulty, mastery, and search query', () => {
  const fpsOnly = filterTips(SAMPLE_TIPS, {
    genre: 'Tactical FPS',
    difficulty: 'All',
    masteryFilter: 'All',
    searchQuery: '',
    masteredIds: [],
  });
  assert.equal(fpsOnly.length, 1);
  assert.equal(fpsOnly[0].id, 'fps-1');

  const masteredOnly = filterTips(SAMPLE_TIPS, {
    genre: 'All',
    difficulty: 'All',
    masteryFilter: 'Mastered',
    searchQuery: '',
    masteredIds: ['rpg-1'],
  });
  assert.equal(masteredOnly.length, 1);
  assert.equal(masteredOnly[0].id, 'rpg-1');

  const searched = filterTips(SAMPLE_TIPS, {
    genre: 'All',
    difficulty: 'All',
    masteryFilter: 'All',
    searchQuery: 'caster',
    masteredIds: [],
  });
  assert.equal(searched.length, 1);
  assert.equal(searched[0].id, 'moba-1');
});

test('toggleIdInList adds and removes IDs cleanly', () => {
  const added = toggleIdInList(['a'], 'b');
  assert.deepEqual(added, ['a', 'b']);
  const removed = toggleIdInList(added, 'a');
  assert.deepEqual(removed, ['b']);
});

test('calculateCodexProgress computes XP, rank transitions, and caps correctly', () => {
  const start = calculateCodexProgress(15, [], []);
  assert.equal(start.totalXp, 0);
  assert.equal(start.rankTitle, 'Recruit');
  assert.equal(start.nextRankTitle, 'Scout');
  assert.equal(start.progressPercent, 0);

  const scout = calculateCodexProgress(15, ['a', 'b'], ['a'], ['a'], []);
  // 2 * 30 + 1 * 25 + 1 * 40 = 125 XP -> Scout (min 120), next Vanguard (320)
  assert.equal(scout.totalXp, 125);
  assert.equal(scout.rankTitle, 'Scout');
  assert.equal(scout.nextRankTitle, 'Vanguard');
  assert.equal(scout.progressPercent, 3);

  const withHard = calculateCodexProgress(15, ['a', 'b'], ['a'], ['a'], ['a']);
  assert.equal(withHard.simHardCount, 1);
  assert.equal(withHard.totalXp, 155);
});

test('getNextTipId wraps cleanly across visible tips', () => {
  assert.equal(getNextTipId(SAMPLE_TIPS, 'rpg-1', 1), 'fps-1');
  assert.equal(getNextTipId(SAMPLE_TIPS, 'rpg-1', -1), 'moba-1');
  assert.equal(getNextTipId([], 'rpg-1', 1), null);
});

test('validateFieldNote rejects empty or over-long notes and trims valid ones', () => {
  assert.equal(validateFieldNote('   ').valid, false);
  assert.equal(validateFieldNote('x'.repeat(281)).valid, false);
  const ok = validateFieldNote('  Practice parry timing on phase 2  ');
  assert.equal(ok.valid, true);
  assert.equal(ok.sanitized, 'Practice parry timing on phase 2');
});

test('formatLoadoutExport creates readable loadout text', () => {
  const text = formatLoadoutExport([SAMPLE_TIPS[0]]);
  assert.match(text, /Dodge Into Active Swings/);
  assert.match(text, /Action RPG/);
});

test('calculateCodexProgress awards Nightmare, Time Attack, Endless XP and unlocks Legend rank', () => {
  const ids = Array.from({ length: 16 }, (_, i) => `tip-${i}`);
  // 16 mastered (480) + 16 drills (400) + 10 std (400) + 5 hard (150) + 5 nightmare (300) + 2 time attack (70) + 5 endless waves (75) = 1875
  const legend = calculateCodexProgress(
    24,
    ids,
    ids,
    ids.slice(0, 10),
    ids.slice(0, 5),
    ids.slice(0, 5),
    ids.slice(0, 2),
    5,
  );
  assert.equal(legend.simNightmareCount, 5);
  assert.equal(legend.timeAttackCount, 2);
  assert.equal(legend.endlessBestWave, 5);
  assert.equal(legend.endlessBonusXp, 75);
  assert.equal(legend.totalXp, 1875);
  assert.equal(legend.rankTitle, 'Legend');
  assert.equal(legend.nextRankTitle, null);
});

