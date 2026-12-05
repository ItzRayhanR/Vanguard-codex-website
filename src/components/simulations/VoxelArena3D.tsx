import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Play, Shield, Timer, Zap } from 'lucide-react';
import type { ArenaPlayMode, GameTip, SimMode } from '../../types/codex';
import { clampDt, resolveSimRunParams } from '../../utils/simulationRules';
import {
  buildPerimeterMonoliths,
  createVoxelFloorTexture,
  VoxelParticlePool,
} from './voxelModels';
import {
  createActionRpgScenario,
  createFightingScenario,
  createTacticalFpsScenario,
} from './scenarios/combatScenarios';
import { createMobaScenario, createRoguelikeScenario, createRtsScenario } from './scenarios/tacticalScenarios';
import { createBattleRoyaleScenario, createPlatformerScenario } from './scenarios/movementScenarios';
import type {
  ScenarioContext,
  SimActionControl,
  SimHudSnapshot,
  SimInputFrame,
  SimScenarioController,
} from './scenarios/types';

export type ArenaSimPhase = 'ready' | 'playing' | 'victory' | 'defeat';

interface VoxelArena3DProps {
  tip: GameTip;
  mode: SimMode;
  playMode: ArenaPlayMode;
  phase: ArenaSimPhase;
  runNonce: number;
  onStart: () => void;
  onFinish: (
    won: boolean,
    summary: string,
    meta?: { waveReached?: number; elapsedSec?: number },
  ) => void;
  onWaveUp?: (wave: number) => void;
}

function detectSoftwareWebGl(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const rendererStr = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rendererStr);
  } catch {
    return true;
  }
}

function buildScenarioForTip(ctx: ScenarioContext): SimScenarioController {
  switch (ctx.tip.genre) {
    case 'Action RPG':
      return createActionRpgScenario(ctx);
    case 'Tactical FPS':
      return createTacticalFpsScenario(ctx);
    case 'Fighting':
      return createFightingScenario(ctx);
    case 'MOBA':
      return createMobaScenario(ctx);
    case 'Roguelike':
      return createRoguelikeScenario(ctx);
    case 'RTS':
      return createRtsScenario(ctx);
    case 'Battle Royale':
      return createBattleRoyaleScenario(ctx);
    case 'Platformer':
      return createPlatformerScenario(ctx);
  }
}

function createInitialHud(tip: GameTip, mode: SimMode, playMode: ArenaPlayMode): SimHudSnapshot {
  const params = resolveSimRunParams(tip.simConfig, mode, playMode);
  return {
    hp: params.playerMaxHp,
    maxHp: params.playerMaxHp,
    progress: 0,
    goal: playMode === 'endless' ? 3 : params.goal,
    wave: 1,
    timeLeft: playMode === 'endless' ? 0 : params.durationSec,
    elapsedSec: 0,
    statusLine: tip.simConfig.objectiveLabel,
    secondaryLabel: playMode === 'endless' ? 'WAVE' : 'CAMERA',
    secondaryValue: playMode === 'endless' ? '1' : '3D READY',
    cameraLabel: tip.simConfig.cameraLabel ?? 'Voxel 3D Cam',
  };
}

