import * as THREE from 'three';
import {
  calculateInterestBonus,
  computeEndlessWaveParams,
  evaluateRtsConcaveEfficiency,
  isWaveFreezeHealthy,
} from '../../../utils/simulationRules';
import { soundFx } from '../../../utils/soundFx';
import { buildVoxelCrystal, buildVoxelUnit } from '../voxelModels';
import type { ScenarioContext, SimInputFrame, SimScenarioController } from './types';

function disposeGroup(group: THREE.Group, scene: THREE.Scene) {
  scene.remove(group);
  group.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) mesh.geometry.dispose();
    if (mesh.material) {
      if (Array.isArray(mesh.material)) mesh.material.forEach((m) => m.dispose());
      else mesh.material.dispose();
    }
  });
}

// ---------------------------------------------------------------------------
// 4. MOBA SCENARIO (Isometric Lane / Pit Cam)
// ---------------------------------------------------------------------------
export function createMobaScenario(ctx: ScenarioContext): SimScenarioController {
  const root = new THREE.Group();
  ctx.scene.add(root);

  const turret = buildVoxelUnit('turret', true);
  turret.position.set(-6.5, 0, 0);
  root.add(turret);

  // Glowing Freeze Ring outside Turret Range
  const rangeRing = new THREE.Mesh(
    new THREE.RingGeometry(4.2, 4.45, 32),
    new THREE.MeshBasicMaterial({ color: 0x5ce1e6, side: THREE.DoubleSide }),
  );
  rangeRing.rotation.x = -Math.PI / 2;
  rangeRing.position.set(-6.5, 0.03, 0);
  root.add(rangeRing);

  const freezeZone = new THREE.Mesh(
    new THREE.PlaneGeometry(3.4, 5.2),
    new THREE.MeshBasicMaterial({
      color: 0xc084fc,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  freezeZone.rotation.x = -Math.PI / 2;
  freezeZone.position.set(0.2, 0.025, 0);
  root.add(freezeZone);

  const casters: THREE.Group[] = [];
  const clickables: THREE.Object3D[] = [];
  for (let i = 0; i < 6; i += 1) {
    const unit = buildVoxelUnit(i < 4 ? 'caster' : 'melee', false);
    unit.position.set(1.2 + (i % 2) * 1.4, 0, (i - 2.5) * 1.15);
    unit.userData.unitIndex = i;
    unit.userData.trimmed = false;
    root.add(unit);
    casters.push(unit);
    clickables.push(unit);
  }

  let hp = ctx.playerMaxHp;
  let progress = 0;
  let wave = 1;
  let elapsedSec = 0;
  let activeCasters = 5;
  let waveX = 185;
  let junglerVisible = true;
  let junglerMissingSec = 0;
  let finished = false;
  let statusLine = 'Click excess casters to keep 3-4 alive inside the Freeze zone!';

  const variant = ctx.tip.simConfig.variant;
  ctx.camera.position.set(0, 12.2, 10.5);
  ctx.camera.lookAt(0, 0, 0);

  return {
    getActionControls() {
      if (variant === 'wave-freeze') {
        return [
          { id: 'trim', label: 'Trim Excess Caster', hotkey: 'Click / J', variant: 'primary' },
          { id: 'hold', label: 'Hold Wave Line', hotkey: 'S', variant: 'emerald' },
        ];
      }
      if (variant === 'map-glance') {
        return [
          { id: 'lasthit', label: 'Last-Hit Minion', hotkey: 'Click / J', variant: 'primary' },
          { id: 'ping', label: 'Ping Missing Jungle', hotkey: 'G', variant: 'emerald' },
        ];
      }
      return [
        { id: 'shove', label: 'Shove & Reset', hotkey: 'B / Q', variant: 'primary' },
        { id: 'ward', label: 'Ward Entry Choke', hotkey: 'G / Click', variant: 'emerald' },
      ];
    },

    update(dt: number, input: SimInputFrame, raycaster: THREE.Raycaster) {
      if (finished) {
        return {
          hp,
          maxHp: ctx.playerMaxHp,
          progress,
          goal: ctx.goal,
          wave,
          timeLeft: Math.max(0, ctx.durationSec - elapsedSec),
          elapsedSec,
          statusLine,
          secondaryLabel: 'CASTERS',
          secondaryValue: `${activeCasters}`,
          cameraLabel: ctx.tip.simConfig.cameraLabel ?? 'Isometric Lane Cam',
        };
      }

      const waveScale =
        ctx.playMode === 'endless'
          ? computeEndlessWaveParams(wave, ctx.mode).speedMult
          : ctx.speedMult;

      elapsedSec += dt;
      if (ctx.playMode !== 'endless' && elapsedSec >= ctx.durationSec) {
        finished = true;
        ctx.onFinish(false, `Lane clock expired (${Math.floor(progress)}/${ctx.goal}).`, {
          elapsedSec,
        });
      }

      const orb = turret.userData.orb as THREE.Object3D | undefined;
      if (orb) orb.rotation.y += dt * 1.8;

      if (input.pointerClicked) {
        raycaster.setFromCamera(new THREE.Vector2(input.pointerNdcX, input.pointerNdcY), ctx.camera);
        const hits = raycaster.intersectObjects(clickables, true);
        if (hits.length > 0) {
          let target = hits[0].object;
          while (target.parent && target.parent !== root) target = target.parent;
          if (variant === 'wave-freeze' && activeCasters > 3) {
            activeCasters -= 1;
            target.visible = false;
            ctx.burst(target.position.x, 1, target.position.z, 0x5ce1e6, 12);
            soundFx.playSelect();
          } else {
            progress += 1;
            ctx.burst(target.position.x, 1, target.position.z, 0x5ce1e6, 12);
            soundFx.playConfirm();
          }
        }
      }

      const primaryPressed = input.justPressedKeys.has('KeyJ') || input.justPressedKeys.has('KeyB') || input.actionTriggered === 'trim' || input.actionTriggered === 'lasthit' || input.actionTriggered === 'shove';
      const secondaryPressed = input.justPressedKeys.has('KeyG') || input.justPressedKeys.has('KeyS') || input.actionTriggered === 'hold' || input.actionTriggered === 'ping' || input.actionTriggered === 'ward';

      if (variant === 'wave-freeze') {
        if (primaryPressed && activeCasters > 1) {
          activeCasters -= 1;
          ctx.burst(0, 1, 0, 0x5ce1e6, 10);
          soundFx.playSelect();
        }
        if (secondaryPressed) {
          waveX = Math.min(240, waveX + 26);
          soundFx.playSelect();
        }
        waveX -= (activeCasters >= 3 ? 6 : 16) * dt * waveScale;
        if (elapsedSec % 5.5 < dt * waveScale && activeCasters < 5) {
          activeCasters += 1;
        }

        casters.forEach((c, idx) => {
          c.visible = idx < activeCasters;
          c.position.x = (waveX - 180) * 0.05 + (idx % 2) * 1.2;
        });

        const healthy = isWaveFreezeHealthy(activeCasters, waveX, 150);
        if (healthy) {
          progress = Math.min(ctx.goal, progress + dt * 1.35);
          statusLine = `Freeze locked (${activeCasters} casters) — holding outside tower!`;
        } else if (waveX <= 150) {
          waveX = 165;
          hp = Math.max(0, hp - 1);
          ctx.addTrauma(0.45);
          soundFx.playError();
          statusLine = 'Wave crashed under tower! Pull back with [S]!';
        } else {
          statusLine = `Adjust to 3-4 casters (currently ${activeCasters})!`;
        }
      } else if (variant === 'map-glance') {
        junglerMissingSec += dt * waveScale;
        if (junglerMissingSec > 4.2) {
          junglerVisible = false;
          statusLine = 'ALERT: Enemy jungler vanished on map! Press [G] to ping!';
        }
        if (primaryPressed) {
          progress += 0.5;
          soundFx.playSelect();
          ctx.burst(1, 0.8, 0, 0xc084fc, 8);
        }
        if (secondaryPressed) {
          if (!junglerVisible) {
            progress += 1;
            junglerVisible = true;
            junglerMissingSec = 0;
            soundFx.playConfirm();
            ctx.burst(-2, 1.2, 0, 0x5ce1e6, 16);
            statusLine = `Clean map glance ping! (${Math.floor(progress)}/${ctx.goal})`;
          } else {
            statusLine = 'Jungler still visible — focus CS until icon vanishes.';
          }
        }
      } else {
        // objective-setup
        if (primaryPressed || secondaryPressed) {
          progress += 1;
          soundFx.playConfirm();
          ctx.burst((Math.random() - 0.5) * 4, 1, (Math.random() - 0.5) * 3, 0x5ce1e6, 14);
          statusLine = `Choke secured before spawn (${Math.floor(progress)}/${ctx.goal})!`;
        }
      }

      if (hp <= 0) {
        finished = true;
        ctx.onFinish(false, `Lane priority lost (${Math.floor(progress)}/${ctx.goal}).`, {
          waveReached: wave,
          elapsedSec,
        });
      } else if (ctx.playMode === 'endless' && progress >= 4 * wave) {
        wave += 1;
        soundFx.playWaveUp();
        ctx.onWaveUp(wave);
        statusLine = `Endless Wave ${wave} — New cannon wave pushing!`;
      } else if (ctx.playMode !== 'endless' && progress >= ctx.goal) {
        finished = true;
        ctx.onFinish(true, `Lane control cleared in ${elapsedSec.toFixed(1)}s`, { elapsedSec });
      }

      ctx.camera.position.x = THREE.MathUtils.damp(ctx.camera.position.x, input.pointerNdcX * 1.4, 5, dt);
      ctx.camera.lookAt(0, 0.5, 0);

      return {
        hp,
        maxHp: ctx.playerMaxHp,
        progress: Math.floor(progress),
        goal: ctx.playMode === 'endless' ? wave * 4 : ctx.goal,
        wave,
        timeLeft: ctx.playMode === 'endless' ? elapsedSec : Math.max(0, ctx.durationSec - elapsedSec),
        elapsedSec,
        statusLine,
        secondaryLabel: variant === 'map-glance' ? 'JUNGLE' : 'CASTERS',
        secondaryValue:
          variant === 'map-glance' ? (junglerVisible ? 'VISIBLE' : 'MISSING!') : `${activeCasters}`,
        cameraLabel: ctx.tip.simConfig.cameraLabel ?? 'Isometric Lane Cam',
      };
    },

    dispose() {
      disposeGroup(root, ctx.scene);
    },
  };
}

// ---------------------------------------------------------------------------
// 5. ROGUELIKE SCENARIO (Tabletop Spire Cam)
// ---------------------------------------------------------------------------
export function createRoguelikeScenario(ctx: ScenarioContext): SimScenarioController {
  const root = new THREE.Group();
  ctx.scene.add(root);

  // 3 Pedestal Crystals representing cards/nodes/shop units
  const pedestals: THREE.Group[] = [];
  const colors = [0x5ce1e6, 0xc084fc, 0xff6b9c];
  for (let i = 0; i < 3; i += 1) {
    const crystal = buildVoxelCrystal(colors[i]);
    crystal.position.set((i - 1) * 3.6, 0.3, 0);
    crystal.userData.slotIndex = i;
    root.add(crystal);
    pedestals.push(crystal);
  }

  let hp = ctx.playerMaxHp;
  let progress = ctx.tip.simConfig.variant === 'deck-thin' ? 50 : ctx.tip.simConfig.variant === 'interest-cap' ? 29 : 0;
  let wave = 1;
  let elapsedSec = 0;
  let gold = 29;
  let consistency = 50;
  let finished = false;
  let statusLine = 'Inspect the spire crystals: pick optimal Synergy / Skip / Breakpoint!';

  const variant = ctx.tip.simConfig.variant;
  ctx.camera.position.set(0, 5.2, 8.6);
  ctx.camera.lookAt(0, 0.8, 0);

  return {
    getActionControls() {
      if (variant === 'deck-thin') {
        return [
          { id: 'opt1', label: 'Draft Synergy Card', hotkey: '1', variant: 'primary' },
          { id: 'opt2', label: 'Skip Filler Reward', hotkey: '2', variant: 'emerald' },
          { id: 'opt3', label: 'Remove Starter', hotkey: '3', variant: 'secondary' },
        ];
      }
      if (variant === 'elite-hp') {
        return [
          { id: 'opt1', label: 'Path Into Elite', hotkey: '1', variant: 'primary' },
          { id: 'opt2', label: 'Throw Fire Potion', hotkey: '2', variant: 'emerald' },
          { id: 'opt3', label: 'Campfire Upgrade', hotkey: '3', variant: 'secondary' },
        ];
      }
      return [
        { id: 'opt1', label: 'Sell 1g Bench (+10g)', hotkey: '1', variant: 'emerald' },
        { id: 'opt2', label: 'Hold & Collect Interest', hotkey: '2', variant: 'primary' },
        { id: 'opt3', label: 'Spend on Tier-5', hotkey: '3', variant: 'secondary' },
      ];
    },

    update(dt: number, input: SimInputFrame, raycaster: THREE.Raycaster) {
      if (finished) {
        return {
          hp,
          maxHp: ctx.playerMaxHp,
          progress,
          goal: ctx.goal,
          wave,
          timeLeft: Math.max(0, ctx.durationSec - elapsedSec),
          elapsedSec,
          statusLine,
          secondaryLabel: variant === 'interest-cap' ? 'INTEREST' : 'RELICS',
          secondaryValue: variant === 'interest-cap' ? `+${calculateInterestBonus(gold)}g` : `${wave}`,
          cameraLabel: ctx.tip.simConfig.cameraLabel ?? 'Tabletop Spire Cam',
        };
      }

      elapsedSec += dt;
      if (ctx.playMode !== 'endless' && elapsedSec >= ctx.durationSec) {
        finished = true;
        ctx.onFinish(false, `Spire turn limit expired (${progress}/${ctx.goal}).`, { elapsedSec });
      }

      pedestals.forEach((p, idx) => {
        const core = p.userData.core as THREE.Object3D | undefined;
        if (core) core.rotation.y += dt * (1.2 + idx * 0.4);
        p.position.y = 0.35 + Math.sin(elapsedSec * 2 + idx) * 0.14;
      });

      let chosen = -1;
      if (input.justPressedKeys.has('Digit1') || input.actionTriggered === 'opt1') chosen = 0;
      if (input.justPressedKeys.has('Digit2') || input.actionTriggered === 'opt2') chosen = 1;
      if (input.justPressedKeys.has('Digit3') || input.actionTriggered === 'opt3') chosen = 2;

      if (input.pointerClicked) {
        raycaster.setFromCamera(new THREE.Vector2(input.pointerNdcX, input.pointerNdcY), ctx.camera);
        const hits = raycaster.intersectObjects(pedestals, true);
        if (hits.length > 0) {
          let obj = hits[0].object;
          while (obj.parent && obj.parent !== root) obj = obj.parent;
          chosen = (obj.userData.slotIndex as number) ?? 0;
        }
      }

      if (chosen !== -1) {
        const pos = pedestals[chosen].position;
        ctx.burst(pos.x, pos.y + 0.6, pos.z, colors[chosen], 14);

        if (variant === 'deck-thin') {
          consistency = Math.min(100, consistency + (chosen === 1 || chosen === 2 ? 14 : 9));
          progress = consistency;
          soundFx.playConfirm();
          statusLine = `Deck cycle tightened to ${consistency}% consistency!`;
        } else if (variant === 'elite-hp') {
          progress += 1;
          soundFx.playConfirm();
          statusLine =
            chosen === 0
              ? `Elite slain! Relic claimed (${progress}/${ctx.goal}).`
              : chosen === 1
                ? 'Potion saved 20 HP!'
                : 'Key card upgraded at campfire!';
        } else {
          if (chosen === 0) gold += 1;
          const bonus = calculateInterestBonus(gold, 60);
          gold += 5 + bonus;
          progress = gold;
          soundFx.playConfirm();
          statusLine = `Interest paid +${bonus}g! Bank at ${gold}g.`;
        }
      }

      if (ctx.playMode === 'endless' && progress >= (variant === 'deck-thin' ? 60 + wave * 12 : variant === 'interest-cap' ? 40 + wave * 15 : wave * 2)) {
        wave += 1;
        soundFx.playWaveUp();
        ctx.onWaveUp(wave);
        statusLine = `Endless Act ${wave} — Scaling spire threshold!`;
      } else if (ctx.playMode !== 'endless' && progress >= ctx.goal) {
        finished = true;
        ctx.onFinish(true, `Spire cleared (${progress}/${ctx.goal}) in ${elapsedSec.toFixed(1)}s`, {
          elapsedSec,
        });
      }

      ctx.camera.position.x = THREE.MathUtils.damp(ctx.camera.position.x, input.pointerNdcX * 1.5, 6, dt);
      ctx.camera.lookAt(0, 0.8, 0);

      return {
        hp,
        maxHp: ctx.playerMaxHp,
        progress,
        goal: ctx.playMode === 'endless' ? (variant === 'deck-thin' ? 100 : wave * 15) : ctx.goal,
        wave,
        timeLeft: ctx.playMode === 'endless' ? elapsedSec : Math.max(0, ctx.durationSec - elapsedSec),
        elapsedSec,
        statusLine,
        secondaryLabel: variant === 'interest-cap' ? 'INTEREST' : 'ACT',
        secondaryValue: variant === 'interest-cap' ? `+${calculateInterestBonus(gold)}g` : `Act ${wave}`,
        cameraLabel: ctx.tip.simConfig.cameraLabel ?? 'Tabletop Spire Cam',
      };
    },

    dispose() {
      disposeGroup(root, ctx.scene);
    },
  };
}

// ---------------------------------------------------------------------------
// 6. RTS SCENARIO (Isometric Command Cam)
// ---------------------------------------------------------------------------
export function createRtsScenario(ctx: ScenarioContext): SimScenarioController {
  const root = new THREE.Group();
  ctx.scene.add(root);

  const citadel = buildVoxelUnit('turret', true);
  citadel.position.set(-5.8, 0, 2.2);
  root.add(citadel);

  const squads: THREE.Group[] = [];
  for (let i = 0; i < 5; i += 1) {
    const unit = buildVoxelUnit('melee', true);
    unit.position.set((i - 2) * 0.7, 0, 1.5);
    root.add(unit);
    squads.push(unit);
  }

  const enemies: THREE.Group[] = [];
  const clickables: THREE.Object3D[] = [];
  for (let i = 0; i < 4; i += 1) {
    const e = buildVoxelUnit(ctx.tip.simConfig.variant === 'scout-denial' ? 'scout' : 'caster', false);
    e.position.set((i - 1.5) * 2.2, 0, -4.5);
    e.userData.idx = i;
    root.add(e);
    enemies.push(e);
    clickables.push(e);
  }

  let hp = ctx.playerMaxHp;
  let progress = 0;
  let wave = 1;
  let elapsedSec = 0;
  let arcSpreadDeg = 45;
  let minerals = 120;
  let idleWorkers = 0;
  let finished = false;
  let statusLine = 'Widen your voxel squad concave [A/D] or train harvesters [Q]!';

  const variant = ctx.tip.simConfig.variant;
  ctx.camera.position.set(0, 13.0, 11.0);
  ctx.camera.lookAt(0, 0, -0.5);

  return {
    getActionControls() {
      if (variant === 'worker-macro') {
        return [
          { id: 'worker', label: 'Queue Worker', hotkey: 'Q', variant: 'emerald' },
          { id: 'army', label: 'Train Squad', hotkey: 'E', variant: 'primary' },
        ];
      }
      if (variant === 'concave-flank') {
        return [
          { id: 'widen', label: 'Spread Concave Arc', hotkey: 'A / D', variant: 'primary' },
          { id: 'volley', label: 'Focus Fire Volley', hotkey: 'Space', variant: 'emerald' },
        ];
      }
      return [
        { id: 'snipe', label: 'Intercept Scout', hotkey: 'Click / J', variant: 'primary' },
        { id: 'scan', label: 'Launch Recon Scan', hotkey: 'Space', variant: 'emerald' },
      ];
    },

    update(dt: number, input: SimInputFrame, raycaster: THREE.Raycaster) {
      if (finished) {
        return {
          hp,
          maxHp: ctx.playerMaxHp,
          progress,
          goal: ctx.goal,
          wave,
          timeLeft: Math.max(0, ctx.durationSec - elapsedSec),
          elapsedSec,
          statusLine,
          secondaryLabel: variant === 'concave-flank' ? 'CONCAVE' : 'MINERALS',
          secondaryValue: variant === 'concave-flank' ? `${Math.round(arcSpreadDeg)}°` : `${Math.floor(minerals)}g`,
          cameraLabel: ctx.tip.simConfig.cameraLabel ?? 'Isometric Command Cam',
        };
      }

      const waveScale =
        ctx.playMode === 'endless'
          ? computeEndlessWaveParams(wave, ctx.mode).speedMult
          : ctx.speedMult;

      elapsedSec += dt;
      minerals += 26 * dt;

      if (ctx.playMode !== 'endless' && elapsedSec >= ctx.durationSec) {
        finished = true;
        ctx.onFinish(false, `Command timer ended (${progress}/${ctx.goal}).`, { elapsedSec });
      }

      if (input.pointerClicked) {
        raycaster.setFromCamera(new THREE.Vector2(input.pointerNdcX, input.pointerNdcY), ctx.camera);
        const hits = raycaster.intersectObjects(clickables, true);
        if (hits.length > 0) {
          let target = hits[0].object;
          while (target.parent && target.parent !== root) target = target.parent;
          progress += 1;
          ctx.burst(target.position.x, 1.2, target.position.z, 0x5ce1e6, 14);
          target.position.set((Math.random() - 0.5) * 9, 0, -5.5);
          soundFx.playConfirm();
          statusLine = `Enemy scout/unit sniped! (${progress}/${ctx.goal})`;
        }
      }

      if (variant === 'worker-macro') {
        if ((input.justPressedKeys.has('KeyQ') || input.actionTriggered === 'worker') && minerals >= 50) {
          minerals -= 50;
          progress += 1;
          soundFx.playConfirm();
          ctx.burst(citadel.position.x + 1.5, 0.8, citadel.position.z, 0x5ce1e6, 10);
          statusLine = `Worker queued cleanly on cadence (${progress}/${ctx.goal})!`;
        }
        if ((input.justPressedKeys.has('KeyE') || input.actionTriggered === 'army') && minerals >= 75) {
          minerals -= 75;
          progress += 1;
          soundFx.playSelect();
          ctx.burst(0, 0.8, 1.5, 0xc084fc, 12);
          statusLine = 'Army production synced with worker economy!';
        }
        if (minerals > 280) {
          idleWorkers += 1;
          minerals = 180;
          hp = Math.max(0, hp - 1);
          soundFx.playError();
          statusLine = 'Float warning! Spend minerals below 250g via Q/E!';
        }
      } else if (variant === 'concave-flank') {
        if (
          input.heldKeys.has('KeyA') ||
          input.heldKeys.has('KeyD') ||
          input.actionTriggered === 'widen'
        ) {
          arcSpreadDeg = Math.min(135, arcSpreadDeg + 75 * dt);
        } else {
          arcSpreadDeg = Math.max(40, arcSpreadDeg - 18 * dt);
        }

        squads.forEach((s, i) => {
          const offset = i - 2;
          const spreadFactor = arcSpreadDeg / 100;
          s.position.x = offset * 1.45 * spreadFactor;
          s.position.z = 1.6 - Math.abs(offset) * 0.55 * spreadFactor;
        });

        if (input.justPressedKeys.has('Space') || input.actionTriggered === 'volley') {
          const eff = evaluateRtsConcaveEfficiency(arcSpreadDeg, idleWorkers);
          if (eff >= (ctx.mode === 'nightmare' ? 84 : 70)) {
            progress += 1;
            ctx.burst(0, 1.1, -3.5, 0x5ce1e6, 18);
            soundFx.playConfirm();
            statusLine = `Wide concave volley crushed clump (${eff}% eff, ${progress}/${ctx.goal})!`;
          } else {
            hp = Math.max(0, hp - 1);
            soundFx.playError();
            statusLine = 'Clumped formation lost trade! Hold A/D to fan flanks >100°!';
          }
        }
      } else {
        // scout-denial
        enemies.forEach((e, i) => {
          e.position.x = Math.sin(elapsedSec * (1.2 + i * 0.2) * waveScale) * 5.2;
          e.position.z += dt * 1.4 * waveScale;
          if (e.position.z > 4.2) {
            e.position.z = -5.5;
            hp = Math.max(0, hp - 1);
            soundFx.playError();
            statusLine = 'Enemy scout slipped past your ramp!';
          }
        });

        if (
          input.justPressedKeys.has('KeyJ') ||
          input.justPressedKeys.has('Space') ||
          input.actionTriggered === 'snipe' ||
          input.actionTriggered === 'scan'
        ) {
          const target = enemies[Math.floor(Math.random() * enemies.length)];
          progress += 1;
          ctx.burst(target.position.x, 1.3, target.position.z, 0x5ce1e6, 14);
          target.position.z = -5.5;
          soundFx.playConfirm();
          statusLine = `Scout denied & tech scanned (${progress}/${ctx.goal})!`;
        }
      }

      if (hp <= 0) {
        finished = true;
        ctx.onFinish(false, `Command overrun (${progress}/${ctx.goal}).`, {
          waveReached: wave,
          elapsedSec,
        });
      } else if (ctx.playMode === 'endless' && progress >= 4 * wave) {
        wave += 1;
        soundFx.playWaveUp();
        ctx.onWaveUp(wave);
        statusLine = `Endless Wave ${wave} — Multi-prong harassment incoming!`;
      } else if (ctx.playMode !== 'endless' && progress >= ctx.goal) {
        finished = true;
        ctx.onFinish(true, `RTS macro & flank cleared in ${elapsedSec.toFixed(1)}s`, {
          elapsedSec,
        });
      }

      ctx.camera.position.x = THREE.MathUtils.damp(ctx.camera.position.x, input.pointerNdcX * 1.6, 5, dt);
      ctx.camera.lookAt(0, 0.4, -0.5);

      return {
        hp,
        maxHp: ctx.playerMaxHp,
        progress,
        goal: ctx.playMode === 'endless' ? wave * 4 : ctx.goal,
        wave,
        timeLeft: ctx.playMode === 'endless' ? elapsedSec : Math.max(0, ctx.durationSec - elapsedSec),
        elapsedSec,
        statusLine,
        secondaryLabel: variant === 'concave-flank' ? 'CONCAVE' : 'MINERALS',
        secondaryValue:
          variant === 'concave-flank' ? `${Math.round(arcSpreadDeg)}°` : `${Math.floor(minerals)}g`,
        cameraLabel: ctx.tip.simConfig.cameraLabel ?? 'Isometric Command Cam',
      };
    },

    dispose() {
      disposeGroup(root, ctx.scene);
    },
  };
}
