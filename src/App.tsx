import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  Search,
  Shuffle,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { CodexList } from './components/CodexList';
import { LoadoutDrawer } from './components/LoadoutDrawer';
import { SimulationArena } from './components/SimulationArena';
import { TipInspector } from './components/TipInspector';
import { GAME_TIPS, GENRES, HERO_ARTWORK_SRC } from './data/tips';
import type {
  ArenaPlayMode,
  GameGenre,
  MasteryFilter,
  SimMode,
  TipDifficulty,
} from './types/codex';
import {
  RANK_THRESHOLDS,
  calculateCodexProgress,
  filterTips,
  getNextTipId,
  toggleIdInList,
} from './utils/codexLogic';
import { soundFx } from './utils/soundFx';

const STORAGE_KEYS = {
  mastered: 'vanguard_codex_mastered_v1',
  loadout: 'vanguard_codex_loadout_v1',
  drills: 'vanguard_codex_drills_v1',
  simStandard: 'vanguard_codex_sim_standard_v1',
  simHard: 'vanguard_codex_sim_hard_v1',
  simNightmare: 'vanguard_codex_sim_nightmare_v1',
  timeAttack: 'vanguard_codex_time_attack_v1',
  endlessBestWave: 'vanguard_codex_endless_best_v1',
  simBest: 'vanguard_codex_sim_best_v1',
  notes: 'vanguard_codex_notes_v1',
  muted: 'vanguard_codex_muted_v1',
} as const;

function readStorageArray(key: string): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === 'string')
      : [];
  } catch {
    return [];
  }
}

function readStorageMap(key: string): Record<string, string> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, string>;
    }
    return {};
  } catch {
    return {};
  }
}

function readStorageMuted(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(STORAGE_KEYS.muted) === 'true';
  } catch {
    return false;
  }
}

function readStorageNumber(key: string): number {
  if (typeof window === 'undefined') return 0;
  try {
    const raw = window.localStorage.getItem(key);
    const parsed = raw ? Number(raw) : 0;
    return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : 0;
  } catch {
    return 0;
  }
}

const DIFFICULTIES: Array<TipDifficulty | 'All'> = [
  'All',
  'Foundations',
  'Intermediate',
  'Advanced',
  'Expert',
];

const MASTERY_FILTERS: MasteryFilter[] = ['All', 'Unmastered', 'Mastered'];

