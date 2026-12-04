import { useEffect, useState } from 'react';
import { Award, CheckCircle2, Flame, RotateCcw, Sparkles, Swords } from 'lucide-react';
import type { GameTip, SimMode } from '../types/codex';
import { soundFx } from '../utils/soundFx';
import { ActionRpgSim } from './simulations/ActionRpgSim';
import { FightingSim } from './simulations/FightingSim';
import { MobaSim } from './simulations/MobaSim';
import { RoguelikeSim } from './simulations/RoguelikeSim';
import { TacticalFpsSim } from './simulations/TacticalFpsSim';

interface SimulationArenaProps {
  tip: GameTip;
  isDrillCleared: boolean;
  isStandardCleared: boolean;
  isHardCleared: boolean;
  bestScore?: string;
  onClearDrill: (tipId: string) => void;
  onClearSim: (tipId: string, mode: SimMode, scoreSummary: string) => void;
}

type SimPhase = 'ready' | 'playing' | 'victory' | 'defeat';

export function SimulationArena({
  tip,
  isDrillCleared,
  isStandardCleared,
  isHardCleared,
  bestScore,
  onClearDrill,
  onClearSim,
}: SimulationArenaProps) {
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [mode, setMode] = useState<SimMode>('standard');
  const [phase, setPhase] = useState<SimPhase>('ready');
  const [outcomeSummary, setOutcomeSummary] = useState<string>('');
  const [runNonce, setRunNonce] = useState(0);

  useEffect(() => {
    setSelectedOption(null);
    setMode('standard');
    setPhase('ready');
    setOutcomeSummary('');
    setRunNonce((n) => n + 1);
  }, [tip.id]);

  const handleModeSwitch = (nextMode: SimMode) => {
    if (nextMode === mode) return;
    soundFx.playSelect();
    setMode(nextMode);
    setPhase('ready');
    setOutcomeSummary('');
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
    setPhase('playing');
  };

  const handleFinishSim = (won: boolean, scoreSummary: string) => {
    setOutcomeSummary(scoreSummary);
    setPhase(won ? 'victory' : 'defeat');
    if (won) {
      onClearSim(tip.id, mode, scoreSummary);
    }
  };

  const handleRetrySim = () => {
    soundFx.playSelect();
    setOutcomeSummary('');
    setRunNonce((n) => n + 1);
    setPhase('playing');
  };

  const renderSimulation = () => {
    const commonProps = {
      tip,
      mode,
      phase,
      onStart: handleStartSim,
      onFinish: handleFinishSim,
    };

    switch (tip.genre) {
      case 'Action RPG':
        return <ActionRpgSim key={`${tip.id}-${mode}-${runNonce}`} {...commonProps} />;
      case 'Tactical FPS':
        return <TacticalFpsSim key={`${tip.id}-${mode}-${runNonce}`} {...commonProps} />;
      case 'MOBA':
        return <MobaSim key={`${tip.id}-${mode}-${runNonce}`} {...commonProps} />;
      case 'Fighting':
        return <FightingSim key={`${tip.id}-${mode}-${runNonce}`} {...commonProps} />;
      case 'Roguelike':
        return <RoguelikeSim key={`${tip.id}-${mode}-${runNonce}`} {...commonProps} />;
    }
  };

  const modeCleared = mode === 'standard' ? isStandardCleared : isHardCleared;
  const modeXpReward = mode === 'standard' ? 40 : 30;

  return (
    <section
      id="practice-drills"
      data-testid="sim-arena"
      data-sim-state={phase}
      aria-label="Live tactical simulation arena and warmup check"
      className="mc-panel scroll-mt-24 p-6"
    >
      {/* Arena Header */}
      <div className="flex flex-col gap-4 border-b-2 border-[#080519] pb-5 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[11px] text-[#FF6B9C]">
            <span>LIVE CHALLENGE ARENA</span>
            <span aria-hidden="true" className="text-indigo-400/60">
              ·
            </span>
            <span className="text-indigo-200">Entry {tip.index}</span>
            <span aria-hidden="true" className="text-indigo-400/60">
              ·
            </span>
            <span className="text-indigo-200">{tip.genre}</span>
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

        {/* Standard / Hard Mode Switcher */}
        <div
          role="group"
          aria-label="Simulation difficulty mode"
          className="flex flex-wrap items-center gap-2 shrink-0"
        >
          <button
            type="button"
            onClick={() => handleModeSwitch('standard')}
            aria-pressed={mode === 'standard'}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 font-display text-xs font-bold whitespace-nowrap ${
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
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 font-display text-xs font-bold whitespace-nowrap ${
              mode === 'hard'
                ? 'mc-btn-emerald'
                : 'mc-btn text-indigo-100 hover:text-white'
            }`}
          >
            <Flame className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Hard Mode (+30 XP)</span>
            {isHardCleared && (
              <CheckCircle2 className="h-3.5 w-3.5 text-white" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Arena Split: Left Q/A Warmup + Right Live Playable Simulation */}
      <div className="mt-6 grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Relocated Warmup Q/A Card */}
        <div
          data-testid="arena-qa-card"
          className="mc-slot p-5 lg:col-span-5"
        >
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

        {/* Live Playable Genre Simulation */}
        <div className="relative mc-slot p-4 sm:p-5 lg:col-span-7">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Award className="h-4 w-4 text-[#C084FC]" aria-hidden="true" />
              <h3 className="font-display text-lg font-bold tracking-wide text-indigo-50">
                Live Field Simulation ({mode === 'hard' ? 'Hard Trial' : 'Standard Trial'})
              </h3>
            </div>
            <span
              className={`font-mono text-[11px] tabular-nums ${
                modeCleared ? 'text-[#5CE1E6]' : 'text-[#FF6B9C]'
              }`}
            >
              {modeCleared
                ? `Cleared (+${modeXpReward} XP)`
                : `Reward: +${modeXpReward} XP`}
            </span>
          </div>

          {renderSimulation()}

          {/* Outcome Overlay (Solid Pixel Card, No Backdrop Blur) */}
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
                      ? `${mode === 'hard' ? 'Hard Mode' : 'Standard Trial'} Cleared!`
                      : 'Trial Failed — Reset & Adjust'}
                  </div>
                  <p className="mt-1 font-mono text-xs text-indigo-100">
                    {outcomeSummary || tip.simConfig.objectiveLabel}
                    {phase === 'victory' && ` · +${modeXpReward} XP`}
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
                    Retry Trial
                  </button>

                  {phase === 'victory' && mode === 'standard' && (
                    <button
                      type="button"
                      onClick={() => handleModeSwitch('hard')}
                      className="mc-btn-emerald inline-flex items-center gap-1.5 px-4 py-2 font-display text-xs font-bold"
                    >
                      <Flame className="h-3.5 w-3.5" aria-hidden="true" />
                      Try Hard Mode (+30 XP)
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
