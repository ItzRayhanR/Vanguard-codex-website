import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameTip, SimMode } from '../../types/codex';
import { clampDt, evaluateDodgeDirection } from '../../utils/simulationRules';
import { soundFx } from '../../utils/soundFx';

export interface SimRuntimeProps {
  tip: GameTip;
  mode: SimMode;
  phase: 'ready' | 'playing' | 'victory' | 'defeat';
  onStart: () => void;
  onFinish: (won: boolean, scoreSummary: string) => void;
}

interface HudSnapshot {
  hp: number;
  maxHp: number;
  stamina: number;
  stagger: number;
  progress: number;
  goal: number;
  timeLeft: number;
  statusBanner: string;
}

export function ActionRpgSim({ tip, mode, phase, onStart, onFinish }: SimRuntimeProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const onFinishRef = useRef(onFinish);
  onFinishRef.current = onFinish;

  const variant = tip.simConfig.variant;
  const goal = mode === 'hard' ? tip.simConfig.hardGoal : tip.simConfig.standardGoal;
  const duration =
    mode === 'hard' ? tip.simConfig.hardDurationSec : tip.simConfig.standardDurationSec;

  const [hud, setHud] = useState<HudSnapshot>({
    hp: 3,
    maxHp: 3,
    stamina: 100,
    stagger: 0,
    progress: 0,
    goal,
    timeLeft: duration,
    statusBanner: 'Ready in dungeon arena',
  });

  const keysRef = useRef<Set<string>>(new Set());
  const stateRef = useRef({
    px: 440,
    py: 170,
    bx: 190,
    by: 150,
    hp: 3,
    stamina: 100,
    stagger: 0,
    staggerDecayTimer: 0,
    progress: 0,
    timeLeft: duration,
    rollTimer: 0,
    rollDx: 0,
    rollDy: 0,
    rollQuality: 'neutral' as 'inward' | 'backward' | 'neutral',
    hitFlash: 0,
    shake: 0,
    guarding: false,
    bossState: 'idle' as 'idle' | 'windup' | 'swing' | 'recover' | 'retreat',
    bossTimer: 1.5,
    swingAngle: 0,
    swingHitChecked: false,
    dartX: -100,
    dartY: -100,
    dartActive: false,
    exhaustedLock: 0,
    banner: 'Watch the Stone Guardian shoulder windup',
    ended: false,
  });

  const resetSimState = useCallback(() => {
    stateRef.current = {
      px: 430,
      py: 165,
      bx: 185,
      by: 150,
      hp: 3,
      stamina: 100,
      stagger: 0,
      staggerDecayTimer: 0,
      progress: 0,
      timeLeft: duration,
      rollTimer: 0,
      rollDx: 0,
      rollDy: 0,
      rollQuality: 'neutral',
      hitFlash: 0,
      shake: 0,
      guarding: false,
      bossState: 'idle',
      bossTimer: 1.4,
      swingAngle: 0,
      swingHitChecked: false,
      dartX: -100,
      dartY: -100,
      dartActive: false,
      exhaustedLock: 0,
      banner:
        variant === 'dodge-inward'
          ? 'Step & Roll INWARD when the blade flashes!'
          : variant === 'stamina-floor'
            ? 'Strike & Guard — keep stamina above 20%!'
            : 'Heavy strike close, throw Dart when boss leaps back!',
      ended: false,
    };
    setHud({
      hp: 3,
      maxHp: 3,
      stamina: 100,
      stagger: 0,
      progress: 0,
      goal,
      timeLeft: duration,
      statusBanner: stateRef.current.banner,
    });
  }, [duration, goal, variant]);

  useEffect(() => {
    resetSimState();
  }, [tip.id, mode, resetSimState]);

  const triggerDodge = useCallback(
    (forcedDx?: number, forcedDy?: number) => {
      if (phase !== 'playing') return;
      const s = stateRef.current;
      if (s.rollTimer > 0 || s.exhaustedLock > 0 || s.stamina < 18) return;

      let dx = forcedDx ?? 0;
      let dy = forcedDy ?? 0;
      if (dx === 0 && dy === 0) {
        if (keysRef.current.has('KeyA') || keysRef.current.has('ArrowLeft')) dx -= 1;
        if (keysRef.current.has('KeyD') || keysRef.current.has('ArrowRight')) dx += 1;
        if (keysRef.current.has('KeyW') || keysRef.current.has('ArrowUp')) dy -= 1;
        if (keysRef.current.has('KeyS') || keysRef.current.has('ArrowDown')) dy += 1;
      }
      if (dx === 0 && dy === 0) {
        // Default nudge toward boss if pressing Space directly with no arrow
        dx = s.bx > s.px ? 1 : -1;
      }
      s.rollDx = dx;
      s.rollDy = dy;
      s.rollTimer = mode === 'hard' ? 0.3 : 0.36;
      s.rollQuality = evaluateDodgeDirection(s.px, s.py, s.bx, s.by, dx, dy);
      s.stamina = Math.max(0, s.stamina - 20);
      soundFx.playSelect();
    },
    [mode, phase],
  );

  const triggerStrike = useCallback(
    (heavy: boolean) => {
      if (phase !== 'playing') return;
      const s = stateRef.current;
      if (s.exhaustedLock > 0) return;
      const cost = heavy ? 28 : 22;

      if (variant === 'stamina-floor' && s.stamina - cost < 15) {
        // Punish greedy drain to 0%
        s.stamina = 0;
        s.exhaustedLock = 1.1;
        s.banner = 'Exhausted! Never drain stamina to 0%';
        soundFx.playError();
        return;
      }

      if (s.stamina < cost) {
        soundFx.playError();
        return;
      }
      s.stamina = Math.max(0, s.stamina - cost);

      const dist = Math.hypot(s.px - s.bx, s.py - s.by);
      if (dist < 145) {
        soundFx.playConfirm();
        if (variant === 'stamina-floor') {
          s.progress += 1;
          s.banner = `Clean counter! (${s.progress}/${goal})`;
        } else if (variant === 'stagger-reset') {
          s.stagger = Math.min(100, s.stagger + (heavy ? 30 : 18));
          s.staggerDecayTimer = 0;
          s.progress = s.stagger;
          s.banner = 'Heavy posture hit! Keep pressure alive';
        } else {
          s.banner = 'Counter landed!';
        }
        if (s.progress >= goal && !s.ended) {
          s.ended = true;
          onFinishRef.current(true, `${s.hp}/3 Hearts · ${Math.ceil(s.timeLeft)}s left`);
        }
      } else {
        soundFx.playSelect();
        s.banner = 'Too far for melee — step closer!';
      }
    },
    [goal, phase, variant],
  );

  const triggerDart = useCallback(() => {
    if (phase !== 'playing') return;
    const s = stateRef.current;
    if (s.dartActive) return;
    s.dartX = s.px;
    s.dartY = s.py;
    s.dartActive = true;
    soundFx.playSelect();
  }, [phase]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

      if (phase === 'playing') {
        if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
          e.preventDefault();
        }
        keysRef.current.add(e.code);
        if (e.code === 'Space' && !e.repeat) {
          triggerDodge();
        } else if (e.code === 'KeyJ' && !e.repeat) {
          triggerStrike(false);
        } else if (e.code === 'KeyK' && !e.repeat) {
          triggerStrike(true);
        } else if (e.code === 'KeyF' && !e.repeat) {
          triggerDart();
        } else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
          stateRef.current.guarding = true;
        }
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.code);
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
        stateRef.current.guarding = false;
      }
    };
    const clearAll = () => {
      keysRef.current.clear();
      stateRef.current.guarding = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', clearAll);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clearAll);
    };
  }, [phase, triggerDart, triggerDodge, triggerStrike]);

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
          onFinishRef.current(false, `${s.progress}/${goal} goal reached`);
        }

        if (s.hitFlash > 0) s.hitFlash = Math.max(0, s.hitFlash - dt);
        if (s.shake > 0) s.shake = Math.max(0, s.shake - dt * 18);
        if (s.exhaustedLock > 0) s.exhaustedLock = Math.max(0, s.exhaustedLock - dt);

        // Stamina regen (halved if guarding!)
        if (s.rollTimer <= 0 && s.exhaustedLock <= 0) {
          const regenRate = s.guarding ? 10 : 34;
          s.stamina = Math.min(100, s.stamina + regenRate * dt);
        }

        // Player movement / roll
        if (s.rollTimer > 0) {
          s.rollTimer = Math.max(0, s.rollTimer - dt);
          const len = Math.hypot(s.rollDx, s.rollDy) || 1;
          s.px += (s.rollDx / len) * 290 * dt;
          s.py += (s.rollDy / len) * 290 * dt;
        } else {
          let mx = 0;
          let my = 0;
          if (keysRef.current.has('KeyA') || keysRef.current.has('ArrowLeft')) mx -= 1;
          if (keysRef.current.has('KeyD') || keysRef.current.has('ArrowRight')) mx += 1;
          if (keysRef.current.has('KeyW') || keysRef.current.has('ArrowUp')) my -= 1;
          if (keysRef.current.has('KeyS') || keysRef.current.has('ArrowDown')) my += 1;
          if (mx !== 0 || my !== 0) {
            const len = Math.hypot(mx, my);
            const speed = s.guarding ? 95 : 175;
            s.px += (mx / len) * speed * dt;
            s.py += (my / len) * speed * dt;
          }
        }
        s.px = Math.max(40, Math.min(600, s.px));
        s.py = Math.max(44, Math.min(256, s.py));

        // Dart update
        if (s.dartActive) {
          const dx = s.bx - s.dartX;
          const dy = s.by - s.dartY;
          const dist = Math.hypot(dx, dy);
          if (dist < 26) {
            s.dartActive = false;
            s.stagger = Math.min(100, s.stagger + 12);
            s.staggerDecayTimer = 0;
            s.progress = s.stagger;
            s.banner = 'Dart reset stagger decay!';
            soundFx.playConfirm();
            if (variant === 'stagger-reset' && s.stagger >= 100 && !s.ended) {
              s.ended = true;
              onFinishRef.current(true, `Stance broken! ${Math.ceil(s.timeLeft)}s left`);
            }
          } else {
            s.dartX += (dx / dist) * 520 * dt;
            s.dartY += (dy / dist) * 520 * dt;
          }
        }

        // Stagger decay for stagger-reset variant
        if (variant === 'stagger-reset' && s.stagger > 0) {
          s.staggerDecayTimer += dt;
          const decayDelay = mode === 'hard' ? 2.4 : 3.6;
          if (s.staggerDecayTimer > decayDelay) {
            s.stagger = Math.max(0, s.stagger - 28 * dt);
            s.progress = Math.round(s.stagger);
            s.banner = 'Posture decaying! Throw a dart (F)!';
          }
        }

        // Boss AI state machine
        s.bossTimer -= dt;
        const speedMult = mode === 'hard' ? 1.32 : 1;
        if (s.bossState === 'idle') {
          const dx = s.px - s.bx;
          const dy = s.py - s.by;
          const dist = Math.hypot(dx, dy) || 1;
          if (dist > 115) {
            s.bx += (dx / dist) * 72 * speedMult * dt;
            s.by += (dy / dist) * 72 * speedMult * dt;
          }
          if (s.bossTimer <= 0) {
            if (variant === 'stagger-reset' && Math.random() < 0.48) {
              s.bossState = 'retreat';
              s.bossTimer = mode === 'hard' ? 2.1 : 2.6;
              s.bx = s.px > 320 ? 110 : 520;
              s.banner = 'Boss leaped back! Throw Dart (F) before decay!';
            } else {
              s.bossState = 'windup';
              s.bossTimer = mode === 'hard' ? 0.62 : 0.85;
              s.swingAngle = Math.atan2(s.py - s.by, s.px - s.bx);
              s.swingHitChecked = false;
              s.banner =
                variant === 'dodge-inward'
                  ? 'TELEGRAPH! Roll INWARD toward the boss!'
                  : 'Incoming swing! Guard or dodge!';
            }
          }
        } else if (s.bossState === 'retreat') {
          if (s.bossTimer <= 0) {
            s.bossState = 'idle';
            s.bossTimer = 1.0;
          }
        } else if (s.bossState === 'windup') {
          if (s.bossTimer <= 0) {
            s.bossState = 'swing';
            s.bossTimer = 0.24;
          }
        } else if (s.bossState === 'swing') {
          if (!s.swingHitChecked) {
            s.swingHitChecked = true;
            const dist = Math.hypot(s.px - s.bx, s.py - s.by);
            if (dist < 175) {
              if (s.rollTimer > 0 && s.rollQuality !== 'backward') {
                // Clean inward or perpendicular iframe dodge!
                if (variant === 'dodge-inward') {
                  s.progress += 1;
                  s.banner = `Clean inward dodge! (${s.progress}/${goal})`;
                } else {
                  s.banner = 'Evaded swing cleanly!';
                }
                soundFx.playConfirm();
                if (variant === 'dodge-inward' && s.progress >= goal && !s.ended) {
                  s.ended = true;
                  onFinishRef.current(
                    true,
                    `${s.hp}/3 Hearts · ${goal}/${goal} inward dodges`,
                  );
                }
              } else if (s.guarding && s.stamina >= 22) {
                s.stamina = Math.max(0, s.stamina - 24);
                s.banner = 'Blocked! Release Shift to regen stamina!';
                soundFx.playSelect();
              } else {
                // Hit!
                s.hp -= 1;
                s.hitFlash = 0.25;
                s.shake = 6;
                s.banner =
                  s.rollTimer > 0 && s.rollQuality === 'backward'
                    ? 'Caught rolling backward! Dodge INTO the swing!'
                    : 'Struck by blade sweep!';
                soundFx.playError();
                if (s.hp <= 0 && !s.ended) {
                  s.ended = true;
                  onFinishRef.current(false, `${s.progress}/${goal} completed`);
                }
              }
            } else if (variant === 'dodge-inward') {
              s.banner = 'Too far away — stay in range and roll inward!';
            }
          }
          if (s.bossTimer <= 0) {
            s.bossState = 'recover';
            s.bossTimer = mode === 'hard' ? 0.75 : 1.05;
          }
        } else if (s.bossState === 'recover') {
          if (s.bossTimer <= 0) {
            s.bossState = 'idle';
            s.bossTimer = mode === 'hard' ? 0.65 : 0.95;
          }
        }
      }

      // Draw pixel canvas
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.save();
          if (s.shake > 0) {
            ctx.translate((Math.random() - 0.5) * s.shake, (Math.random() - 0.5) * s.shake);
          }

          // Cosmic Indigo Stone Floor Tiles
          ctx.fillStyle = '#080518';
          ctx.fillRect(0, 0, 640, 300);
          ctx.fillStyle = '#120D30';
          for (let gx = 0; gx < 640; gx += 32) {
            for (let gy = 0; gy < 300; gy += 32) {
              if (((gx + gy) / 32) % 2 === 0) {
                ctx.fillRect(gx, gy, 30, 30);
              }
            }
          }

          // Boss telegraph arc
          if (s.bossState === 'windup' || s.bossState === 'swing') {
            ctx.beginPath();
            ctx.moveTo(s.bx, s.by);
            ctx.arc(
              s.bx,
              s.by,
              165,
              s.swingAngle - 1.15,
              s.swingAngle + 1.15,
            );
            ctx.closePath();
            ctx.fillStyle =
              s.bossState === 'swing'
                ? 'rgba(244, 63, 94, 0.45)'
                : 'rgba(192, 132, 252, 0.28)';
            ctx.fill();
            ctx.strokeStyle = s.bossState === 'swing' ? '#FB7185' : '#FF6B9C';
            ctx.lineWidth = 3;
            ctx.stroke();
          }

          // Boss pixel sprite (Void Sentinel)
          ctx.fillStyle = s.bossState === 'windup' ? '#FF6B9C' : '#4B399E';
          ctx.fillRect(Math.round(s.bx - 24), Math.round(s.by - 24), 48, 48);
          ctx.fillStyle = '#1D1645';
          ctx.fillRect(Math.round(s.bx - 18), Math.round(s.by - 18), 36, 36);
          ctx.fillStyle = s.bossState === 'windup' ? '#F5D0FE' : '#FB7185';
          ctx.fillRect(Math.round(s.bx - 10), Math.round(s.by - 6), 6, 6);
          ctx.fillRect(Math.round(s.bx + 4), Math.round(s.by - 6), 6, 6);

          // Dart projectile
          if (s.dartActive) {
            ctx.fillStyle = '#5CE1E6';
            ctx.fillRect(Math.round(s.dartX - 5), Math.round(s.dartY - 5), 10, 10);
          }

          // Player pixel sprite (Vanguard)
          const pColor =
            s.hitFlash > 0
              ? '#FFFFFF'
              : s.rollTimer > 0
                ? '#5CE1E6'
                : s.guarding
                  ? '#818CF8'
                  : '#FF6B9C';
          ctx.fillStyle = pColor;
          ctx.fillRect(Math.round(s.px - 14), Math.round(s.py - 14), 28, 28);
          ctx.fillStyle = '#09061A';
          ctx.fillRect(Math.round(s.px - 8), Math.round(s.py - 6), 16, 6);
          if (s.guarding) {
            ctx.strokeStyle = '#5CE1E6';
            ctx.lineWidth = 3;
            ctx.strokeRect(Math.round(s.px - 18), Math.round(s.py - 18), 36, 36);
          }

          ctx.restore();
        }
      }

      hudSyncAccum += dt;
      if (hudSyncAccum >= 0.08) {
        hudSyncAccum = 0;
        setHud({
          hp: s.hp,
          maxHp: 3,
          stamina: Math.round(s.stamina),
          stagger: Math.round(s.stagger),
          progress: Math.round(s.progress),
          goal,
          timeLeft: Math.ceil(s.timeLeft),
          statusBanner: s.banner,
        });
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [goal, mode, phase, variant]);

  return (
    <div className="space-y-3">
      {/* Compact HUD Bar */}
      <div className="mc-slot flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 text-xs">
        <div className="flex items-center gap-4">
          <span className="font-mono text-rose-300 tabular-nums">
            HP: {hud.hp}/{hud.maxHp}
          </span>
          <span className="font-mono text-[#5CE1E6] tabular-nums">
            STAMINA: {hud.stamina}%
          </span>
          {variant === 'stagger-reset' && (
            <span className="font-mono text-[#C084FC] tabular-nums">
              STAGGER: {hud.stagger}%
            </span>
          )}
        </div>
        <div className="font-mono text-[#FF6B9C] tabular-nums">
          GOAL: {hud.progress}/{hud.goal} · {hud.timeLeft}s
        </div>
      </div>

      {/* Canvas Viewport */}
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

      {/* Live Status + Touch/Click Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="font-mono text-[11px] text-indigo-100">{hud.statusBanner}</p>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={phase !== 'playing'}
            onClick={() => {
              const s = stateRef.current;
              triggerDodge(s.bx - s.px, s.by - s.py);
            }}
            className="mc-btn-gold px-3 py-1.5 font-display text-xs font-bold disabled:opacity-50"
          >
            Roll Inward [Space]
          </button>
          <button
            type="button"
            disabled={phase !== 'playing'}
            onClick={() => triggerStrike(variant === 'stagger-reset')}
            className="mc-btn px-3 py-1.5 font-display text-xs font-semibold text-indigo-50 disabled:opacity-50"
          >
            {variant === 'stagger-reset' ? 'Heavy Strike [K]' : 'Counter Strike [J]'}
          </button>
          {variant === 'stagger-reset' && (
            <button
              type="button"
              disabled={phase !== 'playing'}
              onClick={triggerDart}
              className="mc-btn px-3 py-1.5 font-display text-xs font-semibold text-[#5CE1E6] disabled:opacity-50"
            >
              Throw Dart [F]
            </button>
          )}
          {variant === 'stamina-floor' && (
            <button
              type="button"
              disabled={phase !== 'playing'}
              onMouseDown={() => {
                stateRef.current.guarding = true;
              }}
              onMouseUp={() => {
                stateRef.current.guarding = false;
              }}
              onMouseLeave={() => {
                stateRef.current.guarding = false;
              }}
              onTouchStart={() => {
                stateRef.current.guarding = true;
              }}
              onTouchEnd={() => {
                stateRef.current.guarding = false;
              }}
              className="mc-btn px-3 py-1.5 font-display text-xs font-semibold text-[#5CE1E6] disabled:opacity-50"
            >
              Hold Guard [Shift]
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
