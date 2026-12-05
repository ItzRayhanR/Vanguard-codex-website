import { useEffect, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Clock,
  Flame,
  Infinity as InfinityIcon,
  RotateCcw,
  Skull,
  Sparkles,
  Swords,
} from 'lucide-react';
import type { ArenaPlayMode, GameTip, SimMode } from '../types/codex';
import { evaluateTimeAttackMedal, resolveSimRunParams } from '../utils/simulationRules';
import { soundFx } from '../utils/soundFx';
import { VoxelArena3D } from './simulations/VoxelArena3D';

interface SimulationArenaProps {
  tip: GameTip;
  isDrillCleared: boolean;
  isStandardCleared: boolean;
  isHardCleared: boolean;
  isNightmareCleared: boolean;
  isTimeAttackCleared: boolean;
  endlessBestWave: number;
  bestScore?: string;
  onClearDrill: (tipId: string) => void;
  onClearSim: (
    tipId: string,
    mode: SimMode,
    playMode: ArenaPlayMode,
    scoreSummary: string,
    meta?: { waveReached?: number; elapsedSec?: number },
  ) => void;
}

type SimPhase = 'ready' | 'playing' | 'victory' | 'defeat';

export function SimulationArena({
  tip,
  isDrillCleared,
  isStandardCleared,
  isHardCleared,
  isNightmareCleared,
  isTimeAttackCleared,
  endlessBestWave,
  bestScore,
  onClearDrill,
  onClearSim,
}: SimulationArenaProps) {
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [mode, setMode] = useState<SimMode>('standard');
  const [playMode, setPlayMode] = useState<ArenaPlayMode>('trial');
  const [phase, setPhase] = useState<SimPhase>('ready');
  const [outcomeSummary, setOutcomeSummary] = useState<string>('');
  const [outcomeMedal, setOutcomeMedal] = useState<'S' | 'A' | 'B' | null>(null);
  const [runNonce, setRunNonce] = useState(0);

  useEffect(() => {
    setSelectedOption(null);
    setMode('standard');
    setPlayMode('trial');
    setPhase('ready');
    setOutcomeSummary('');
    setOutcomeMedal(null);
    setRunNonce((n) => n + 1);
  }, [tip.id]);

  const handleModeSwitch = (nextMode: SimMode) => {
    if (nextMode === mode) return;
    soundFx.playSelect();
    setMode(nextMode);
    setPhase('ready');
    setOutcomeSummary('');
    setOutcomeMedal(null);
    setRunNonce((n) => n + 1);
  };

  const handlePlayModeSwitch = (nextPlayMode: ArenaPlayMode) => {
    if (nextPlayMode === playMode) return;
    soundFx.playSelect();
    setPlayMode(nextPlayMode);
    setPhase('ready');
    setOutcomeSummary('');
    setOutcomeMedal(null);
    setRunNonce((n) => n + 1);
  };

  const handleAnswerDrill = (optionIdx: number) => {
    setSelectedOption(optionIdx);
    if (optionIdx === tip.drillChallenge.correctIndex) {
      onClearDrill(tip.id);
    } else {
      soundFx.playError();
    }
  };

  const handleStartSim = () => {
    soundFx.playSelect();
    setOutcomeSummary('');
    setOutcomeMedal(null);
    setPhase('playing');
  };

  const handleFinishSim = (
    won: boolean,
    scoreSummary: string,
    meta?: { waveReached?: number; elapsedSec?: number },
  ) => {
    let enrichedSummary = scoreSummary;
    if (won && playMode === 'time-attack' && meta?.elapsedSec !== undefined) {
      const resolved = resolveSimRunParams(tip.simConfig, mode, playMode);
      const medal = evaluateTimeAttackMedal(meta.elapsedSec, resolved.durationSec);
      setOutcomeMedal(medal);
      enrichedSummary = `${scoreSummary} · Rank ${medal} Medal`;
    } else {
      setOutcomeMedal(null);
    }

    setOutcomeSummary(enrichedSummary);
    setPhase(won ? 'victory' : 'defeat');

    if (won || (playMode === 'endless' && (meta?.waveReached ?? 0) > 0)) {
      onClearSim(tip.id, mode, playMode, enrichedSummary, meta);
    }
  };

  const handleRetrySim = () => {
    soundFx.playSelect();
    setOutcomeSummary('');
    setOutcomeMedal(null);
    setRunNonce((n) => n + 1);
    setPhase('playing');
  };

  const modeCleared =
    playMode === 'time-attack'
      ? isTimeAttackCleared
      : mode === 'nightmare'
        ? isNightmareCleared
        : mode === 'hard'
          ? isHardCleared
          : isStandardCleared;

  const modeXpReward =
    playMode === 'time-attack'
      ? 35
      : playMode === 'endless'
        ? 15
        : mode === 'nightmare'
          ? 60
          : mode === 'hard'
            ? 30
            : 40;

  const difficultyLabel =
    mode === 'nightmare' ? 'Nightmare' : mode === 'hard' ? 'Hard' : 'Standard';

  const playModeLabel =
    playMode === 'time-attack'
      ? 'Time Attack'
      : playMode === 'endless'
        ? 'Endless Survival'
        : 'Trial';

  return (
    <section
      id="practice-drills"
      data-testid="sim-arena"
      data-sim-state={phase}
      aria-label="Live 3D tactical simulation arena and warmup check"
      className="mc-panel scroll-mt-24 p-6"
    >
      {/* Arena Header */}
      <div className="flex flex-col gap-4 border-b-2 border-[#080519] pb-5">
        <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[11px] text-[#FF6B9C]">
              <span>LIVE 3D CHALLENGE ARENA</span>
              <span aria-hidden="true" className="text-indigo-400/60">
                ·
              </span>
              <span className="text-indigo-200">Entry {tip.index}</span>
              <span aria-hidden="true" className="text-indigo-400/60">
                ·
              </span>
              <span className="text-indigo-200">{tip.genre}</span>
              {endlessBestWave > 0 && (
                <>
                  <span aria-hidden="true" className="text-indigo-400/60">
                    ·
                  </span>
                  <span className="text-[#C084FC]">Endless Best: W{endlessBestWave}</span>
                </>
              )}
              {bestScore && (
                <>
                  <span aria-hidden="true" className="text-indigo-400/60">
                    ·
                  </span>
                  <span className="text-[#5CE1E6]">Best: {bestScore}</span>
                </>
              )}
            </div>
            <h2 className="mt-1 font-display text-2xl font-bold tracking-wide text-white sm:text-3xl">
              {tip.title}
            </h2>
          </div>

          {/* Difficulty Tier Switcher: Standard / Hard / Nightmare */}
          <div
            role="group"
            aria-label="Simulation difficulty mode"
            className="flex flex-wrap items-center gap-2 shrink-0"
          >
            <button
              type="button"
              onClick={() => handleModeSwitch('standard')}
              aria-pressed={mode === 'standard'}
              className={`inline-flex items-center gap-1.5 px-3 py-2 font-display text-xs font-bold whitespace-nowrap ${
                mode === 'standard'
                  ? 'mc-btn-gold'
                  : 'mc-btn text-indigo-100 hover:text-white'
              }`}
            >
              <Swords className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Standard (+40 XP)</span>
              {isStandardCleared && (
                <CheckCircle2 className="h-3.5 w-3.5 text-[#09061A]" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={() => handleModeSwitch('hard')}
              aria-pressed={mode === 'hard'}
              className={`inline-flex items-center gap-1.5 px-3 py-2 font-display text-xs font-bold whitespace-nowrap ${
                mode === 'hard'
                  ? 'mc-btn-emerald'
                  : 'mc-btn text-indigo-100 hover:text-white'
              }`}
            >
              <Flame className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Hard (+30 XP)</span>
              {isHardCleared && (
                <CheckCircle2 className="h-3.5 w-3.5 text-white" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              data-testid="mode-nightmare-btn"
              onClick={() => handleModeSwitch('nightmare')}
              aria-pressed={mode === 'nightmare'}
              className={`inline-flex items-center gap-1.5 px-3 py-2 font-display text-xs font-bold whitespace-nowrap ${
                mode === 'nightmare'
                  ? 'bg-rose-700 text-white shadow-[inset_2px_2px_0_#fda4af,inset_-2px_-2px_0_#881337,0_0_0_2px_#050312]'
                  : 'mc-btn text-rose-200 hover:text-white'
              }`}
            >
              <Skull className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Nightmare (+60 XP)</span>
              {isNightmareCleared && (
                <CheckCircle2 className="h-3.5 w-3.5 text-white" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Play Mode Segmented Bar: Trial / Time Attack / Endless Survival */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div
            role="group"
            aria-label="Arena game mode"
            className="flex flex-wrap items-center gap-2"
          >
            <span className="mr-1 font-display text-xs font-semibold text-indigo-300/80">
              Game Mode:
            </span>
            <button
              type="button"
              data-testid="playmode-trial-btn"
              onClick={() => handlePlayModeSwitch('trial')}
              aria-pressed={playMode === 'trial'}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 font-display text-xs font-bold whitespace-nowrap ${
                playMode === 'trial'
                  ? 'mc-slot text-[#F5D0FE]'
                  : 'mc-btn text-indigo-200 hover:text-white'
              }`}
            >
              <Award className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Trial</span>
            </button>

            <button
              type="button"
              data-testid="playmode-timeattack-btn"
              onClick={() => handlePlayModeSwitch('time-attack')}
              aria-pressed={playMode === 'time-attack'}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 font-display text-xs font-bold whitespace-nowrap ${
                playMode === 'time-attack'
                  ? 'mc-slot text-[#5CE1E6]'
                  : 'mc-btn text-indigo-200 hover:text-white'
              }`}
            >
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Time Attack (+35 XP)</span>
              {isTimeAttackCleared && (
                <CheckCircle2 className="h-3.5 w-3.5 text-[#5CE1E6]" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              data-testid="playmode-endless-btn"
              onClick={() => handlePlayModeSwitch('endless')}
              aria-pressed={playMode === 'endless'}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 font-display text-xs font-bold whitespace-nowrap ${
                playMode === 'endless'
                  ? 'mc-slot text-[#FF6B9C]'
                  : 'mc-btn text-indigo-200 hover:text-white'
              }`}
            >
              <InfinityIcon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Endless Survival (+15 XP/Wave)</span>
            </button>
          </div>

          <span className="font-mono text-[11px] text-indigo-300/80">
            {mode === 'nightmare'
              ? '1 HP Sudden Death · Tightest Windows'
              : mode === 'hard'
                ? '2 HP · Faster Telegraphs'
                : '3 HP · Balanced Cadence'}
          </span>
        </div>
      </div>

      {/* Arena Split: Left Q/A Warmup + Right Live Playable 3D Voxel Simulation */}
      <div className="mt-6 grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Relocated Warmup Q/A Card */}
        <div data-testid="arena-qa-card" className="mc-slot p-5 lg:col-span-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#FF6B9C]" aria-hidden="true" />
              <h3 className="font-display text-lg font-bold tracking-wide text-indigo-50">
                Tactical Warmup Q/A
              </h3>
            </div>
            <span className="font-mono text-[11px] tabular-nums text-[#5CE1E6]">
              {isDrillCleared ? 'Cleared (+25 XP)' : 'Reward: +25 XP'}
            </span>
          </div>

          <p className="mt-3 text-sm font-medium leading-relaxed text-indigo-100">
            {tip.drillChallenge.question}
          </p>

          <div className="mt-4 space-y-2.5">
            {tip.drillChallenge.options.map((option, idx) => {
              const isChosen = selectedOption === idx;
              const isCorrect = idx === tip.drillChallenge.correctIndex;
              const hasAnswered = selectedOption !== null;

              let optionStyle = 'mc-btn text-indigo-50';
              if (hasAnswered && isCorrect) {
                optionStyle = 'mc-btn-emerald';
              } else if (hasAnswered && isChosen && !isCorrect) {
                optionStyle =
                  'bg-rose-950/75 text-rose-100 shadow-[inset_2px_2px_0_#fb7185,inset_-2px_-2px_0_#881337,0_0_0_2px_#050312]';
              }

              return (
                <button
                  key={`${tip.id}-arena-opt-${idx}`}
                  type="button"
                  onClick={() => handleAnswerDrill(idx)}
                  className={`flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5CE1E6] ${optionStyle}`}
                >
                  <span>{option}</span>
                  {hasAnswered && isCorrect && (
                    <span className="font-mono text-[11px] text-white shrink-0">
                      Correct
                    </span>
                  )}
                  {hasAnswered && isChosen && !isCorrect && (
                    <span className="font-mono text-[11px] text-rose-200 shrink-0">
                      Try again
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {selectedOption !== null && (
            <p className="mt-3.5 text-xs leading-relaxed text-indigo-200/80">
              {tip.drillChallenge.explanation}
            </p>
          )}
        </div>

        {/* Live Playable 3D Voxel Genre Simulation */}
        <div className="relative mc-slot p-4 sm:p-5 lg:col-span-7">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Award className="h-4 w-4 text-[#C084FC]" aria-hidden="true" />
              <h3 className="font-display text-lg font-bold tracking-wide text-indigo-50">
                3D Voxel Arena ({difficultyLabel} · {playModeLabel})
              </h3>
            </div>
            <span
              className={`font-mono text-[11px] tabular-nums ${
                modeCleared ? 'text-[#5CE1E6]' : 'text-[#FF6B9C]'
              }`}
            >
              {playMode === 'endless'
                ? 'Reward: +15 XP / Wave'
                : modeCleared
                  ? `Cleared (+${modeXpReward} XP)`
                  : `Reward: +${modeXpReward} XP`}
            </span>
          </div>

          <VoxelArena3D
            tip={tip}
            mode={mode}
            playMode={playMode}
            phase={phase}
            runNonce={runNonce}
            onStart={handleStartSim}
            onFinish={handleFinishSim}
          />

          {/* Outcome Panel (Solid Pixel Card, No Backdrop Blur) */}
          {(phase === 'victory' || phase === 'defeat') && (
            <div
              role="status"
              aria-live="polite"
              className="mt-4 mc-panel border-2 border-[#050312] p-5"
            >
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div
                    className={`font-display text-xl font-bold ${
                      phase === 'victory' ? 'text-[#5CE1E6]' : 'text-rose-300'
                    }`}
                  >
                    {phase === 'victory'
                      ? `${difficultyLabel} ${playModeLabel} Cleared!${
                          outcomeMedal ? ` (Medal ${outcomeMedal})` : ''
                        }`
                      : playMode === 'endless'
                        ? 'Endless Run Complete — Score Recorded'
                        : `${difficultyLabel} Run Failed — Reset & Adjust`}
                  </div>
                  <p className="mt-1 font-mono text-xs text-indigo-100">
                    {outcomeSummary || tip.simConfig.objectiveLabel}
                    {phase === 'victory' && playMode !== 'endless' && ` · +${modeXpReward} XP`}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={handleRetrySim}
                    data-testid="sim-retry-btn"
                    className="mc-btn inline-flex items-center gap-1.5 px-4 py-2 font-display text-xs font-bold text-indigo-50"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    Retry Run
                  </button>

                  {phase === 'victory' && mode === 'standard' && (
                    <button
                      type="button"
                      onClick={() => handleModeSwitch('hard')}
                      className="mc-btn-emerald inline-flex items-center gap-1.5 px-4 py-2 font-display text-xs font-bold"
                    >
                      <Flame className="h-3.5 w-3.5" aria-hidden="true" />
                      Try Hard (+30 XP)
                    </button>
                  )}

                  {phase === 'victory' && mode === 'hard' && (
                    <button
                      type="button"
                      onClick={() => handleModeSwitch('nightmare')}
                      className="bg-rose-700 px-4 py-2 font-display text-xs font-bold text-white shadow-[inset_2px_2px_0_#fda4af,inset_-2px_-2px_0_#881337,0_0_0_2px_#050312] inline-flex items-center gap-1.5"
                    >
                      <Skull className="h-3.5 w-3.5" aria-hidden="true" />
                      Try Nightmare (+60 XP)
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