export default function App() {
  const [genreFilter, setGenreFilter] = useState<GameGenre | 'All'>('All');
  const [difficultyFilter, setDifficultyFilter] = useState<TipDifficulty | 'All'>('All');
  const [masteryFilter, setMasteryFilter] = useState<MasteryFilter>('All');
  const [searchQuery, setSearchQuery] = useState('');

  const [masteredIds, setMasteredIds] = useState<string[]>(() =>
    readStorageArray(STORAGE_KEYS.mastered),
  );
  const [loadoutIds, setLoadoutIds] = useState<string[]>(() =>
    readStorageArray(STORAGE_KEYS.loadout),
  );
  const [drillClearedIds, setDrillClearedIds] = useState<string[]>(() =>
    readStorageArray(STORAGE_KEYS.drills),
  );
  const [simStandardIds, setSimStandardIds] = useState<string[]>(() =>
    readStorageArray(STORAGE_KEYS.simStandard),
  );
  const [simHardIds, setSimHardIds] = useState<string[]>(() =>
    readStorageArray(STORAGE_KEYS.simHard),
  );
  const [simNightmareIds, setSimNightmareIds] = useState<string[]>(() =>
    readStorageArray(STORAGE_KEYS.simNightmare),
  );
  const [timeAttackIds, setTimeAttackIds] = useState<string[]>(() =>
    readStorageArray(STORAGE_KEYS.timeAttack),
  );
  const [endlessBestWave, setEndlessBestWave] = useState<number>(() =>
    readStorageNumber(STORAGE_KEYS.endlessBestWave),
  );
  const [simBestScores, setSimBestScores] = useState<Record<string, string>>(() =>
    readStorageMap(STORAGE_KEYS.simBest),
  );
  const [notesByTip, setNotesByTip] = useState<Record<string, string>>(() =>
    readStorageMap(STORAGE_KEYS.notes),
  );
  const [isMuted, setIsMuted] = useState<boolean>(() => readStorageMuted());

  const [selectedTipId, setSelectedTipId] = useState<string>(GAME_TIPS[0].id);
  const [isLoadoutOpen, setIsLoadoutOpen] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const inspectorSectionRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    soundFx.setMuted(isMuted);
    try {
      window.localStorage.setItem(STORAGE_KEYS.muted, String(isMuted));
    } catch {
      // Ignore storage failures
    }
  }, [isMuted]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.mastered, JSON.stringify(masteredIds));
    } catch {
      // Ignore storage failures
    }
  }, [masteredIds]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.loadout, JSON.stringify(loadoutIds));
    } catch {
      // Ignore storage failures
    }
  }, [loadoutIds]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.drills, JSON.stringify(drillClearedIds));
    } catch {
      // Ignore storage failures
    }
  }, [drillClearedIds]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_KEYS.simStandard,
        JSON.stringify(simStandardIds),
      );
    } catch {
      // Ignore storage failures
    }
  }, [simStandardIds]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.simHard, JSON.stringify(simHardIds));
    } catch {
      // Ignore storage failures
    }
  }, [simHardIds]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_KEYS.simNightmare,
        JSON.stringify(simNightmareIds),
      );
    } catch {
      // Ignore storage failures
    }
  }, [simNightmareIds]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.timeAttack, JSON.stringify(timeAttackIds));
    } catch {
      // Ignore storage failures
    }
  }, [timeAttackIds]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_KEYS.endlessBestWave,
        String(endlessBestWave),
      );
    } catch {
      // Ignore storage failures
    }
  }, [endlessBestWave]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.simBest, JSON.stringify(simBestScores));
    } catch {
      // Ignore storage failures
    }
  }, [simBestScores]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.notes, JSON.stringify(notesByTip));
    } catch {
      // Ignore storage failures
    }
  }, [notesByTip]);

  const filteredTips = useMemo(
    () =>
      filterTips(GAME_TIPS, {
        genre: genreFilter,
        difficulty: difficultyFilter,
        masteryFilter,
        searchQuery,
        masteredIds,
      }),
    [genreFilter, difficultyFilter, masteryFilter, searchQuery, masteredIds],
  );

  const activeTip = useMemo(() => {
    const matchInFiltered = filteredTips.find((tip) => tip.id === selectedTipId);
    if (matchInFiltered) return matchInFiltered;
    if (filteredTips.length > 0) return filteredTips[0];
    return GAME_TIPS.find((tip) => tip.id === selectedTipId) ?? GAME_TIPS[0];
  }, [filteredTips, selectedTipId]);

  const progress = useMemo(
    () =>
      calculateCodexProgress(
        GAME_TIPS.length,
        masteredIds,
        drillClearedIds,
        simStandardIds,
        simHardIds,
        simNightmareIds,
        timeAttackIds,
        endlessBestWave,
      ),
    [
      masteredIds,
      drillClearedIds,
      simStandardIds,
      simHardIds,
      simNightmareIds,
      timeAttackIds,
      endlessBestWave,
    ],
  );

  const savedLoadoutTips = useMemo(
    () => GAME_TIPS.filter((tip) => loadoutIds.includes(tip.id)),
    [loadoutIds],
  );

  const featuredTip = GAME_TIPS[0];

  const handleSelectTip = useCallback((id: string) => {
    soundFx.playSelect();
    setSelectedTipId(id);
  }, []);

  const handleToggleMastered = useCallback((id: string) => {
    setMasteredIds((prev) => {
      const next = toggleIdInList(prev, id);
      if (next.length > prev.length) {
        soundFx.playConfirm();
      } else {
        soundFx.playSelect();
      }
      return next;
    });
  }, []);

  const handleToggleLoadout = useCallback((id: string) => {
    soundFx.playSelect();
    setLoadoutIds((prev) => toggleIdInList(prev, id));
  }, []);

  const handleClearDrill = useCallback((id: string) => {
    soundFx.playConfirm();
    setDrillClearedIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
  }, []);

  const handleClearSim = useCallback(
    (
      tipId: string,
      mode: SimMode,
      playMode: ArenaPlayMode,
      scoreSummary: string,
      meta?: { waveReached?: number; elapsedSec?: number },
    ) => {
      soundFx.playConfirm();
      if (playMode === 'endless') {
        const wave = meta?.waveReached ?? 1;
        setEndlessBestWave((prev) => Math.max(prev, wave));
      } else if (playMode === 'time-attack') {
        setTimeAttackIds((prev) => (prev.includes(tipId) ? prev : [...prev, tipId]));
      }

      if (playMode !== 'endless') {
        if (mode === 'nightmare') {
          setSimNightmareIds((prev) => (prev.includes(tipId) ? prev : [...prev, tipId]));
        } else if (mode === 'hard') {
          setSimHardIds((prev) => (prev.includes(tipId) ? prev : [...prev, tipId]));
        } else {
          setSimStandardIds((prev) => (prev.includes(tipId) ? prev : [...prev, tipId]));
        }
      }

      const tag =
        playMode === 'endless'
          ? 'Endless'
          : playMode === 'time-attack'
            ? 'TimeAtk'
            : mode === 'nightmare'
              ? 'Nightmare'
              : mode === 'hard'
                ? 'Hard'
                : 'Std';

      setSimBestScores((prev) => ({
        ...prev,
        [tipId]: `${tag}: ${scoreSummary}`,
      }));
    },
    [],
  );

  const handleSaveNote = useCallback((id: string, note: string) => {
    soundFx.playConfirm();
    setNotesByTip((prev) => ({ ...prev, [id]: note }));
  }, []);

  const handleStepTip = useCallback(
    (direction: -1 | 1) => {
      const nextId = getNextTipId(filteredTips, activeTip.id, direction);
      if (nextId) {
        soundFx.playSelect();
        setSelectedTipId(nextId);
      }
    },
    [filteredTips, activeTip.id],
  );

  const handleResetFilters = useCallback(() => {
    soundFx.playSelect();
    setGenreFilter('All');
    setDifficultyFilter('All');
    setMasteryFilter('All');
    setSearchQuery('');
  }, []);

  const handleRandomTip = useCallback(() => {
    const pool = filteredTips.length > 1 ? filteredTips : GAME_TIPS;
    const candidates = pool.filter((t) => t.id !== activeTip.id);
    const pick = candidates[Math.floor(Math.random() * candidates.length)] ?? pool[0];
    if (pick) {
      soundFx.playSelect();
      setSelectedTipId(pick.id);
      inspectorSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [filteredTips, activeTip.id]);

  const handleInspectFeatured = useCallback(() => {
    soundFx.playSelect();
    setGenreFilter('All');
    setDifficultyFilter('All');
    setMasteryFilter('All');
    setSearchQuery('');
    setSelectedTipId(featuredTip.id);
    inspectorSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [featuredTip.id]);

  const handleResetAllProgress = useCallback(() => {
    soundFx.playSelect();
    setMasteredIds([]);
    setLoadoutIds([]);
    setDrillClearedIds([]);
    setSimStandardIds([]);
    setSimHardIds([]);
    setSimNightmareIds([]);
    setTimeAttackIds([]);
    setEndlessBestWave(0);
    setSimBestScores({});
    setNotesByTip({});
    setConfirmResetOpen(false);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditing =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable);

      if (e.key === 'Escape' && isLoadoutOpen) {
        setIsLoadoutOpen(false);
        return;
      }

      if (isEditing) {
        return;
      }

      const simActive = Boolean(document.querySelector('[data-sim-state="playing"]'));
      if (simActive) {
        return;
      }

      if (e.key === '/') {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        handleStepTip(1);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        handleStepTip(-1);
      } else if (e.key.toLowerCase() === 'm') {
        e.preventDefault();
        handleToggleMastered(activeTip.id);
      } else if (e.key.toLowerCase() === 'b') {
        e.preventDefault();
        handleToggleLoadout(activeTip.id);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    isLoadoutOpen,
    activeTip.id,
    handleStepTip,
    handleToggleMastered,
    handleToggleLoadout,
  ]);

  return (
    <div id="top" className="min-h-screen text-slate-100">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-40 border-b-2 border-[#050312] bg-[#100B2A]">
        <div className="mx-auto flex max-w-[1380px] items-center justify-between gap-3 px-4 py-3.5 sm:gap-8 sm:px-6">
          {/* Zone 1: Single-line Brand Wordmark with Cosmic Pixel Shield Emblem */}
          <a
            href="#top"
            className="inline-flex items-center gap-2 font-display text-xl font-bold tracking-wide text-white whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5CE1E6] sm:gap-2.5 sm:text-2xl"
          >
            <svg
              width="24"
              height="24"
              viewBox="0 0 16 16"
              shapeRendering="crispEdges"
              aria-hidden="true"
              className="shrink-0"
            >
              <rect x="2" y="1" width="12" height="2" fill="#FF6B9C" />
              <rect x="2" y="3" width="12" height="7" fill="#231A52" />
              <rect x="2" y="3" width="2" height="7" fill="#C084FC" />
              <rect x="12" y="3" width="2" height="7" fill="#7E22CE" />
              <rect x="4" y="10" width="8" height="2" fill="#231A52" />
              <rect x="4" y="10" width="2" height="2" fill="#C084FC" />
              <rect x="10" y="10" width="2" height="2" fill="#7E22CE" />
              <rect x="6" y="12" width="4" height="2" fill="#FF6B9C" />
              <rect x="7" y="14" width="2" height="1" fill="#7E22CE" />
              <rect x="7" y="5" width="2" height="4" fill="#5CE1E6" />
              <rect x="5" y="7" width="2" height="2" fill="#5CE1E6" />
              <rect x="9" y="5" width="2" height="2" fill="#5CE1E6" />
            </svg>
            <span>Vanguard Codex</span>
          </a>

          {/* Zone 2: 4 Clean Single-Line Nav Links */}
          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-7 font-display text-base font-medium text-indigo-200/85 md:flex"
          >
            <a
              href="#top"
              className="transition-colors hover:text-[#F5D0FE] whitespace-nowrap shrink-0"
            >
              Spotlight
            </a>
            <a
              href="#codex-library"
              className="transition-colors hover:text-[#F5D0FE] whitespace-nowrap shrink-0"
            >
              Codex Library
            </a>
            <a
              href="#practice-drills"
              className="transition-colors hover:text-[#F5D0FE] whitespace-nowrap shrink-0"
            >
              Challenge Arena
            </a>
            <a
              href="#rank-guide"
              className="transition-colors hover:text-[#F5D0FE] whitespace-nowrap shrink-0"
            >
              Rank Guide
            </a>
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => {
                soundFx.playSelect();
                setIsLoadoutOpen(true);
              }}
              className="mc-btn-gold inline-flex items-center gap-1.5 px-3 py-2 font-display text-xs font-bold whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5CE1E6] sm:gap-2 sm:px-4 sm:text-sm"
            >
              <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="tabular-nums">
                Saved Loadout ({loadoutIds.length})
              </span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1380px] space-y-10 px-4 py-8 sm:px-6">
        {/* Hero Tactical Briefing + Full-Width Progress Strip */}
        <section aria-label="Featured tactical tip" className="space-y-4">
          <div className="mc-panel relative overflow-hidden">
            <div className="grid items-stretch lg:grid-cols-12">
              <div className="relative z-10 flex flex-col justify-center p-7 sm:p-10 lg:col-span-6">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-display text-sm font-semibold text-[#F472B6]">
                  <span>Tip of the Day</span>
                  <span aria-hidden="true" className="text-indigo-400/60">
                    ·
                  </span>
                  <span className="text-indigo-200">{featuredTip.genre}</span>
                  <span aria-hidden="true" className="text-indigo-400/60">
                    ·
                  </span>
                  <span className="text-indigo-200">{featuredTip.difficulty}</span>
                </div>

                <h1 className="mt-3 font-display text-4xl font-bold tracking-tight text-white [text-wrap:balance] sm:text-5xl">
                  Master Game Mechanics Like a Veteran
                </h1>

                <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-indigo-100/85">
                  Browse field-tested strategies across 8 genres including Action RPG, Tactical FPS,
                  MOBA, Fighting, Roguelike, Battle Royale, RTS, and Platformer. Study schematics,
                  survive 3D voxel challenges, and build a pre-match loadout.
                </p>

                <div className="mt-7 flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={handleInspectFeatured}
                    className="mc-btn-gold inline-flex items-center gap-2 px-5 py-2.5 font-display text-sm font-bold whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5CE1E6]"
                  >
                    Inspect Featured Tip
                  </button>
                  <button
                    type="button"
                    onClick={handleRandomTip}
                    className="mc-btn inline-flex items-center gap-2 px-4 py-2.5 font-display text-sm font-semibold text-indigo-50 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5CE1E6]"
                  >
                    <Shuffle className="h-4 w-4 text-[#5CE1E6]" aria-hidden="true" />
                    Random Tip
                  </button>
                </div>
              </div>

              <div className="relative min-h-[240px] lg:col-span-6">
                <img
                  src={HERO_ARTWORK_SRC}
                  alt="Blocky voxel war-room table lit by pixel torches"
                  referrerPolicy="no-referrer"
                  className="pixel-art h-full w-full object-cover object-center"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#151034] via-[#151034]/35 to-transparent lg:bg-gradient-to-r lg:from-[#151034] lg:via-[#151034]/55 lg:to-transparent"
                />
              </div>
            </div>
          </div>

          {/* 4-Column Player Codex Progress Strip with Cosmic Pixel XP Bar */}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <div className="mc-panel px-5 py-4">
              <div className="flex items-center justify-between gap-2 text-xs text-indigo-200">
                <span className="font-display text-sm font-semibold">Active Rank</span>
                <span className="font-mono text-[11px] text-[#5CE1E6] tabular-nums">
                  {progress.totalXp} XP
                </span>
              </div>
              <div className="mt-1 font-display text-2xl font-bold text-white">
                {progress.rankTitle}
              </div>
              <div
                className="mc-xp-track mt-2.5 h-3 w-full overflow-hidden"
                aria-label="Rank progress bar"
              >
                <div
                  className="mc-xp-fill h-full transition-all duration-200"
                  style={{ width: `${progress.progressPercent}%` }}
                />
              </div>
            </div>

            <div className="mc-panel px-5 py-4">
              <div className="font-display text-sm font-semibold text-slate-300">
                Tips Mastered
              </div>
              <div
                data-testid="stat-mastered-count"
                className="mt-1 font-mono text-xl font-bold text-white tabular-nums"
              >
                {progress.masteredCount} / {GAME_TIPS.length}
              </div>
              <div className="mt-2 text-xs text-indigo-300/80">+30 XP per tip</div>
            </div>

            <div className="mc-panel px-5 py-4">
              <div className="font-display text-sm font-semibold text-indigo-200">
                Arena Clears
              </div>
              <div
                data-testid="stat-drills-count"
                className="mt-1 font-mono text-xl font-bold text-white tabular-nums"
              >
                {progress.simStandardCount} / {GAME_TIPS.length} Sim
              </div>
              <div className="mt-2 text-xs text-indigo-300/80">
                {progress.simHardCount} Hard · {progress.simNightmareCount} Night · W{progress.endlessBestWave} End
              </div>
            </div>

            <div className="mc-panel px-5 py-4">
              <div className="font-display text-sm font-semibold text-indigo-200">
                Saved Loadout
              </div>
              <div
                data-testid="stat-loadout-count"
                className="mt-1 font-mono text-xl font-bold text-white tabular-nums"
              >
                {loadoutIds.length} {loadoutIds.length === 1 ? 'tip' : 'tips'}
              </div>
              <div className="mt-2 text-xs text-indigo-300/80">Pre-match queue</div>
            </div>
          </div>
        </section>

        {/* Codex Filter Toolbar & Split Workspace */}
        <section id="codex-library" aria-label="Game tips library" className="scroll-mt-24 space-y-5">
          {/* Workspace Controls */}
          <div className="mc-panel flex flex-col gap-4 p-4">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              {/* Genre Tabs */}
              <div
                role="tablist"
                aria-label="Filter by game genre"
                className="flex flex-wrap items-center gap-2"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={genreFilter === 'All'}
                  onClick={() => {
                    soundFx.playSelect();
                    setGenreFilter('All');
                  }}
                  className={`px-3.5 py-2 font-display text-xs font-bold whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5CE1E6] sm:text-sm ${
                    genreFilter === 'All'
                      ? 'mc-btn-gold'
                      : 'mc-btn text-indigo-100 hover:text-white'
                  }`}
                >
                  All Genres
                </button>
                {GENRES.map((genre) => (
                  <button
                    key={genre}
                    type="button"
                    role="tab"
                    aria-selected={genreFilter === genre}
                    onClick={() => {
                      soundFx.playSelect();
                      setGenreFilter(genre);
                    }}
                    className={`px-3.5 py-2 font-display text-xs font-bold whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5CE1E6] sm:text-sm ${
                      genreFilter === genre
                        ? 'mc-btn-gold'
                        : 'mc-btn text-indigo-100 hover:text-white'
                    }`}
                  >
                    {genre}
                  </button>
                ))}
              </div>

              {/* Search Input & Audio Toggle */}
              <div className="flex items-center gap-3">
                <div className="relative flex-1 sm:w-72">
                  <label htmlFor="codex-search" className="sr-only">
                    Search game tips
                  </label>
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-indigo-300/70"
                    aria-hidden="true"
                  />
                  <input
                    ref={searchInputRef}
                    id="codex-search"
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search tips or mechanics (/)"
                    className="mc-slot w-full py-2 pl-9 pr-9 text-sm text-indigo-50 placeholder:text-indigo-300/50 focus:outline-2 focus:outline-[#5CE1E6]"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label="Clear search query"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-indigo-300/70 hover:text-white"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setIsMuted((prev) => !prev)}
                  aria-pressed={isMuted}
                  aria-label={isMuted ? 'Unmute UI sound effects' : 'Mute UI sound effects'}
                  className="mc-btn inline-flex h-10 items-center gap-2 px-3.5 font-display text-xs font-semibold text-indigo-50 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5CE1E6]"
                >
                  {isMuted ? (
                    <>
                      <VolumeX className="h-4 w-4 text-indigo-300/70" aria-hidden="true" />
                      <span>Muted</span>
                    </>
                  ) : (
                    <>
                      <Volume2 className="h-4 w-4 text-[#5CE1E6]" aria-hidden="true" />
                      <span>Sound On</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Secondary Difficulty & Mastery Row */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-t-2 border-[#080519] pt-3">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="mr-1.5 font-display text-xs font-semibold text-indigo-300/75">
                  Difficulty:
                </span>
                {DIFFICULTIES.map((diff) => (
                  <button
                    key={diff}
                    type="button"
                    onClick={() => {
                      soundFx.playSelect();
                      setDifficultyFilter(diff);
                    }}
                    className={`px-2.5 py-1 font-display text-xs font-semibold whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5CE1E6] ${
                      difficultyFilter === diff
                        ? 'mc-slot text-[#F5D0FE]'
                        : 'text-indigo-300/75 hover:text-indigo-100'
                    }`}
                  >
                    {diff}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <span className="mr-1.5 font-display text-xs font-semibold text-indigo-300/75">
                  Status:
                </span>
                {MASTERY_FILTERS.map((status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => {
                      soundFx.playSelect();
                      setMasteryFilter(status);
                    }}
                    className={`px-2.5 py-1 font-display text-xs font-semibold whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5CE1E6] ${
                      masteryFilter === status
                        ? 'mc-slot text-[#F5D0FE]'
                        : 'text-indigo-300/75 hover:text-indigo-100'
                    }`}
                  >
                    {status}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Two-Column Split Codex View */}
          <div
            ref={inspectorSectionRef}
            className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12"
          >
            <div className="lg:col-span-5">
              <CodexList
                tips={filteredTips}
                totalCount={GAME_TIPS.length}
                selectedTipId={activeTip.id}
                masteredIds={masteredIds}
                loadoutIds={loadoutIds}
                onSelectTip={handleSelectTip}
                onResetFilters={handleResetFilters}
              />
            </div>

            <div className="lg:col-span-7">
              <TipInspector
                tip={activeTip}
                isMastered={masteredIds.includes(activeTip.id)}
                isSaved={loadoutIds.includes(activeTip.id)}
                savedNote={notesByTip[activeTip.id] ?? ''}
                onToggleMastered={handleToggleMastered}
                onToggleLoadout={handleToggleLoadout}
                onSaveNote={handleSaveNote}
                onStepTip={handleStepTip}
              />
            </div>
          </div>
        </section>

        {/* Dedicated Challenge Arena: Warmup Q/A + Live Playable 3D Voxel Simulation */}
        <SimulationArena
          tip={activeTip}
          isDrillCleared={drillClearedIds.includes(activeTip.id)}
          isStandardCleared={simStandardIds.includes(activeTip.id)}
          isHardCleared={simHardIds.includes(activeTip.id)}
          isNightmareCleared={simNightmareIds.includes(activeTip.id)}
          isTimeAttackCleared={timeAttackIds.includes(activeTip.id)}
          endlessBestWave={endlessBestWave}
          bestScore={simBestScores[activeTip.id]}
          onClearDrill={handleClearDrill}
          onClearSim={handleClearSim}
        />

        {/* Rank Progression Track */}
        <section
          id="rank-guide"
          aria-label="Rank progression thresholds"
          className="mc-panel scroll-mt-24 p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl font-bold tracking-wide text-white">
                Codex Rank Progression
              </h2>
              <p className="mt-1 text-sm text-indigo-300/80">
                Earn XP by mastering tips (+30 XP), clearing Warmup Q/A (+25 XP), and beating
                Standard (+40 XP), Hard (+30 XP), Nightmare (+60 XP), Time Attack (+35 XP), or
                Endless Survival (+15 XP/wave).
              </p>
            </div>

            {confirmResetOpen ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleResetAllProgress}
                  className="bg-red-900/70 px-3.5 py-2 font-display text-xs font-bold text-red-100 shadow-[inset_2px_2px_0_#f87171,inset_-2px_-2px_0_#7f1d1d,0_0_0_2px_#050312] hover:bg-red-800/80"
                >
                  Confirm Reset
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmResetOpen(false)}
                  className="mc-btn px-3.5 py-2 font-display text-xs font-semibold text-indigo-100 hover:text-white"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmResetOpen(true)}
                className="mc-btn px-3.5 py-2 font-display text-xs font-semibold text-indigo-100 hover:text-white"
              >
                Reset Progress
              </button>
            )}
          </div>

          <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-6">
            {RANK_THRESHOLDS.map((tier) => {
              const unlocked = progress.totalXp >= tier.minXp;
              const isCurrent = progress.rankTitle === tier.title;

              return (
                <div
                  key={tier.title}
                  className={`mc-slot px-4 py-3.5 ${
                    isCurrent
                      ? 'bg-[#281D58] shadow-[inset_2px_2px_0_#FF6B9C,inset_-2px_-2px_0_#7E22CE,0_0_0_2px_#050312]'
                      : unlocked
                        ? 'bg-[#0F2742] shadow-[inset_2px_2px_0_#5CE1E6,inset_-2px_-2px_0_#155E75,0_0_0_2px_#050312]'
                        : ''
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-base font-bold text-white whitespace-nowrap">
                      {tier.title}
                    </span>
                    <span className="font-mono text-[11px] text-indigo-200 tabular-nums whitespace-nowrap shrink-0">
                      {tier.minXp} XP
                    </span>
                  </div>
                  <div className="mt-1 text-xs text-indigo-300/75">
                    {isCurrent
                      ? 'Current Rank'
                      : unlocked
                        ? 'Unlocked'
                        : `${tier.minXp - progress.totalXp} XP needed`}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </main>

      <footer className="mt-12 border-t-2 border-[#050312] bg-[#100B2A] py-6">
        <div className="mx-auto flex max-w-[1380px] flex-wrap items-center justify-between gap-4 px-6 text-xs text-indigo-300/75">
          <span className="font-display text-sm text-indigo-100">
            Vanguard Codex · Tactical Game Strategy Archive
          </span>
          <span>All progress and field notes save automatically in your browser.</span>
        </div>
      </footer>

      <LoadoutDrawer
        isOpen={isLoadoutOpen}
        savedTips={savedLoadoutTips}
        onClose={() => setIsLoadoutOpen(false)}
        onInspectTip={(id) => {
          setSelectedTipId(id);
          inspectorSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }}
        onRemoveTip={handleToggleLoadout}
        onClearAll={() => {
          soundFx.playSelect();
          setLoadoutIds([]);
        }}
      />
    </div>
  );
}
