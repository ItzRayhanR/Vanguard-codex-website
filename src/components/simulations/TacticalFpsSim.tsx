import { useCallback, useEffect, useRef, useState } from 'react';
import { clampDt, computeFpsSpread, evaluateFpsShot } from '../../utils/simulationRules';
import { soundFx } from '../../utils/soundFx';
import type { SimRuntimeProps } from './ActionRpgSim';

interface FpsHud {
  hits: number;
  goal: number;
  shots: number;
  spread: number;
  distanceLabel: string;
  timeLeft: number;
  banner: string;
}

export function TacticalFpsSim({ tip, mode, phase, onStart, onFinish }: SimRuntimeProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const onFinishRef = useRef(onFinish);
  onFinishRef.current = onFinish;

  const variant = tip.simConfig.variant;
  const goal = mode === 'hard' ? tip.simConfig.hardGoal : tip.simConfig.standardGoal;
  const duration =
    mode === 'hard' ? tip.simConfig.hardDurationSec : tip.simConfig.standardDurationSec;

  const [hud, setHud] = useState<FpsHud>({
    hits: 0,
    goal,
    shots: 0,
    spread: 0,
    distanceLabel: 'Back From Cover',
    timeLeft: duration,
    banner: 'Align crosshair with doorway head line',
  });

  const keysRef = useRef<Set<string>>(new Set());
  const stateRef = useRef({
    crosshairX: 320,
    crosshairY: 120,
    strafeX: 0,
    strafeVel: 0,
    coverDist: variant === 'angle-geometry' ? 2 : 7, // 1..9 meters
    targetX: 220,
    targetHeadY: 112,
    targetDir: 1,
    targetVisible: true,
    targetTimer: 1.6,
    hits: 0,
    shots: 0,
    spread: 0,
    muzzleFlash: 0,
    hitFeedbackTimer: 0,
    hitFeedbackColor: '#4ADE80',
    timeLeft: duration,
    banner:
      variant === 'head-level'
        ? 'Keep crosshair at head-height doorway trim!'
        : variant === 'angle-geometry'
          ? 'Press S to step back from cover before peeking!'
          : 'Strafe with A/D, tap opposite key to zero velocity, then Shoot!',
    ended: false,
  });

  const resetSim = useCallback(() => {
    stateRef.current = {
      crosshairX: 320,
      crosshairY: 114,
      strafeX: 0,
      strafeVel: 0,
      coverDist: variant === 'angle-geometry' ? 2 : 7,
      targetX: 230,
      targetHeadY: 112,
      targetDir: 1,
      targetVisible: true,
      targetTimer: mode === 'hard' ? 1.3 : 1.8,
      hits: 0,
      shots: 0,
      spread: 0,
      muzzleFlash: 0,
      hitFeedbackTimer: 0,
      hitFeedbackColor: '#4ADE80',
      timeLeft: duration,
      banner:
        variant === 'head-level'
          ? 'Keep crosshair at head-height doorway trim!'
          : variant === 'angle-geometry'
            ? 'Step back (S) to 6m+ from cover so you spot targets first!'
            : 'Strafe (A/D), counter-tap to stop spread = 0, then Fire!',
      ended: false,
    };
    setHud({
      hits: 0,
      goal,
      shots: 0,
      spread: 0,
      distanceLabel: stateRef.current.coverDist >= 6 ? 'Far Advantage' : 'Too Close',
      timeLeft: duration,
      banner: stateRef.current.banner,
    });
  }, [duration, goal, mode, variant]);

  useEffect(() => {
    resetSim();
  }, [tip.id, mode, resetSim]);

  const fireShot = useCallback(() => {
    if (phase !== 'playing') return;
    const s = stateRef.current;
    if (s.ended) return;

    s.shots += 1;
    s.muzzleFlash = 0.08;
    const spread = computeFpsSpread(Math.abs(s.strafeVel), mode);

    if (variant === 'angle-geometry' && s.coverDist < 5) {
      soundFx.playError();
      s.hitFeedbackColor = '#F87171';
      s.hitFeedbackTimer = 0.35;
      s.banner = 'Too close to cover! Step back (S) to gain sightline!';
      return;
    }

    if (!s.targetVisible) {
      soundFx.playError();
      s.banner = 'Target behind cover — wait for peek!';
      return;
    }

    const result = evaluateFpsShot(
      s.crosshairX,
      s.crosshairY,
      s.targetX,
      s.targetHeadY,
      spread,
      mode,
    );

    if (result === 'headshot') {
      s.hits += 1;
      s.hitFeedbackColor = '#4ADE80';
      s.hitFeedbackTimer = 0.35;
      s.banner =
        variant === 'counter-strafe'
          ? `Deadzone headshot! (${s.hits}/${goal})`
          : `Headshot confirmed! (${s.hits}/${goal})`;
      soundFx.playConfirm();
      // Respawn target at new doorway side
      s.targetX = s.targetX < 320 ? 430 : 210;
      s.targetTimer = mode === 'hard' ? 1.2 : 1.7;

      if (s.hits >= goal && !s.ended) {
        s.ended = true;
        const acc = Math.round((s.hits / Math.max(1, s.shots)) * 100);
        onFinishRef.current(true, `${acc}% Accuracy · ${Math.ceil(s.timeLeft)}s left`);
      }
    } else if (result === 'body') {
      soundFx.playSelect();
      s.hitFeedbackColor = '#F59E0B';
      s.hitFeedbackTimer = 0.28;
      s.banner = 'Body hit — raise crosshair to the head line!';
    } else {
      soundFx.playError();
      s.hitFeedbackColor = '#F87171';
      s.hitFeedbackTimer = 0.28;
      s.banner =
        spread > 4
          ? 'Spread too wide! Counter-strafe to 0 velocity first!'
          : 'Missed target!';
    }
  }, [goal, mode, phase, variant]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (phase !== 'playing') return;

      if (['Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.code)) {
        e.preventDefault();
      }
      keysRef.current.add(e.code);
      if (e.code === 'Space' && !e.repeat) {
        fireShot();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.code);
    };
    const clearAll = () => keysRef.current.clear();

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', clearAll);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clearAll);
    };
  }, [fireShot, phase]);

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
          onFinishRef.current(false, `${s.hits}/${goal} hits landed`);
        }

        if (s.muzzleFlash > 0) s.muzzleFlash = Math.max(0, s.muzzleFlash - dt);
        if (s.hitFeedbackTimer > 0) s.hitFeedbackTimer = Math.max(0, s.hitFeedbackTimer - dt);

        // Cover distance controls (W closer, S back)
        if (keysRef.current.has('KeyS') || keysRef.current.has('ArrowDown')) {
          s.coverDist = Math.min(9, s.coverDist + 4.5 * dt);
        }
        if (keysRef.current.has('KeyW') || keysRef.current.has('ArrowUp')) {
          s.coverDist = Math.max(1, s.coverDist - 4.5 * dt);
        }

        // Lateral strafe & counter-strafe braking
        const left = keysRef.current.has('KeyA') || keysRef.current.has('ArrowLeft');
        const right = keysRef.current.has('KeyD') || keysRef.current.has('ArrowRight');
        if (left && !right) {
          const braking = s.strafeVel > 10;
          s.strafeVel = Math.max(-210, s.strafeVel - (braking ? 1400 : 880) * dt);
        } else if (right && !left) {
          const braking = s.strafeVel < -10;
          s.strafeVel = Math.min(210, s.strafeVel + (braking ? 1400 : 880) * dt);
        } else {
          // Coast deceleration is slower than counter-strafe
          s.strafeVel *= Math.pow(0.06, dt);
          if (Math.abs(s.strafeVel) < 6) s.strafeVel = 0;
        }
        s.strafeX = Math.max(-75, Math.min(75, s.strafeX + s.strafeVel * dt * 0.4));
        s.spread = computeFpsSpread(Math.abs(s.strafeVel), mode);

        // Target horizontal peek pattern
        const tSpeed = mode === 'hard' ? 125 : 85;
        s.targetX += s.targetDir * tSpeed * dt;
        if (s.targetX > 465) s.targetDir = -1;
        if (s.targetX < 175) s.targetDir = 1;
      }

      // Draw pixel corridor
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.fillStyle = '#080518';
          ctx.fillRect(0, 0, 640, 300);

          // Corridor walls & doorway frame
          ctx.fillStyle = '#18123B';
          ctx.fillRect(0, 0, 140, 300);
          ctx.fillRect(500, 0, 140, 300);

          // Architectural Head-Height Trim Line
          ctx.fillStyle = 'rgba(255, 107, 156, 0.28)';
          ctx.fillRect(140, 110, 360, 4);

          // Pixel Target Soldier
          if (s.targetVisible) {
            const tx = Math.round(s.targetX - s.strafeX * 0.45);
            // Torso
            ctx.fillStyle = '#31266B';
            ctx.fillRect(tx - 14, s.targetHeadY + 14, 28, 36);
            // Head hitbox
            ctx.fillStyle = '#FF6B9C';
            ctx.fillRect(tx - 10, s.targetHeadY - 8, 20, 20);
            ctx.fillStyle = '#09061A';
            ctx.fillRect(tx - 6, s.targetHeadY - 2, 4, 4);
            ctx.fillRect(tx + 2, s.targetHeadY - 2, 4, 4);
          }

          // Crosshair
          const cx = Math.round(s.crosshairX);
          const cy = Math.round(s.crosshairY);
          const gap = 4 + s.spread;
          ctx.fillStyle =
            s.hitFeedbackTimer > 0
              ? s.hitFeedbackColor
              : s.spread <= 3
                ? '#5CE1E6'
                : '#FB7185';
          ctx.fillRect(cx - gap - 8, cy - 1, 8, 2);
          ctx.fillRect(cx + gap, cy - 1, 8, 2);
          ctx.fillRect(cx - 1, cy - gap - 8, 2, 8);
          ctx.fillRect(cx - 1, cy + gap, 2, 8);
          ctx.fillRect(cx - 1, cy - 1, 2, 2);
        }
      }

      syncAccum += dt;
      if (syncAccum >= 0.08) {
        syncAccum = 0;
        setHud({
          hits: s.hits,
          goal,
          shots: s.shots,
          spread: s.spread,
          distanceLabel:
            s.coverDist >= 6 ? `${Math.round(s.coverDist)}m (Optimal)` : `${Math.round(s.coverDist)}m (Close)`,
          timeLeft: Math.ceil(s.timeLeft),
          banner: s.banner,
        });
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [goal, mode, phase]);

  const handleCanvasMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (phase !== 'playing') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const scaleX = 640 / rect.width;
    const scaleY = 300 / rect.height;
    stateRef.current.crosshairX = (e.clientX - rect.left) * scaleX;
    stateRef.current.crosshairY = (e.clientY - rect.top) * scaleY;
  };

  return (
    <div className="space-y-3">
      <div className="mc-slot flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 text-xs">
        <div className="flex flex-wrap items-center gap-4">
          <span className="font-mono text-[#5CE1E6] tabular-nums">
            HITS: {hud.hits}/{hud.goal}
          </span>
          <span
            className={`font-mono tabular-nums ${
              hud.spread <= 3 ? 'text-[#5CE1E6]' : 'text-rose-300'
            }`}
          >
            SPREAD: {hud.spread}px
          </span>
          {variant === 'angle-geometry' && (
            <span className="font-mono text-[#C084FC] tabular-nums">
              COVER: {hud.distanceLabel}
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
          onMouseMove={handleCanvasMove}
          onClick={fireShot}
          className="pixel-art block h-auto w-full cursor-crosshair"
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
          {variant === 'angle-geometry' && (
            <button
              type="button"
              disabled={phase !== 'playing'}
              onClick={() => {
                stateRef.current.coverDist = Math.min(9, stateRef.current.coverDist + 3);
                soundFx.playSelect();
              }}
              className="mc-btn px-3 py-1.5 font-display text-xs font-semibold text-indigo-50 disabled:opacity-50"
            >
              Step Back [S]
            </button>
          )}
          <button
            type="button"
            disabled={phase !== 'playing'}
            onClick={() => {
              stateRef.current.strafeVel = 0;
              stateRef.current.crosshairX = stateRef.current.targetX - stateRef.current.strafeX * 0.45;
              stateRef.current.crosshairY = stateRef.current.targetHeadY;
              fireShot();
            }}
            className="mc-btn-gold px-3 py-1.5 font-display text-xs font-bold disabled:opacity-50"
          >
            Snap & Fire [Space]
          </button>
        </div>
      </div>
    </div>
  );
}
