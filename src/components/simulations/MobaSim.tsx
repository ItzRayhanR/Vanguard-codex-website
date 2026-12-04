import { useCallback, useEffect, useRef, useState } from 'react';
import { clampDt, isWaveFreezeHealthy } from '../../utils/simulationRules';
import { soundFx } from '../../utils/soundFx';
import type { SimRuntimeProps } from './ActionRpgSim';

interface Minion {
  id: number;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  kind: 'melee' | 'caster';
}

interface MobaHud {
  progress: number;
  goal: number;
  castersAlive: number;
  freezeActive: boolean;
  timeLeft: number;
  banner: string;
}

export function MobaSim({ tip, mode, phase, onStart, onFinish }: SimRuntimeProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const onFinishRef = useRef(onFinish);
  onFinishRef.current = onFinish;

  const variant = tip.simConfig.variant;
  const goal = mode === 'hard' ? tip.simConfig.hardGoal : tip.simConfig.standardGoal;
  const duration =
    mode === 'hard' ? tip.simConfig.hardDurationSec : tip.simConfig.standardDurationSec;

  const [hud, setHud] = useState<MobaHud>({
    progress: 0,
    goal,
    castersAlive: 4,
    freezeActive: false,
    timeLeft: duration,
    banner: 'Prepare lane control',
  });

  const stateRef = useRef({
    minions: [] as Minion[],
    holdingFreeze: false,
    junglerVisible: true,
    junglerBlinkTimer: 2.6,
    pingWindowTimer: 0,
    recalled: false,
    waveShoved: false,
    wardsPlaced: 0,
    wardSlots: [
      { x: 250, y: 80, label: 'Top Choke', warded: false },
      { x: 340, y: 150, label: 'River Bush', warded: false },
      { x: 430, y: 215, label: 'Enemy Ramp', warded: false },
      { x: 280, y: 235, label: 'Tri-Brush', warded: false },
    ],
    progress: 0,
    timeLeft: duration,
    banner: '',
    ended: false,
  });

  const spawnWave = useCallback(() => {
    return [
      { id: 1, x: 210, y: 120, hp: 28, maxHp: 60, kind: 'melee' as const },
      { id: 2, x: 215, y: 175, hp: 32, maxHp: 60, kind: 'melee' as const },
      { id: 3, x: 270, y: 105, hp: 40, maxHp: 40, kind: 'caster' as const },
      { id: 4, x: 275, y: 145, hp: 40, maxHp: 40, kind: 'caster' as const },
      { id: 5, x: 270, y: 185, hp: 40, maxHp: 40, kind: 'caster' as const },
      { id: 6, x: 295, y: 165, hp: 40, maxHp: 40, kind: 'caster' as const },
    ];
  }, []);

  const resetSim = useCallback(() => {
    stateRef.current = {
      minions: spawnWave(),
      holdingFreeze: false,
      junglerVisible: true,
      junglerBlinkTimer: 2.2,
      pingWindowTimer: 0,
      recalled: false,
      waveShoved: false,
      wardsPlaced: 0,
      wardSlots: [
        { x: 255, y: 78, label: 'Top Choke', warded: false },
        { x: 345, y: 145, label: 'River Bush', warded: false },
        { x: 435, y: 210, label: 'Enemy Ramp', warded: false },
        { x: 285, y: 230, label: 'Tri-Brush', warded: false },
      ],
      progress: 0,
      timeLeft: duration,
      banner:
        variant === 'wave-freeze'
          ? 'Trim melee minions & hold 3–4 casters outside green tower line!'
          : variant === 'map-glance'
            ? 'Click low-HP minions, and press Ping Missing [G] when red dot vanishes!'
            : '1) Recall to Base  2) Shove Wave  3) Place Entry Choke Wards!',
      ended: false,
    };
    setHud({
      progress: 0,
      goal,
      castersAlive: 4,
      freezeActive: false,
      timeLeft: duration,
      banner: stateRef.current.banner,
    });
  }, [duration, goal, spawnWave, variant]);

  useEffect(() => {
    resetSim();
  }, [tip.id, mode, resetSim]);

  const triggerPingMissing = useCallback(() => {
    if (phase !== 'playing') return;
    const s = stateRef.current;
    if (variant !== 'map-glance') return;
    if (!s.junglerVisible && s.pingWindowTimer > 0) {
      s.progress += 1;
      s.junglerVisible = true;
      s.junglerBlinkTimer = mode === 'hard' ? 2.2 : 3.0;
      s.pingWindowTimer = 0;
      s.banner = `Great map glance! Missing pinged (${s.progress}/${goal})`;
      soundFx.playConfirm();
      if (s.progress >= goal && !s.ended) {
        s.ended = true;
        onFinishRef.current(true, `${s.progress}/${goal} ganks avoided`);
      }
    } else {
      soundFx.playError();
      s.banner = 'Jungler is still visible on minimap!';
    }
  }, [goal, mode, phase, variant]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (phase !== 'playing') return;
      if (e.code === 'KeyS') {
        stateRef.current.holdingFreeze = true;
      } else if (e.code === 'KeyG' && !e.repeat) {
        triggerPingMissing();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'KeyS') stateRef.current.holdingFreeze = false;
    };
    const clearAll = () => {
      stateRef.current.holdingFreeze = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', clearAll);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clearAll);
    };
  }, [phase, triggerPingMissing]);

  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    let syncAccum = 0;

    const tick = (now: number) => {
      const dt = clampDt((now - lastTime) / 1000);
      lastTime = now;
      const s = stateRef.current;

      if (phase === 'playing' && !s.ended) {
        s.timeLeft = Math.max(0, s.timeLeft - dt);
        if (s.timeLeft <= 0) {
          s.ended = true;
          soundFx.playError();
          onFinishRef.current(false, `${Math.floor(s.progress)}/${goal} completed`);
        }

        if (variant === 'wave-freeze') {
          const pushSpeed = s.holdingFreeze ? 0 : mode === 'hard' ? 20 : 14;
          for (const m of s.minions) {
            m.x = Math.max(120, m.x - pushSpeed * dt);
          }
          const casters = s.minions.filter((m) => m.kind === 'caster');
          const avgX =
            casters.length > 0
              ? casters.reduce((acc, m) => acc + m.x, 0) / casters.length
              : 0;
          if (isWaveFreezeHealthy(casters.length, avgX, 170)) {
            s.progress += dt;
            s.banner = s.holdingFreeze
              ? `Holding freeze cleanly! (${Math.floor(s.progress)}/${goal}s)`
              : `Freeze zone active — press S to hold casters! (${Math.floor(s.progress)}/${goal}s)`;
            if (s.progress >= goal && !s.ended) {
              s.ended = true;
              soundFx.playConfirm();
              onFinishRef.current(true, `${goal}s clean freeze held`);
            }
          } else if (avgX <= 170) {
            s.banner = 'Wave walked into turret aggro! Hold casters outside line!';
          }
        } else if (variant === 'map-glance') {
          if (s.junglerVisible) {
            s.junglerBlinkTimer -= dt;
            if (s.junglerBlinkTimer <= 0) {
              s.junglerVisible = false;
              s.pingWindowTimer = mode === 'hard' ? 2.4 : 3.4;
              s.banner = 'ALERT: Enemy Jungler vanished from minimap! Press G!';
              soundFx.playSelect();
            }
          } else {
            s.pingWindowTimer -= dt;
            if (s.pingWindowTimer <= 0) {
              s.junglerVisible = true;
              s.junglerBlinkTimer = 2.2;
              s.banner = 'Ganked! Glance at minimap every 3 seconds!';
              soundFx.playError();
            }
          }
        }
      }

      // Draw pixel lane + minimap
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.fillStyle = '#080518';
          ctx.fillRect(0, 0, 640, 300);

          // Lane road
          ctx.fillStyle = '#151034';
          ctx.fillRect(40, 75, 560, 160);

          if (variant === 'objective-setup') {
            // Objective pit on right
            ctx.strokeStyle = '#C084FC';
            ctx.lineWidth = 2;
            ctx.strokeRect(470, 95, 110, 110);
            ctx.fillStyle = '#F5D0FE';
            ctx.font = '10px Silkscreen, monospace';
            ctx.fillText('BOSS PIT', 494, 154);

            // Choke ward slots
            s.wardSlots.forEach((slot) => {
              ctx.fillStyle = slot.warded ? '#5CE1E6' : '#231A52';
              ctx.fillRect(slot.x - 12, slot.y - 12, 24, 24);
              ctx.strokeStyle = slot.warded ? '#BAE6FD' : '#FF6B9C';
              ctx.strokeRect(slot.x - 12, slot.y - 12, 24, 24);
              ctx.fillStyle = '#F3EFFF';
              ctx.fillText(slot.label, slot.x - 28, slot.y + 24);
            });
          } else {
            // Friendly Turret + Range Line
            ctx.fillStyle = '#1D1645';
            ctx.fillRect(62, 125, 34, 60);
            ctx.strokeStyle = '#5CE1E6';
            ctx.lineWidth = 2;
            ctx.strokeRect(62, 125, 34, 60);

            ctx.setLineDash([6, 4]);
            ctx.beginPath();
            ctx.moveTo(170, 75);
            ctx.lineTo(170, 235);
            ctx.stroke();
            ctx.setLineDash([]);

            // Minions
            for (const m of s.minions) {
              ctx.fillStyle = m.kind === 'caster' ? '#FF6B9C' : '#C084FC';
              ctx.fillRect(Math.round(m.x - 10), Math.round(m.y - 10), 20, 20);
              ctx.fillStyle = '#5CE1E6';
              ctx.fillRect(Math.round(m.x - 10), Math.round(m.y - 16), Math.round((m.hp / m.maxHp) * 20), 3);
            }
          }

          // Corner Minimap (for map-glance)
          if (variant === 'map-glance') {
            ctx.fillStyle = '#09061A';
            ctx.fillRect(510, 12, 116, 86);
            ctx.strokeStyle = '#4B399E';
            ctx.lineWidth = 2;
            ctx.strokeRect(510, 12, 116, 86);
            // Friendly dot
            ctx.fillStyle = '#5CE1E6';
            ctx.fillRect(528, 72, 8, 8);
            // Enemy Jungler dot
            if (s.junglerVisible) {
              ctx.fillStyle = '#FF6B9C';
              ctx.fillRect(584, 34, 10, 10);
            }
          }
        }
      }

      syncAccum += dt;
      if (syncAccum >= 0.08) {
        syncAccum = 0;
        const casters = s.minions.filter((m) => m.kind === 'caster').length;
        setHud({
          progress: Math.floor(s.progress),
          goal,
          castersAlive: casters,
          freezeActive: s.holdingFreeze,
          timeLeft: Math.ceil(s.timeLeft),
          banner: s.banner,
        });
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [goal, mode, phase, variant]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (phase !== 'playing') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const cx = ((e.clientX - rect.left) * 640) / rect.width;
    const cy = ((e.clientY - rect.top) * 300) / rect.height;
    const s = stateRef.current;

    if (variant === 'objective-setup') {
      if (!s.recalled || !s.waveShoved) {
        s.banner = 'First click Recall & Shove Wave before placing deep wards!';
        soundFx.playError();
        return;
      }
      for (const slot of s.wardSlots) {
        if (!slot.warded && Math.hypot(cx - slot.x, cy - slot.y) < 26) {
          slot.warded = true;
          s.wardsPlaced += 1;
          s.progress = s.wardsPlaced;
          soundFx.playConfirm();
          s.banner = `Choke warded! (${s.wardsPlaced}/${goal})`;
          if (s.wardsPlaced >= goal && !s.ended) {
            s.ended = true;
            onFinishRef.current(true, `${s.wardsPlaced} choke wards set`);
          }
          return;
        }
      }
      return;
    }

    const hitIdx = s.minions.findIndex((m) => Math.hypot(cx - m.x, cy - m.y) < 22);
    if (hitIdx >= 0) {
      const m = s.minions[hitIdx];
      m.hp -= 35;
      if (m.hp <= 0) {
        s.minions.splice(hitIdx, 1);
        soundFx.playConfirm();
      } else {
        soundFx.playSelect();
      }
    }
  };

  return (
    <div className="space-y-3">
      <div className="mc-slot flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 text-xs">
        <div className="flex flex-wrap items-center gap-4">
          <span className="font-mono text-[#5CE1E6] tabular-nums">
            GOAL: {hud.progress}/{hud.goal}
          </span>
          {variant === 'wave-freeze' && (
            <span className="font-mono text-[#C084FC] tabular-nums">
              CASTERS: {hud.castersAlive}
            </span>
          )}
        </div>
        <div className="font-mono text-[#FF6B9C] tabular-nums">{hud.timeLeft}s</div>
      </div>

      <div className="relative border-2 border-[#050312] bg-[#080518]">
        <canvas
          ref={canvasRef}
          width={640}
          height={300}
          data-testid="sim-canvas"
          onClick={handleCanvasClick}
          className="pixel-art block h-auto w-full cursor-pointer"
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

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="font-mono text-[11px] text-indigo-100">{hud.banner}</p>
        <div className="flex flex-wrap items-center gap-2">
          {variant === 'wave-freeze' && (
            <button
              type="button"
              disabled={phase !== 'playing'}
              onMouseDown={() => {
                stateRef.current.holdingFreeze = true;
              }}
              onMouseUp={() => {
                stateRef.current.holdingFreeze = false;
              }}
              onMouseLeave={() => {
                stateRef.current.holdingFreeze = false;
              }}
              onClick={() => {
                stateRef.current.holdingFreeze = !stateRef.current.holdingFreeze;
              }}
              className={`px-3 py-1.5 font-display text-xs font-bold disabled:opacity-50 ${
                hud.freezeActive ? 'mc-btn-emerald' : 'mc-btn-gold'
              }`}
            >
              {hud.freezeActive ? 'Holding Freeze [S]' : 'Hold Freeze [S]'}
            </button>
          )}
          {variant === 'map-glance' && (
            <button
              type="button"
              disabled={phase !== 'playing'}
              onClick={triggerPingMissing}
              className="mc-btn-gold px-3 py-1.5 font-display text-xs font-bold disabled:opacity-50"
            >
              Ping Missing [G]
            </button>
          )}
          {variant === 'objective-setup' && (
            <>
              <button
                type="button"
                disabled={phase !== 'playing'}
                onClick={() => {
                  stateRef.current.recalled = true;
                  stateRef.current.banner = 'Base reset done! Now Shove Wave.';
                  soundFx.playSelect();
                }}
                className="mc-btn px-3 py-1.5 font-display text-xs font-semibold text-indigo-50 disabled:opacity-50"
              >
                1. Recall
              </button>
              <button
                type="button"
                disabled={phase !== 'playing'}
                onClick={() => {
                  if (!stateRef.current.recalled) {
                    stateRef.current.banner = 'Recall first so you arrive with wards!';
                    soundFx.playError();
                    return;
                  }
                  stateRef.current.waveShoved = true;
                  stateRef.current.banner = 'Wave shoved! Click the choke boxes to ward!';
                  soundFx.playSelect();
                }}
                className="mc-btn-gold px-3 py-1.5 font-display text-xs font-bold disabled:opacity-50"
              >
                2. Shove Wave
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
