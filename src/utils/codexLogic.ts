import type {
  CodexProgress,
  GameGenre,
  GameTip,
  MasteryFilter,
  TipDifficulty,
} from '../types/codex';

export interface TipFilterCriteria {
  genre: GameGenre | 'All';
  difficulty: TipDifficulty | 'All';
  masteryFilter: MasteryFilter;
  searchQuery: string;
  masteredIds: string[];
}

export const RANK_THRESHOLDS = [
  { title: 'Recruit', minXp: 0 },
  { title: 'Scout', minXp: 120 },
  { title: 'Vanguard', minXp: 320 },
  { title: 'Tactician', minXp: 650 },
  { title: 'Grandmaster', minXp: 1100 },
  { title: 'Legend', minXp: 1850 },
] as const;

export const XP_PER_MASTERED_TIP = 30;
export const XP_PER_DRILL_CLEAR = 25;
export const XP_PER_SIM_STANDARD = 40;
export const XP_PER_SIM_HARD = 30;
export const XP_PER_SIM_NIGHTMARE = 60;
export const XP_PER_TIME_ATTACK = 35;
export const XP_PER_ENDLESS_WAVE = 15;
export const MAX_ENDLESS_BONUS_WAVES = 20;

export function filterTips(tips: GameTip[], criteria: TipFilterCriteria): GameTip[] {
  const query = criteria.searchQuery.trim().toLowerCase();
  const masteredSet = new Set(criteria.masteredIds);

  return tips.filter((tip) => {
    if (criteria.genre !== 'All' && tip.genre !== criteria.genre) {
      return false;
    }
    if (criteria.difficulty !== 'All' && tip.difficulty !== criteria.difficulty) {
      return false;
    }
    if (criteria.masteryFilter === 'Mastered' && !masteredSet.has(tip.id)) {
      return false;
    }
    if (criteria.masteryFilter === 'Unmastered' && masteredSet.has(tip.id)) {
      return false;
    }
    if (query.length > 0) {
      const haystack = [
        tip.title,
        tip.genre,
        tip.difficulty,
        tip.impact,
        tip.summary,
        tip.commonMistake,
        ...tip.steps,
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(query)) {
        return false;
      }
    }
    return true;
  });
}

export function toggleIdInList(list: string[], id: string): string[] {
  if (list.includes(id)) {
    return list.filter((item) => item !== id);
  }
  return [...list, id];
}

export function calculateCodexProgress(
  totalTips: number,
  masteredIds: string[],
  drillClearedIds: string[],
  simStandardIds: string[] = [],
  simHardIds: string[] = [],
  simNightmareIds: string[] = [],
  timeAttackIds: string[] = [],
  endlessBestWave = 0,
): CodexProgress {
  const uniqueMastered = new Set(masteredIds);
  const uniqueDrills = new Set(drillClearedIds);
  const uniqueSimStandard = new Set(simStandardIds);
  const uniqueSimHard = new Set(simHardIds);
  const uniqueSimNightmare = new Set(simNightmareIds);
  const uniqueTimeAttack = new Set(timeAttackIds);

  const masteredCount = Math.min(totalTips, uniqueMastered.size);
  const drillCount = Math.min(totalTips, uniqueDrills.size);
  const simStandardCount = Math.min(totalTips, uniqueSimStandard.size);
  const simHardCount = Math.min(totalTips, uniqueSimHard.size);
  const simNightmareCount = Math.min(totalTips, uniqueSimNightmare.size);
  const timeAttackCount = Math.min(totalTips, uniqueTimeAttack.size);
  const clampedEndlessBest = Math.max(0, Math.floor(endlessBestWave));
  const endlessBonusXp =
    Math.min(MAX_ENDLESS_BONUS_WAVES, clampedEndlessBest) * XP_PER_ENDLESS_WAVE;

  const totalXp =
    masteredCount * XP_PER_MASTERED_TIP +
    drillCount * XP_PER_DRILL_CLEAR +
    simStandardCount * XP_PER_SIM_STANDARD +
    simHardCount * XP_PER_SIM_HARD +
    simNightmareCount * XP_PER_SIM_NIGHTMARE +
    timeAttackCount * XP_PER_TIME_ATTACK +
    endlessBonusXp;

  let currentRankIdx = 0;
  for (let i = 0; i < RANK_THRESHOLDS.length; i += 1) {
    if (totalXp >= RANK_THRESHOLDS[i].minXp) {
      currentRankIdx = i;
    }
  }

  const currentRank = RANK_THRESHOLDS[currentRankIdx];
  const nextRank =
    currentRankIdx < RANK_THRESHOLDS.length - 1
      ? RANK_THRESHOLDS[currentRankIdx + 1]
      : null;

  let progressPercent = 100;
  if (nextRank) {
    const span = nextRank.minXp - currentRank.minXp;
    const gained = totalXp - currentRank.minXp;
    progressPercent = Math.max(0, Math.min(100, Math.round((gained / span) * 100)));
  }

  return {
    masteredCount,
    drillCount,
    simStandardCount,
    simHardCount,
    simNightmareCount,
    timeAttackCount,
    endlessBestWave: clampedEndlessBest,
    endlessBonusXp,
    totalXp,
    rankTitle: currentRank.title,
    nextRankTitle: nextRank ? nextRank.title : null,
    nextRankXp: nextRank ? nextRank.minXp : null,
    progressPercent,
  };
}

export function getNextTipId(
  visibleTips: GameTip[],
  currentTipId: string,
  direction: 1 | -1,
): string | null {
  if (visibleTips.length === 0) {
    return null;
  }
  const currentIndex = visibleTips.findIndex((t) => t.id === currentTipId);
  if (currentIndex === -1) {
    return visibleTips[0].id;
  }
  const nextIndex = (currentIndex + direction + visibleTips.length) % visibleTips.length;
  return visibleTips[nextIndex].id;
}

export function validateFieldNote(rawNote: string): {
  valid: boolean;
  sanitized: string;
  error: string | null;
} {
  const trimmed = rawNote.trim();
  if (trimmed.length === 0) {
    return {
      valid: false,
      sanitized: '',
      error: 'Enter a short tactical note before saving.',
    };
  }
  if (trimmed.length > 280) {
    return {
      valid: false,
      sanitized: trimmed.slice(0, 280),
      error: 'Field notes must be 280 characters or fewer.',
    };
  }
  return {
    valid: true,
    sanitized: trimmed,
    error: null,
  };
}

export function formatLoadoutExport(tips: GameTip[]): string {
  if (tips.length === 0) {
    return 'Vanguard Codex Loadout (empty)';
  }
  const lines = tips.map(
    (tip, idx) =>
      `${idx + 1}. [${tip.genre} · ${tip.difficulty}] ${tip.title}\n   Drill: ${tip.drill}`,
  );
  return `Vanguard Codex — Pre-Match Loadout\n\n${lines.join('\n\n')}`;
}
