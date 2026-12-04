import { useCallback, useEffect, useRef, useState } from 'react';
import { clampDt, isTimingWindowHit } from '../../utils/simulationRules';
import { soundFx } from '../../utils/soundFx';
import type { SimRuntimeProps } from './ActionRpgSim';

interface FightingHud {
  hearts: number;
  progress: number;
  goal: number;
  timeLeft: number;
  crouchBlocking: boolean;
  stageLabel: string;
  banner: string;
}

export function FightingSim({ tip, mode, phase, onStart, onFinish }: SimRuntimeProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const onFinishRef = useRef(onFinish);
  onFinishRef.current = onFinish;

  const variant = tip.simConfig.variant;
  const goal = mode === 'hard' ? tip.simConfig.hardGoal : tip.simConfig.standardGoal;
  const duration =
    mode === 'hard' ? tip.simConfig.hardDurationSec : tip.simConfig.standardDurationSec;

  const [hud, setHud] = useState<FightingHud>({
    hearts: 3,
    progress: 0,
    goal,
    timeLeft: duration,
    crouchBlocking: false,
    stageLabel: 'NEUTRAL',
    banner: 'Prepare in the dojo',
  });

  const stateRef = useRef({
    hearts: 3,
    progress: 0,
    timeLeft: duration,
    // Shared round/exchange timers
    prepTimer: 1.4,
    // hit-confirm state
    chainStep: 0 as 0 | 1 | 2, // 0 = neutral, 1 = L1 landed, 2 = L2 confirm window open
    dummyGuard: false,
    confirmTimer: 0,
    confirmMax: mode === 'hard' ? 0.68 : 0.98,
    // frame-trap state
    trapActive: false,
    trapElapsedMs: 0,
    // delay-tech state
    wakeupActive: false,
    wakeupElapsedMs: 0,
    wakeupMixup: 'meaty' as 'meaty' | 'throw',
    wakeupResolved: false,
    crouchBlocking: false,
    // visual feedback
    p1AnimTimer: 0,
    p1AnimLabel: '',
    dummyHitTimer: 0,
    dummyColor: '#4ADE80',
    shake: 0,
    stageLabel: 'READY',
    banner: '',
    ended: false,
  });

  const resetSim = useCallback(() => {
    const firstBanner =
      variant === 'hit-confirm'
        ? 'Press Light [J] twice, then Special [L] on HIT or Safe Stop [A] on BLOCK!'
        : variant === 'frame-trap'
          ? 'Press +2 Setup [J], watch bar reach EMERALD gap, then Medium [K]!'
          : 'Hold Crouch-Block [S] on wakeup, then Delay Tech [L] inside gold/emerald beat!';

    stateRef.current = {
      hearts: 3,
      progress: 0,
      timeLeft: duration,
      prepTimer: 1.2,
      chainStep: 0,
      dummyGuard: false,
      confirmTimer: 0,
      confirmMax: mode === 'hard' ? 0.68 : 0.98,
      trapActive: false,
      trapElapsedMs: 0,
      wakeupActive: false,
      wakeupElapsedMs: 0,
      wakeupMixup: 'meaty',
      wakeupResolved: false,
      crouchBlocking: false,
      p1AnimTimer: 0,
      p1AnimLabel: '',
      dummyHitTimer: 0,
      dummyColor: '#4ADE80',
      shake: 0,
      stageLabel: variant === 'delay-tech' ? 'KNOCKDOWN PREP' : 'NEUTRAL',
      banner: firstBanner,
      ended: false,
    };

    setHud({
      hearts: 3,
      progress: 0,
      goal,
      timeLeft: duration,
      crouchBlocking: false,
      stageLabel: stateRef.current.stageLabel,
      banner: firstBanner,
    });
  }, [duration, goal, mode, variant]);

  useEffect(() => {
    resetSim();
  }, [tip.id, mode, resetSim]);

  const applyDamage = useCallback((reason: string) => {
    const s = stateRef.current;
    s.hearts -= 1;
    s.shake = 7;
    s.dummyHitTimer = 0.35;
    s.dummyColor = '#F87171';
    s.banner = reason;
    soundFx.playError();
    if (s.hearts <= 0 && !s.ended) {
      s.ended = true;
      onFinishRef.current(false, `${s.progress}/${goal} exchanges won`);
    }
  }, [goal]);

  const awardPoint = useCallback((msg: string) => {
    const s = stateRef.current;
    s.progress += 1;
    s.dummyHitTimer = 0.38;
    s.dummyColor = '#4ADE80';
    s.banner = `${msg} (${s.progress}/${goal})`;
    soundFx.playConfirm();
    if (s.progress >= goal && !s.ended) {
      s.ended = true;
      onFinishRef.current(
        true,
        `${s.hearts}/3 Hearts · ${s.progress}/${goal} clean clears`,
      );
    }
  }, [goal]);

  const handleLight = useCallback(() => {
    if (phase !== 'playing') return;
    const s = stateRef.current;
    if (s.ended) return;

    if (variant === 'hit-confirm') {
      s.p1AnimTimer = 0.22;
      s.p1AnimLabel = 'LIGHT';
      if (s.chainStep === 0) {
        s.dummyGuard = (s.progress + Math.floor(s.timeLeft * 10)) % 2 === 1;
        s.chainStep = 1;
        s.confirmTimer = 1.25;
        s.stageLabel = s.dummyGuard ? 'L1 BLOCKED' : 'L1 HIT!';
        s.banner = s.dummyGuard
          ? 'Dummy guarded L1 — chain L2 [J] then SAFE STOP [A]!'
          : 'L1 connected! Chain L2 [J] then SPECIAL [L]!';
        soundFx.playSelect();
      } else if (s.chainStep === 1) {
        s.chainStep = 2;
        s.confirmTimer = s.confirmMax;
        s.stageLabel = s.dummyGuard ? 'GUARDED — STOP!' : 'HIT! CANCEL NOW';
        s.banner = s.dummyGuard
          ? 'Blocked! Press Safe Stop [A] — do NOT Special!'
          : 'Hit Confirmed! Cancel into Special [L] now!';
        soundFx.playSelect();
      }
    } else if (variant === 'frame-trap') {
      if (s.trapActive) return;
      s.p1AnimTimer = 0.22;
      s.p1AnimLabel = '+2 POKE';
      s.trapActive = true;
      s.trapElapsedMs = 0;
      s.stageLabel = '+2 ADVANTAGE';
      s.banner = 'Wait for the EMERALD 3-frame gap, then press Medium [K]!';
      soundFx.playSelect();
    }
  }, [phase, variant]);

  const handleMedium = useCallback(() => {
    if (phase !== 'playing') return;
    const s = stateRef.current;
    if (s.ended || variant !== 'frame-trap') return;

    if (!s.trapActive) {
      s.banner = 'Start with +2 Setup [J] first to set frame advantage!';
      soundFx.playError();
      return;
    }

    s.p1AnimTimer = 0.25;
    s.p1AnimLabel = 'MEDIUM TRAP';
    s.trapActive = false;

    if (isTimingWindowHit(s.trapElapsedMs, 420, 820, mode)) {
      s.stageLabel = 'COUNTER HIT!';
      awardPoint('3f Frame Trap Counter-Hit!');
    } else if (s.trapElapsedMs < 420) {
      s.stageLabel = '0f GAP BLOCKED';
      s.banner = 'Too early — zero gap pushed you out! Press [J] & wait for green!';
      soundFx.playSelect();
    } else {
      s.stageLabel = 'INTERRUPTED';
      applyDamage('Too slow! Dummy 4f jab interrupted your startup (-1 Heart)');
    }
  }, [applyDamage, awardPoint, mode, phase, variant]);

  const handleSpecialOrTech = useCallback(() => {
    if (phase !== 'playing') return;
    const s = stateRef.current;
    if (s.ended) return;

    if (variant === 'hit-confirm') {
      s.p1AnimTimer = 0.28;
      s.p1AnimLabel = 'SPECIAL';
      if (s.chainStep === 2) {
        s.chainStep = 0;
        if (!s.dummyGuard) {
          s.stageLabel = 'COMBO LAUNCH';
          awardPoint('Clean 2-Hit Confirm');
        } else {
          s.stageLabel = 'PUNISHED (-12f)';
          applyDamage('Canceled Special into block — full punish! (-1 Heart)');
        }
      } else if (s.chainStep === 1) {
        s.chainStep = 0;
        s.stageLabel = 'BLIND CANCEL';
        applyDamage('Canceled on single light! Always do L -> L to confirm');
      } else {
        s.banner = 'Chain Light [J] x2 before Special!';
      }
    } else if (variant === 'delay-tech') {
      if (!s.wakeupActive || s.wakeupResolved) return;
      s.p1AnimTimer = 0.24;
      s.p1AnimLabel = 'THROW TECH';
      s.wakeupResolved = true;

      if (s.wakeupElapsedMs < 320) {
        s.stageLabel = 'MASHED FRAME 1';
        applyDamage('Pressed Throw on frame 1 — blown up by Meaty Strike!');
      } else if (!s.crouchBlocking) {
        s.stageLabel = 'NO BLOCK HELD';
        applyDamage('Must hold Crouch-Block [S] before delayed Throw Tech!');
      } else if (isTimingWindowHit(s.wakeupElapsedMs, 440, 900, mode)) {
        s.stageLabel = s.wakeupMixup === 'throw' ? 'THROW BROKEN!' : 'SAFE BLOCK + TECH';
        awardPoint('Clean Delay Tech defense!');
      } else {
        s.stageLabel = 'LATE TECH';
        applyDamage('Throw tech too late — thrown by dummy!');
      }
    }
  }, [applyDamage, awardPoint, mode, phase, variant]);

  const handleSafeStop = useCallback(() => {
    if (phase !== 'playing') return;
    const s = stateRef.current;
    if (s.ended || variant !== 'hit-confirm') return;

    if (s.chainStep === 2) {
      s.p1AnimTimer = 0.22;
      s.p1AnimLabel = 'SAFE STOP';
      s.chainStep = 0;
      if (s.dummyGuard) {
        s.stageLabel = '-2f SAFE';
        awardPoint('Disciplined Safe Stop on block');
      } else {
        s.stageLabel = 'DROPPED HIT';
        s.banner = 'Dummy was hit! Cancel into Special [L] when hitspark is GOLD!';
        soundFx.playSelect();
      }
    }
  }, [awardPoint, phase, variant]);

  const toggleCrouchBlock = useCallback((forced?: boolean) => {
    if (phase !== 'playing' || variant !== 'delay-tech') return;
    const s = stateRef.current;
    s.crouchBlocking = forced !== undefined ? forced : !s.crouchBlocking;
  }, [phase, variant]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (phase !== 'playing') return;

      if (e.code === 'KeyJ' && !e.repeat) {
        handleLight();
      } else if (e.code === 'KeyK' && !e.repeat) {
        handleMedium();
      } else if (e.code === 'KeyL' && !e.repeat) {
        handleSpecialOrTech();
      } else if (e.code === 'KeyA' && !e.repeat) {
        handleSafeStop();
      } else if (e.code === 'KeyS' || e.code === 'ArrowDown') {
        e.preventDefault();
        toggleCrouchBlock(true);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'KeyS' || e.code === 'ArrowDown') {
        toggleCrouchBlock(false);
      }
    };
    const onBlur = () => {
      stateRef.current.crouchBlocking = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [handleLight, handleMedium, handleSafeStop, handleSpecialOrTech, phase, toggleCrouchBlock]);

  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    let hudSyncAccum = 0;

    const tick = (now: number) => {
      const dt = clampDt((now - lastTime) / 1000);
      lastTime = now;
      const s = stateRef.current;

      if (phase === 'playing' && !s.ended) {
        s.timeLeft = Math.max(0, s.timeLeft - dt);
        if (s.timeLeft <= 0) {
          s.ended = true;
          soundFx.playError();
          onFinishRef.current(false, `${s.progress}/${goal} exchanges cleared`);
        }

        if (s.p1AnimTimer > 0) s.p1AnimTimer = Math.max(0, s.p1AnimTimer - dt);
        if (s.dummyHitTimer > 0) s.dummyHitTimer = Math.max(0, s.dummyHitTimer - dt);
        if (s.shake > 0) s.shake = Math.max(0, s.shake - dt * 20);

        if (variant === 'hit-confirm' && s.chainStep > 0) {
          s.confirmTimer -= dt;
          if (s.confirmTimer <= 0) {
            if (s.chainStep === 2 && s.dummyGuard) {
              // Waiting out safely on block also counts as safe!
              s.chainStep = 0;
              s.stageLabel = 'SAFE RESET';
              awardPoint('Held back safely on block');
            } else {
              s.chainStep = 0;
              s.stageLabel = 'WINDOW CLOSED';
              s.banner = 'Confirm window expired — press Light [J] x2 cleanly!';
            }
          }
        }

        if (variant === 'frame-trap' && s.trapActive) {
          s.trapElapsedMs += dt * 1000 * (mode === 'hard' ? 1.2 : 1);
          if (s.trapElapsedMs >= 1150) {
            s.trapActive = false;
            s.stageLabel = 'GAP MISSED';
            s.banner = 'Gap closed — press +2 Setup [J] and trap inside EMERALD bar!';
          }
        }

        if (variant === 'delay-tech') {
          if (!s.wakeupActive) {
            s.prepTimer -= dt;
            if (s.prepTimer <= 0) {
              s.wakeupActive = true;
              s.wakeupElapsedMs = 0;
              s.wakeupResolved = false;
              s.wakeupMixup = (s.progress + Math.floor(s.timeLeft)) % 2 === 0 ? 'meaty' : 'throw';
              s.stageLabel = 'WAKEUP MIXUP!';
              s.banner = 'Hold Crouch-Block [S] first, then press Throw Tech [L] in gold zone!';
            }
          } else {
            s.wakeupElapsedMs += dt * 1000 * (mode === 'hard' ? 1.18 : 1);
            if (!s.wakeupResolved && s.wakeupElapsedMs > 960) {
              s.wakeupResolved = true;
              if (s.wakeupMixup === 'throw') {
                s.stageLabel = 'THROWN!';
                applyDamage('Missed delayed throw tech against walk-up throw!');
              } else if (!s.crouchBlocking) {
                s.stageLabel = 'HIT BY MEATY!';
                applyDamage('Did not hold Crouch-Block [S] on wakeup!');
              } else {
                s.stageLabel = 'BLOCKED MEATY';
                s.banner = 'Blocked meaty — press Throw Tech [L] in the gold window too!';
              }
            }
            if (s.wakeupElapsedMs >= 1200) {
              s.wakeupActive = false;
              s.prepTimer = mode === 'hard' ? 0.85 : 1.2;
            }
          }
        }
      }

      // Render pixel dojo canvas
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.save();
          if (s.shake > 0) {
            ctx.translate((Math.random() - 0.5) * s.shake, (Math.random() - 0.5) * s.shake);
          }

          // Dojo deep cosmic walls + tatami floor
          ctx.fillStyle = '#080518';
          ctx.fillRect(0, 0, 640, 215);
          ctx.fillStyle = '#151034';
          for (let wx = 40; wx < 600; wx += 90) {
            ctx.fillRect(wx, 24, 52, 130);
            ctx.fillStyle = '#0C0822';
            ctx.fillRect(wx + 6, 32, 40, 114);
            ctx.fillStyle = '#151034';
          }
          ctx.fillStyle = '#1D1645';
          ctx.fillRect(0, 215, 640, 85);
          ctx.fillStyle = '#332770';
          ctx.fillRect(0, 215, 640, 4);

          // Center dojo divider
          ctx.fillStyle = '#281D58';
          ctx.fillRect(318, 222, 4, 34);

          // Fighter 1 (Vanguard - Left)
          const p1X = s.p1AnimTimer > 0 ? 248 : 220;
          const p1Y = s.crouchBlocking ? 156 : 132;
          const p1H = s.crouchBlocking ? 59 : 83;
          ctx.fillStyle = s.crouchBlocking ? '#5CE1E6' : '#C084FC';
          ctx.fillRect(p1X, p1Y, 44, p1H);
          ctx.fillStyle = '#09061A';
          ctx.fillRect(p1X + 24, p1Y + 12, 14, 10);
          if (s.p1AnimTimer > 0) {
            ctx.fillStyle = '#5CE1E6';
            ctx.fillRect(p1X + 44, p1Y + 20, 42, 14);
          }

          // Fighter 2 (Training Dummy / Rival - Right)
          const p2X = s.dummyHitTimer > 0 && s.dummyColor === '#4ADE80' ? 372 : 352;
          ctx.fillStyle =
            s.dummyHitTimer > 0
              ? s.dummyColor
              : s.chainStep > 0 && s.dummyGuard
                ? '#38BDF8'
                : '#FF6B9C';
          ctx.fillRect(p2X, 132, 46, 83);
          ctx.fillStyle = '#09061A';
          ctx.fillRect(p2X + 8, 144, 14, 10);

          // Hitspark / Blockspark indicator
          if (variant === 'hit-confirm' && s.chainStep > 0) {
            ctx.fillStyle = s.dummyGuard ? '#5CE1E6' : '#FF6B9C';
            ctx.fillRect(326, 148, 22, 22);
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(332, 154, 10, 10);
            ctx.font = 'bold 14px monospace';
            ctx.fillStyle = s.dummyGuard ? '#BAE6FD' : '#F5D0FE';
            ctx.fillText(s.dummyGuard ? 'BLOCKED' : 'HIT!', 306, 114);
          }

          // Timing Bar at bottom of arena
          ctx.fillStyle = '#050312';
          ctx.fillRect(40, 258, 560, 24);
          ctx.strokeStyle = '#332770';
          ctx.lineWidth = 2;
          ctx.strokeRect(40, 258, 560, 24);

          if (variant === 'hit-confirm' && s.chainStep === 2) {
            const ratio = Math.max(0, Math.min(1, s.confirmTimer / s.confirmMax));
            ctx.fillStyle = s.dummyGuard ? '#5CE1E6' : '#FF6B9C';
            ctx.fillRect(44, 262, Math.round(552 * ratio), 16);
          } else if (variant === 'frame-trap') {
            const winStart = mode === 'hard' ? 0.41 : 0.36;
            const winEnd = mode === 'hard' ? 0.62 : 0.71;
            ctx.fillStyle = '#164E63';
            ctx.fillRect(
              44 + Math.round(552 * winStart),
              260,
              Math.round(552 * (winEnd - winStart)),
              20,
            );
            ctx.fillStyle = '#5CE1E6';
            ctx.fillRect(
              44 + Math.round(552 * winStart),
              260,
              Math.round(552 * (winEnd - winStart)),
              4,
            );
            if (s.trapActive) {
              const cur = Math.min(1, s.trapElapsedMs / 1150);
              ctx.fillStyle = '#FF6B9C';
              ctx.fillRect(44 + Math.round(552 * cur) - 4, 254, 8, 32);
            }
          } else if (variant === 'delay-tech') {
            const winStart = mode === 'hard' ? 0.44 : 0.37;
            const winEnd = mode === 'hard' ? 0.65 : 0.75;
            ctx.fillStyle = '#581C87';
            ctx.fillRect(
              44 + Math.round(552 * winStart),
              260,
              Math.round(552 * (winEnd - winStart)),
              20,
            );
            ctx.fillStyle = '#FF6B9C';
            ctx.fillRect(
              44 + Math.round(552 * winStart),
              260,
              Math.round(552 * (winEnd - winStart)),
              4,
            );
            if (s.wakeupActive) {
              const cur = Math.min(1, s.wakeupElapsedMs / 1200);
              ctx.fillStyle = '#5CE1E6';
              ctx.fillRect(44 + Math.round(552 * cur) - 4, 254, 8, 32);
            }
          }

          ctx.restore();
        }
      }

      hudSyncAccum += dt;
      if (hudSyncAccum >= 0.08) {
        hudSyncAccum = 0;
        setHud({
          hearts: s.hearts,
          progress: s.progress,
          goal,
          timeLeft: Math.ceil(s.timeLeft),
          crouchBlocking: s.crouchBlocking,
          stageLabel: s.stageLabel,
          banner: s.banner,
        });
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [applyDamage, awardPoint, goal, mode, phase, variant]);

  return (
    <div className="space-y-3">
      {/* Compact Fighting HUD */}
      <div className="mc-slot flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 text-xs">
        <div className="flex items-center gap-4">
          <span className="font-mono text-rose-300 tabular-nums">
            HEARTS: {hud.hearts}/3
          </span>
          <span className="font-mono text-[#5CE1E6]">STATE: {hud.stageLabel}</span>
          {variant === 'delay-tech' && (
            <span
              className={`font-mono ${hud.crouchBlocking ? 'text-[#5CE1E6]' : 'text-indigo-300/70'}`}
            >
              GUARD: {hud.crouchBlocking ? 'CROUCHING' : 'OPEN'}
            </span>
          )}
        </div>
        <div className="font-mono text-[#FF6B9C] tabular-nums">
          CLEARS: {hud.progress}/{hud.goal} · {hud.timeLeft}s
        </div>
      </div>

      {/* Dojo Canvas */}
      <div className="relative border-2 border-[#050312] bg-[#080518]">
        <canvas
          ref={canvasRef}
          width={640}
          height={300}
          data-testid="sim-canvas"
          className="pixel-art block h-auto w-full"
        />

        {phase === 'ready' && (
          <div className="border-t-2 border-[#050312] bg-[#080518] p-4 text-center sm:absolute sm:inset-0 sm:flex sm:flex-col sm:items-center sm:justify-center sm:border-t-0 sm:bg-[#080518]/85 sm:p-6">
            <p className="font-display text-lg font-bold text-white sm:text-xl">
              {tip.simConfig.objectiveLabel}
            </p>
            <p className="mt-1.5 font-mono text-[11px] text-indigo-200/85">
              {tip.simConfig.controlsHint}
            </p>
            <button
              type="button"
              onClick={onStart}
              data-testid="sim-start-btn"
              className="mc-btn-gold mt-4 px-5 py-2.5 font-display text-sm font-bold"
            >
              Start Simulation
            </button>
          </div>
        )}
      </div>

      {/* Live Feedback & Fighting Action Buttons */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="font-mono text-[11px] text-indigo-100">{hud.banner}</p>

        <div className="flex flex-wrap items-center gap-2">
          {variant === 'hit-confirm' && (
            <>
              <button
                type="button"
                disabled={phase !== 'playing'}
                onClick={handleLight}
                className="mc-btn-gold px-3.5 py-1.5 font-display text-xs font-bold disabled:opacity-50"
              >
                Light Attack [J]
              </button>
              <button
                type="button"
                disabled={phase !== 'playing'}
                onClick={handleSpecialOrTech}
                className="mc-btn-emerald px-3.5 py-1.5 font-display text-xs font-bold disabled:opacity-50"
              >
                Special Cancel [L]
              </button>
              <button
                type="button"
                disabled={phase !== 'playing'}
                onClick={handleSafeStop}
                className="mc-btn px-3.5 py-1.5 font-display text-xs font-semibold text-sky-200 disabled:opacity-50"
              >
                Safe Stop [A]
              </button>
            </>
          )}

          {variant === 'frame-trap' && (
            <>
              <button
                type="button"
                disabled={phase !== 'playing'}
                onClick={handleLight}
                className="mc-btn-gold px-3.5 py-1.5 font-display text-xs font-bold disabled:opacity-50"
              >
                +2 Setup Poke [J]
              </button>
              <button
                type="button"
                disabled={phase !== 'playing'}
                onClick={handleMedium}
                className="mc-btn-emerald px-3.5 py-1.5 font-display text-xs font-bold disabled:opacity-50"
              >
                Medium Trap [K]
              </button>
            </>
          )}

          {variant === 'delay-tech' && (
            <>
              <button
                type="button"
                disabled={phase !== 'playing'}
                onClick={() => toggleCrouchBlock()}
                className={`px-3.5 py-1.5 font-display text-xs font-bold disabled:opacity-50 ${
                  hud.crouchBlocking
                    ? 'mc-btn-emerald'
                    : 'mc-btn text-sky-200'
                }`}
              >
                {hud.crouchBlocking ? 'Crouch-Blocking [S]' : 'Toggle Crouch-Block [S]'}
              </button>
              <button
                type="button"
                disabled={phase !== 'playing'}
                onClick={handleSpecialOrTech}
                className="mc-btn-gold px-3.5 py-1.5 font-display text-xs font-bold disabled:opacity-50"
              >
                Delay Throw Tech [L]
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