export function VoxelArena3D({
  tip,
  mode,
  playMode,
  phase,
  runNonce,
  onStart,
  onFinish,
  onWaveUp,
}: VoxelArena3DProps) {
  const mountRef = useRef<HTMLDivElement>(null);

  const [hud, setHud] = useState<SimHudSnapshot>(() => createInitialHud(tip, mode, playMode));
  const [actionControls, setActionControls] = useState<SimActionControl[]>([]);
  const [contextLost, setContextLost] = useState(false);

  // Refs synced to live props/callbacks so WebGLRenderer initializes once and never tears down
  const phaseRef = useRef<ArenaSimPhase>(phase);
  phaseRef.current = phase;

  const callbacksRef = useRef({ onStart, onFinish, onWaveUp });
  callbacksRef.current = { onStart, onFinish, onWaveUp };

  const inputRef = useRef<{
    heldKeys: Set<string>;
    justPressedKeys: Set<string>;
    pointerNdcX: number;
    pointerNdcY: number;
    pointerClicked: boolean;
    actionTriggered: string | null;
  }>({
    heldKeys: new Set(),
    justPressedKeys: new Set(),
    pointerNdcX: 0,
    pointerNdcY: 0,
    pointerClicked: false,
    actionTriggered: null,
  });

  // Reference to trigger scenario rebuild when tip/mode/playMode/runNonce changes
  const scenarioRebuildRef = useRef<((nextTip: GameTip, nextMode: SimMode, nextPlayMode: ArenaPlayMode) => void) | null>(null);
  const requestRenderRef = useRef<(() => void) | null>(null);

  // Initialize Three.js WebGLRenderer, studio lighting, environment, and render loop ONCE
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGl();
    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x09061a);
    scene.fog = new THREE.FogExp2(0x09061a, 0.024);

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 200);
    const camera = new THREE.PerspectiveCamera(54, width / height, 0.1, 140);
    camera.position.set(0, 6.5, 11.5);
    camera.lookAt(0, 1.0, 0);
    renderer.setSize(width, height, false);

    // Mandatory studio environment map for PBR trim & crystal reflections
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    // Warm/cool color-temperature lighting rig
    const hemiLight = new THREE.HemisphereLight(0xa5f3fc, 0x241454, 1.2);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffe4d6, 2.25);
    keyLight.position.set(10, 16, 11);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.left = -14;
      keyLight.shadow.camera.right = 14;
      keyLight.shadow.camera.top = 14;
      keyLight.shadow.camera.bottom = -14;
      keyLight.shadow.camera.near = 2;
      keyLight.shadow.camera.far = 42;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x5ce1e6, 1.15);
    rimLight.position.set(-10, 8, -12);
    scene.add(rimLight);

    // Voxel cosmic ground floor (extended beyond playable bounds)
    const floorTex = createVoxelFloorTexture('#5CE1E6');
    floorTex.repeat.set(14, 14);
    floorTex.anisotropy = renderer.capabilities.getMaxAnisotropy();

    const floorGeo = new THREE.PlaneGeometry(56, 56);
    floorGeo.rotateX(-Math.PI / 2);
    const floorMat = new THREE.MeshStandardMaterial({
      map: floorTex,
      color: 0xffffff,
      roughness: 0.82,
      metalness: 0.14,
    });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.receiveShadow = true;
    scene.add(floorMesh);

    // Subtle crisp pixel grid boundary ring
    const borderRingGeo = new THREE.RingGeometry(11.8, 12.05, 48);
    borderRingGeo.rotateX(-Math.PI / 2);
    const borderRingMat = new THREE.MeshBasicMaterial({
      color: 0xc084fc,
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const borderRing = new THREE.Mesh(borderRingGeo, borderRingMat);
    borderRing.position.y = 0.02;
    scene.add(borderRing);

    const monoliths = buildPerimeterMonoliths(20, 28);
    scene.add(monoliths);

    const particlePool = new VoxelParticlePool(48);
    scene.add(particlePool.mesh);

    const raycaster = new THREE.Raycaster();
    let controller: SimScenarioController | null = null;
    let trauma = 0;
    let hitstopTimer = 0;
    let lastHudSyncMs = 0;
    let lastTimeMs = performance.now();
    let frameId = 0;
    let isDisposed = false;
    let renderBusy = false;
    let renderDirty = false;
    let loopActive = false;

    const rebuildScenario = (
      nextTip: GameTip,
      nextMode: SimMode,
      nextPlayMode: ArenaPlayMode,
    ) => {
      if (controller) {
        controller.dispose();
        controller = null;
      }
      trauma = 0;
      hitstopTimer = 0;
      camera.rotation.set(0, 0, 0);
      inputRef.current.justPressedKeys.clear();
      inputRef.current.pointerClicked = false;
      inputRef.current.actionTriggered = null;

      const resolved = resolveSimRunParams(nextTip.simConfig, nextMode, nextPlayMode);
      const ctx: ScenarioContext = {
        scene,
        camera,
        tip: nextTip,
        mode: nextMode,
        playMode: nextPlayMode,
        goal: resolved.goal,
        durationSec: resolved.durationSec,
        playerMaxHp: resolved.playerMaxHp,
        speedMult: resolved.speedMult,
        windowMult: resolved.windowMult,
        burst: (x, y, z, colorHex, count = 10) => {
          particlePool.burst(x, y, z, colorHex, count);
        },
        addTrauma: (amount) => {
          trauma = Math.min(1, trauma + amount);
        },
        triggerHitstop: (sec) => {
          hitstopTimer = Math.max(hitstopTimer, sec);
        },
        onFinish: (won, summary, meta) => {
          callbacksRef.current.onFinish(won, summary, meta);
        },
        onWaveUp: (wave) => {
          callbacksRef.current.onWaveUp?.(wave);
        },
      };

      controller = buildScenarioForTip(ctx);
      setActionControls(controller.getActionControls());
      setHud(createInitialHud(nextTip, nextMode, nextPlayMode));

      if (!isSoftwareGl) {
        renderer.compile(scene, camera);
      }
      requestRender();
    };

    scenarioRebuildRef.current = rebuildScenario;

    function afterDraw(cb: () => void) {
      if (isDisposed) return;
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (isDisposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function renderWithTrauma() {
      const shake = trauma * trauma;
      const baseRx = camera.rotation.x;
      const baseRy = camera.rotation.y;
      const baseRz = camera.rotation.z;

      if (shake > 0.002) {
        camera.rotation.x += (Math.random() - 0.5) * 0.08 * shake;
        camera.rotation.y += (Math.random() - 0.5) * 0.08 * shake;
        camera.rotation.z += (Math.random() - 0.5) * 0.05 * shake;
      }

      renderer.render(scene, camera);

      if (shake > 0.002) {
        camera.rotation.x = baseRx;
        camera.rotation.y = baseRy;
        camera.rotation.z = baseRz;
      }
    }

    function requestRender() {
      if (isDisposed || loopActive) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = window.requestAnimationFrame(() => {
        if (isDisposed) return;
        renderDirty = false;
        renderWithTrauma();
        const done = () => {
          renderBusy = false;
          if (renderDirty && !loopActive && !isDisposed) {
            requestRender();
          }
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    }

    requestRenderRef.current = requestRender;

    function tick() {
      if (isDisposed) return;
      const now = performance.now();
      const rawDt = (now - lastTimeMs) / 1000;
      lastTimeMs = now;
      const dt = clampDt(rawDt);

      if (phaseRef.current !== 'playing') {
        loopActive = false;
        renderWithTrauma();
        return;
      }

      if (hitstopTimer > 0) {
        hitstopTimer = Math.max(0, hitstopTimer - dt);
      } else if (controller) {
        const frameInput: SimInputFrame = {
          heldKeys: inputRef.current.heldKeys,
          justPressedKeys: inputRef.current.justPressedKeys,
          pointerNdcX: inputRef.current.pointerNdcX,
          pointerNdcY: inputRef.current.pointerNdcY,
          pointerClicked: inputRef.current.pointerClicked,
          actionTriggered: inputRef.current.actionTriggered,
        };

        const snapshot = controller.update(dt, frameInput, raycaster);
        particlePool.update(dt);
        trauma = Math.max(0, trauma - dt * 1.9);

        inputRef.current.justPressedKeys.clear();
        inputRef.current.pointerClicked = false;
        inputRef.current.actionTriggered = null;

        if (now - lastHudSyncMs >= 100) {
          lastHudSyncMs = now;
          setHud(snapshot);
        }
      }

      renderWithTrauma();

      if (phaseRef.current === 'playing') {
        if (isSoftwareGl) {
          afterDraw(tick);
        } else {
          frameId = window.requestAnimationFrame(tick);
        }
      } else {
        loopActive = false;
      }
    }

    // Expose loop starter onto container dataset / ref hook via custom event
    const startLoopHandler = () => {
      if (isDisposed || loopActive) return;
      loopActive = true;
      lastTimeMs = performance.now();
      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = window.requestAnimationFrame(tick);
      }
    };
    container.addEventListener('vc-start-loop', startLoopHandler);

    // ResizeObserver for responsive canvas sizing
    const resizeObserver = new ResizeObserver((entries) => {
      if (isDisposed) return;
      const entry = entries[0];
      if (!entry) return;
      const nextW = Math.max(Math.floor(entry.contentRect.width), 300);
      const nextH = Math.max(Math.floor(entry.contentRect.height), 180);
      camera.aspect = nextW / nextH;
      camera.updateProjectionMatrix();
      renderer.setSize(nextW, nextH, false);
      if (!loopActive) requestRender();
    });
    resizeObserver.observe(container);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
      requestRender();
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    // Initial scenario build
    rebuildScenario(tip, mode, playMode);

    return () => {
      isDisposed = true;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      resizeObserver.disconnect();
      container.removeEventListener('vc-start-loop', startLoopHandler);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);

      if (controller) controller.dispose();
      particlePool.dispose();
      floorGeo.dispose();
      floorMat.dispose();
      floorTex.dispose();
      borderRingGeo.dispose();
      borderRingMat.dispose();
      monoliths.geometry.dispose();
      (monoliths.material as THREE.Material).dispose();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Rebuild scenario inside the persistent WebGLRenderer whenever tip, mode, playMode, or runNonce changes
  useEffect(() => {
    scenarioRebuildRef.current?.(tip, mode, playMode);
  }, [tip, mode, playMode, runNonce]);

  // Kick off continuous loop when transitioning into 'playing'
  useEffect(() => {
    if (phase === 'playing') {
      lastLoopTrigger();
    } else {
      requestRenderRef.current?.();
    }
    function lastLoopTrigger() {
      mountRef.current?.dispatchEvent(new CustomEvent('vc-start-loop'));
    }
  }, [phase]);

  // Keyboard & pointer input bindings (window-scoped for gameplay, cleared on blur)
  useEffect(() => {
    const clearAllKeys = () => {
      inputRef.current.heldKeys.clear();
      inputRef.current.justPressedKeys.clear();
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditing =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable);
      if (isEditing) return;

      if (phaseRef.current !== 'playing') return;

      if (
        e.code === 'Space' ||
        e.code === 'ArrowUp' ||
        e.code === 'ArrowDown' ||
        e.code === 'ArrowLeft' ||
        e.code === 'ArrowRight'
      ) {
        e.preventDefault();
      }

      if (!e.repeat) {
        inputRef.current.justPressedKeys.add(e.code);
      }
      inputRef.current.heldKeys.add(e.code);
    };

    const onKeyUp = (e: KeyboardEvent) => {
      inputRef.current.heldKeys.delete(e.code);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', clearAllKeys);
    document.addEventListener('visibilitychange', clearAllKeys);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clearAllKeys);
      document.removeEventListener('visibilitychange', clearAllKeys);
    };
  }, []);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const ndcX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ndcY = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
    inputRef.current.pointerNdcX = Math.max(-1, Math.min(1, ndcX));
    inputRef.current.pointerNdcY = Math.max(-1, Math.min(1, ndcY));
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    handlePointerMove(e);
    if (phase === 'playing') {
      inputRef.current.pointerClicked = true;
    }
  };

  const triggerDockAction = (actionId: string) => {
    if (phase !== 'playing') return;
    inputRef.current.actionTriggered = actionId;
  };

  const formatClock = (seconds: number) => `${Math.max(0, seconds).toFixed(1)}s`;

  return (
    <div className="space-y-3">
      {/* Main 3D WebGL Viewport Container */}
      <div
        className="relative aspect-[16/10] w-full overflow-hidden border-2 border-[#050312] bg-[#09061A] sm:aspect-[16/9]"
        onPointerMove={handlePointerMove}
        onPointerDown={handlePointerDown}
      >
        {/* Dedicated Empty WebGL Mount Node (React never renders children here) */}
        <div
          ref={mountRef}
          data-testid="voxel-3d-canvas"
          className="h-full w-full cursor-crosshair select-none"
        />

        {/* Compact Top-Edge Pixel HUD Strip (Zero backdrop-blur over WebGL) */}
        <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#050312] bg-[#0B0820]/90 px-3 py-2">
          <div className="flex items-center gap-3">
            {/* HP Pips */}
            <div className="flex items-center gap-1" aria-label={`Health ${hud.hp} of ${hud.maxHp}`}>
              <Shield className="h-3.5 w-3.5 text-[#FF6B9C]" aria-hidden="true" />
              {Array.from({ length: hud.maxHp }).map((_, idx) => (
                <span
                  key={`hp-pip-${idx}`}
                  className={`inline-block h-2.5 w-3.5 border border-[#050312] ${
                    idx < hud.hp ? 'bg-[#5CE1E6]' : 'bg-[#231A52]'
                  }`}
                />
              ))}
            </div>

            {/* Goal / Wave Metric */}
            <span className="font-mono text-xs font-bold tabular-nums text-white">
              {playMode === 'endless'
                ? `WAVE ${hud.wave} · ${hud.progress}/${hud.goal}`
                : `${hud.progress}/${hud.goal}`}
            </span>
          </div>

          <div className="flex items-center gap-3 font-mono text-[11px] tabular-nums">
            <span className="hidden text-[#C084FC] sm:inline">{hud.cameraLabel}</span>
            <span className="text-indigo-200">
              {hud.secondaryLabel}:{' '}
              <strong className="text-[#5CE1E6]">{hud.secondaryValue}</strong>
            </span>
            <span className="inline-flex items-center gap-1 text-[#FF6B9C]">
              <Timer className="h-3 w-3" aria-hidden="true" />
              {formatClock(hud.timeLeft)}
            </span>
          </div>
        </div>

        {/* Tactical FPS 1st-Person Crosshair Overlay */}
        {tip.genre === 'Tactical FPS' && hud.crosshairInfo && phase === 'playing' && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-1/2"
            style={{
              left: `${hud.crosshairInfo.xPct}%`,
              top: `${hud.crosshairInfo.yPct}%`,
            }}
          >
            <div className="relative h-10 w-10">
              <span
                className={`absolute left-1/2 top-1/2 h-1 w-1 -translate-x-1/2 -translate-y-1/2 ${
                  hud.crosshairInfo.isZeroVel ? 'bg-[#5CE1E6]' : 'bg-[#FF6B9C]'
                }`}
              />
              <span
                className={`absolute left-1/2 w-0.5 -translate-x-1/2 ${
                  hud.crosshairInfo.isZeroVel ? 'bg-[#5CE1E6]' : 'bg-[#FF6B9C]'
                }`}
                style={{
                  height: '6px',
                  top: `${Math.max(0, 14 - Math.min(12, hud.crosshairInfo.spreadPx * 0.35))}px`,
                }}
              />
              <span
                className={`absolute left-1/2 w-0.5 -translate-x-1/2 ${
                  hud.crosshairInfo.isZeroVel ? 'bg-[#5CE1E6]' : 'bg-[#FF6B9C]'
                }`}
                style={{
                  height: '6px',
                  bottom: `${Math.max(0, 14 - Math.min(12, hud.crosshairInfo.spreadPx * 0.35))}px`,
                }}
              />
            </div>
          </div>
        )}

        {/* WebGL Context Lost Notice */}
        {contextLost && (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#09061A]/95 p-6 text-center">
            <div className="mc-panel p-5">
              <p className="font-display text-base font-bold text-[#FF6B9C]">
                3D Viewport Context Paused
              </p>
              <p className="mt-1 font-mono text-xs text-indigo-200">
                Restoring WebGL voxel buffer automatically...
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Live Status Readout & Tactile Bottom Action Dock */}
      <div className="mc-slot flex flex-col gap-3 p-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 font-mono text-[11px] text-[#FF6B9C]">
            <Zap className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">{hud.statusLine}</span>
          </div>
          <p className="mt-0.5 font-mono text-[11px] text-indigo-300/75">
            {tip.simConfig.controlsHint}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {phase === 'ready' ? (
            <button
              type="button"
              data-start="true"
              onClick={onStart}
              className="mc-btn-gold inline-flex shrink-0 items-center gap-2 px-5 py-2 font-display text-xs font-bold whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5CE1E6]"
            >
              <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
              Start Simulation
            </button>
          ) : (
            actionControls.map((ctrl) => (
              <button
                key={ctrl.id}
                type="button"
                data-action={ctrl.id}
                disabled={phase !== 'playing'}
                onClick={() => triggerDockAction(ctrl.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 font-display text-xs font-bold whitespace-nowrap disabled:opacity-50 ${
                  ctrl.variant === 'emerald'
                    ? 'mc-btn-emerald'
                    : ctrl.variant === 'primary'
                      ? 'mc-btn-gold'
                      : 'mc-btn text-indigo-100'
                }`}
              >
                <span>{ctrl.label}</span>
                <kbd className="font-mono text-[10px] opacity-80">[{ctrl.hotkey}]</kbd>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
