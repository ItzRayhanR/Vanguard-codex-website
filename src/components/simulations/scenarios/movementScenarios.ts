import * as THREE from 'three';
import {
  canTriggerPlatformerJump,
  computeEndlessWaveParams,
  evaluateHighGroundRotation,
} from '../../../utils/simulationRules';
import { soundFx } from '../../../utils/soundFx';
import {
  buildVoxelCrate,
  buildVoxelCrystal,
  buildVoxelHero,
  buildVoxelSoldier,
} from '../voxelModels';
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
// 7. BATTLE ROYALE SCENARIO (Tactical Drop Cam)
// ---------------------------------------------------------------------------
export function createBattleRoyaleScenario(ctx: ScenarioContext): SimScenarioController {
  const root = new THREE.Group();
  ctx.scene.add(root);

  const hero = buildVoxelHero(0x0e7490, 0x5ce1e6);
  hero.position.set(0, 0, 5);
  root.add(hero);

  // Elevated Voxel Ridge Platforms
  const ridgeMat = new THREE.MeshStandardMaterial({ color: 0x281d58, roughness: 0.75 });
  const ridge = new THREE.Mesh(new THREE.BoxGeometry(5.5, 1.2, 4.5), ridgeMat);
  ridge.position.set(0, 0.6, -2.5);
  ridge.receiveShadow = true;
  root.add(ridge);

  // Glowing Safe Zone Beacon / Crate
  const crate = buildVoxelCrate(0x5ce1e6);
  crate.position.set(0, 1.2, -2.5);
  root.add(crate);

  // Shrinking Neon Storm Wall Cylinder
  const stormGeo = new THREE.CylinderGeometry(11, 11, 5.5, 32, 1, true);
  const stormMat = new THREE.MeshBasicMaterial({
    color: 0xff6b9c,
    transparent: true,
    opacity: 0.25,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const stormWall = new THREE.Mesh(stormGeo, stormMat);
  stormWall.position.y = 2.75;
  root.add(stormWall);

  // Edge Runner Enemy
  const runner = buildVoxelSoldier(true);
  runner.position.set(4.5, 0, -4.5);
  root.add(runner);

  let hp = ctx.playerMaxHp;
  let armor = 100;
  let progress = 0;
  let wave = 1;
  let elapsedSec = 0;
  let stormRadius = 11.0;
  let targetX = 0;
  let targetZ = -2.5;
  let finished = false;
  let statusLine = 'Climb the purple ridge early ahead of the shrinking storm ring!';

  const variant = ctx.tip.simConfig.variant;
  const clickables = [crate, runner];

  ctx.camera.position.set(0, 8.2, 12.2);
  ctx.camera.lookAt(0, 0.8, -1);

  return {
    getActionControls() {
      if (variant === 'armor-swap') {
        return [
          { id: 'shoot', label: 'Crack & Repel Squad', hotkey: 'J / Click', variant: 'primary' },
          { id: 'swap', label: 'Instant Armor Swap', hotkey: 'Space', variant: 'emerald' },
        ];
      }
      if (variant === 'zone-gatekeep') {
        return [
          { id: 'shoot', label: 'Tag Edge Runner', hotkey: 'Click / J', variant: 'primary' },
          { id: 'anchor', label: 'Anchor Inner Rim', hotkey: 'Space', variant: 'emerald' },
        ];
      }
      return [
        { id: 'climb', label: 'Claim High Ridge', hotkey: 'Space', variant: 'emerald' },
        { id: 'beacon', label: 'Secure Zone Beacon', hotkey: 'J', variant: 'primary' },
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
          secondaryLabel: 'ARMOR',
          secondaryValue: `${Math.round(armor)}`,
          cameraLabel: ctx.tip.simConfig.cameraLabel ?? 'Tactical Drop Cam',
        };
      }

      const waveScale =
        ctx.playMode === 'endless'
          ? computeEndlessWaveParams(wave, ctx.mode).speedMult
          : ctx.speedMult;

      elapsedSec += dt;
      if (ctx.playMode !== 'endless' && elapsedSec >= ctx.durationSec) {
        finished = true;
        ctx.onFinish(false, `Zone collapsed (${progress}/${ctx.goal}).`, { elapsedSec });
      }

      // WASD Movement
      let dx = 0;
      let dz = 0;
      if (input.heldKeys.has('KeyA') || input.heldKeys.has('ArrowLeft')) dx -= 1;
      if (input.heldKeys.has('KeyD') || input.heldKeys.has('ArrowRight')) dx += 1;
      if (input.heldKeys.has('KeyW') || input.heldKeys.has('ArrowUp')) dz -= 1;
      if (input.heldKeys.has('KeyS') || input.heldKeys.has('ArrowDown')) dz += 1;

      if (dx !== 0 || dz !== 0) {
        const len = Math.hypot(dx, dz);
        hero.position.x = THREE.MathUtils.clamp(hero.position.x + (dx / len) * 5.8 * dt, -8.5, 8.5);
        hero.position.z = THREE.MathUtils.clamp(hero.position.z + (dz / len) * 5.8 * dt, -7.5, 7.5);
      }

      const onRidge =
        Math.abs(hero.position.x) <= 2.7 &&
        hero.position.z >= -4.7 &&
        hero.position.z <= -0.3;
      hero.position.y = THREE.MathUtils.damp(hero.position.y, onRidge ? 1.2 : 0, 12, dt);

      // Storm Ring shrinks steadily around center
      stormRadius = Math.max(3.6, 11.0 - ((elapsedSec * 0.45 * waveScale) % 7.4));
      stormWall.scale.set(stormRadius / 11, 1, stormRadius / 11);

      const distFromCenter = Math.hypot(hero.position.x, hero.position.z);
      const insideSafe = distFromCenter < stormRadius;
      if (!insideSafe) {
        armor = Math.max(0, armor - 32 * dt);
        if (armor <= 0) {
          hp = Math.max(0, hp - 1);
          armor = 60;
          ctx.addTrauma(0.45);
          soundFx.playError();
          statusLine = 'Caught in storm! Rotate inside the glowing boundary!';
        }
      }

      if (input.pointerClicked) {
        raycaster.setFromCamera(new THREE.Vector2(input.pointerNdcX, input.pointerNdcY), ctx.camera);
        const hits = raycaster.intersectObjects(clickables, true);
        if (hits.length > 0) {
          progress += 1;
          ctx.burst(runner.position.x, 1.4, runner.position.z, 0x5ce1e6, 14);
          runner.position.set((Math.random() - 0.5) * 9, 0, -4.5);
          soundFx.playConfirm();
          statusLine = `Target eliminated from high cover (${progress}/${ctx.goal})!`;
        }
      }

      const spaceAct =
        input.justPressedKeys.has('Space') ||
        input.actionTriggered === 'climb' ||
        input.actionTriggered === 'swap' ||
        input.actionTriggered === 'anchor';
      const fireAct =
        input.justPressedKeys.has('KeyJ') ||
        input.actionTriggered === 'shoot' ||
        input.actionTriggered === 'beacon';

      if (variant === 'high-ground-rotate') {
        const elev = evaluateHighGroundRotation(hero.position.y, runner.position.y, insideSafe);
        if (spaceAct) {
          hero.position.x = THREE.MathUtils.damp(hero.position.x, targetX, 10, 0.25);
          hero.position.z = THREE.MathUtils.damp(hero.position.z, targetZ, 10, 0.25);
          soundFx.playSelect();
        }
        if ((hero.position.distanceTo(crate.position) < 1.6 || fireAct) && elev === 'dominant') {
          progress += 1;
          targetX = (Math.random() - 0.5) * 3.8;
          crate.position.set(targetX, 1.2, -2.5);
          ctx.burst(crate.position.x, 1.8, crate.position.z, 0x5ce1e6, 14);
          soundFx.playConfirm();
          statusLine = `High-ground beacon claimed (${progress}/${ctx.goal})!`;
        }
      } else if (variant === 'armor-swap') {
        if (spaceAct) {
          armor = 100;
          progress += 1;
          ctx.burst(hero.position.x, 1.2, hero.position.z, 0x5ce1e6, 14);
          soundFx.playConfirm();
          statusLine = `0.4s instant armor swap complete! (${progress}/${ctx.goal})`;
        } else if (fireAct) {
          armor = Math.max(20, armor - 35);
          progress += 1;
          ctx.burst(runner.position.x, 1.3, runner.position.z, 0xff6b9c, 12);
          soundFx.playSelect();
          statusLine = 'Third-party cracked — press Space to armor-swap!';
        }
      } else {
        // zone-gatekeep
        runner.position.x = Math.sin(elapsedSec * 1.7 * waveScale) * 5.2;
        if (fireAct && insideSafe) {
          progress += 1;
          ctx.burst(runner.position.x, 1.4, runner.position.z, 0x5ce1e6, 14);
          soundFx.playConfirm();
          statusLine = `Edge-runner pinned in storm (${progress}/${ctx.goal})!`;
        } else if (spaceAct) {
          hero.position.x = 0;
          hero.position.z = -1.2;
          soundFx.playSelect();
          statusLine = 'Anchored inner rim safely behind ridge cover!';
        }
      }

      if (hp <= 0) {
        finished = true;
        ctx.onFinish(false, `Eliminated in storm ring (${progress}/${ctx.goal}).`, {
          waveReached: wave,
          elapsedSec,
        });
      } else if (ctx.playMode === 'endless' && progress >= 3 * wave) {
        wave += 1;
        soundFx.playWaveUp();
        ctx.onWaveUp(wave);
        statusLine = `Endless Ring ${wave} — Storm closing faster!`;
      } else if (ctx.playMode !== 'endless' && progress >= ctx.goal) {
        finished = true;
        ctx.onFinish(true, `Zone victory (${ctx.goal}) in ${elapsedSec.toFixed(1)}s`, { elapsedSec });
      }

      ctx.camera.position.x = THREE.MathUtils.damp(ctx.camera.position.x, hero.position.x * 0.5, 6, dt);
      ctx.camera.position.y = THREE.MathUtils.damp(ctx.camera.position.y, 7.8 + hero.position.y, 6, dt);
      ctx.camera.position.z = THREE.MathUtils.damp(ctx.camera.position.z, hero.position.z + 7.2, 6, dt);
      ctx.camera.lookAt(hero.position.x * 0.5, 1.0, -1.5);

      return {
        hp,
        maxHp: ctx.playerMaxHp,
        progress,
        goal: ctx.playMode === 'endless' ? wave * 3 : ctx.goal,
        wave,
        timeLeft: ctx.playMode === 'endless' ? elapsedSec : Math.max(0, ctx.durationSec - elapsedSec),
        elapsedSec,
        statusLine,
        secondaryLabel: 'ARMOR / RING',
        secondaryValue: `${Math.round(armor)} · ${stormRadius.toFixed(0)}m`,
        cameraLabel: ctx.tip.simConfig.cameraLabel ?? 'Tactical Drop Cam',
      };
    },

    dispose() {
      disposeGroup(root, ctx.scene);
    },
  };
}

// ---------------------------------------------------------------------------
// 8. PLATFORMER SCENARIO (Side-Scroll 3D Course Cam)
// ---------------------------------------------------------------------------
export function createPlatformerScenario(ctx: ScenarioContext): SimScenarioController {
  const root = new THREE.Group();
  ctx.scene.add(root);

  const runner = buildVoxelHero(0x0e7490, 0x5ce1e6);
  runner.position.set(-4.5, 1.0, 0);
  runner.rotation.y = -Math.PI / 2;
  root.add(runner);

  // Voxel Sky Islands scrolling right-to-left
  const blockMat = new THREE.MeshStandardMaterial({ color: 0x231a52, roughness: 0.72 });
  const rimMat = new THREE.MeshStandardMaterial({
    color: 0xc084fc,
    emissive: 0x7c3aed,
    emissiveIntensity: 0.3,
    roughness: 0.35,
  });

  interface SkyBlock {
    mesh: THREE.Group;
    x: number;
    width: number;
    topY: number;
    hasSpikeCeiling: boolean;
    crystal?: THREE.Group;
    cleared: boolean;
  }

  const blocks: SkyBlock[] = [];
  for (let i = 0; i < 6; i += 1) {
    const g = new THREE.Group();
    const width = i === 0 ? 6.2 : 3.6;
    const base = new THREE.Mesh(new THREE.BoxGeometry(width, 0.9, 2.4), blockMat);
    base.position.y = -0.45;
    const cap = new THREE.Mesh(new THREE.BoxGeometry(width + 0.06, 0.16, 2.46), rimMat);
    cap.position.y = 0.02;
    g.add(base, cap);

    const hasSpikeCeiling = ctx.tip.simConfig.variant === 'apex-control' && i > 0 && i % 2 === 1;
    if (hasSpikeCeiling) {
      const spikeBeam = new THREE.Mesh(
        new THREE.BoxGeometry(1.6, 0.7, 2.4),
        new THREE.MeshStandardMaterial({ color: 0xfb7185, emissive: 0xbe123c, emissiveIntensity: 0.5 }),
      );
      spikeBeam.position.set(0, 2.35, 0);
      g.add(spikeBeam);
    }

    let crystal: THREE.Group | undefined;
    if (ctx.tip.simConfig.variant === 'momentum-dash' && i > 0) {
      crystal = buildVoxelCrystal(0x5ce1e6);
      crystal.position.set(-width * 0.5 - 1.0, 1.5, 0);
      g.add(crystal);
    }

    const xPos = i === 0 ? -3.5 : -3.5 + i * 6.3;
    g.position.set(xPos, 2.0, 0);
    root.add(g);
    blocks.push({
      mesh: g,
      x: xPos,
      width,
      topY: 2.0,
      hasSpikeCeiling,
      crystal,
      cleared: i === 0,
    });
  }

  let hp = ctx.playerMaxHp;
  let progress = 0;
  let wave = 1;
  let elapsedSec = 0;
  let playerY = 2.02;
  let vy = 0;
  let isGrounded = true;
  let timeSinceLedge = 0;
  let jumpBuffer = 0;
  let dashCharges = 1;
  let dashTimer = 0;
  let finished = false;
  let statusLine = 'Wait for the ledge lip (coyote window) then Space to clear sky gaps!';

  runner.position.set(-4.5, 2.02, 0);
  const variant = ctx.tip.simConfig.variant;
  ctx.camera.position.set(0, 4.6, 11.4);
  ctx.camera.lookAt(0, 2.2, 0);

  return {
    getActionControls() {
      if (variant === 'momentum-dash') {
        return [
          { id: 'jump', label: 'Wave-Dash Jump', hotkey: 'Space', variant: 'primary' },
          { id: 'dash', label: 'Air Crystal Dash', hotkey: 'Shift / K', variant: 'emerald' },
        ];
      }
      return [
        { id: 'jump', label: 'Jump (Hold High / Tap Low)', hotkey: 'Space', variant: 'primary' },
        { id: 'short', label: 'Low Hop Cut', hotkey: 'S / Tap', variant: 'emerald' },
      ];
    },

    update(dt: number, input: SimInputFrame) {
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
          secondaryLabel: variant === 'momentum-dash' ? 'DASH' : 'COYOTE',
          secondaryValue: variant === 'momentum-dash' ? `${dashCharges}` : isGrounded ? 'GROUND' : `${Math.round(timeSinceLedge * 1000)}ms`,
          cameraLabel: ctx.tip.simConfig.cameraLabel ?? 'Side-Scroll 3D Course Cam',
        };
      }

      const waveScale =
        ctx.playMode === 'endless'
          ? computeEndlessWaveParams(wave, ctx.mode).speedMult
          : ctx.speedMult;

      elapsedSec += dt;
      if (ctx.playMode !== 'endless' && elapsedSec >= ctx.durationSec) {
        finished = true;
        ctx.onFinish(false, `Course timer ran out (${progress}/${ctx.goal}).`, { elapsedSec });
      }

      const scrollSpeed = (dashTimer > 0 ? 9.5 : 5.2) * waveScale;
      dashTimer = Math.max(0, dashTimer - dt);
      jumpBuffer = Math.max(0, jumpBuffer - dt);

      // Scroll sky islands right-to-left
      let onAnyBlock = false;
      let ceilingSpikeHit = false;
      for (const b of blocks) {
        b.x -= scrollSpeed * dt;
        if (b.x < -11.5) {
          const maxRight = Math.max(...blocks.map((o) => o.x));
          b.x = maxRight + 6.3;
          b.cleared = false;
          if (b.crystal) b.crystal.visible = true;
        }
        b.mesh.position.x = b.x;

        if (b.crystal && b.crystal.visible) {
          const worldCrystalX = b.x + b.crystal.position.x;
          if (Math.abs(worldCrystalX - runner.position.x) < 1.2 && Math.abs(playerY - 3.3) < 1.6) {
            b.crystal.visible = false;
            dashCharges = 1;
            progress += 1;
            ctx.burst(runner.position.x, playerY + 0.8, 0, 0x5ce1e6, 14);
            soundFx.playConfirm();
            statusLine = `Crystal refreshed air dash! (${progress}/${ctx.goal})`;
          }
        }

        const withinX = Math.abs(runner.position.x - b.x) <= b.width * 0.5 + 0.35;
        if (withinX) {
          if (playerY >= b.topY - 0.15 && playerY <= b.topY + 0.35 && vy <= 0) {
            onAnyBlock = true;
            playerY = b.topY;
            vy = 0;
            dashCharges = 1;
            if (!b.cleared) {
              b.cleared = true;
              progress += 1;
              soundFx.playConfirm();
              ctx.burst(runner.position.x, playerY + 0.2, 0, 0x5ce1e6, 10);
              statusLine = `Clean sky gap clear! (${progress}/${ctx.goal})`;
            }
          }
          if (b.hasSpikeCeiling && playerY > 3.25) {
            ceilingSpikeHit = true;
          }
        }
      }

      if (onAnyBlock) {
        isGrounded = true;
        timeSinceLedge = 0;
      } else {
        isGrounded = false;
        timeSinceLedge += dt;
      }

      if (input.justPressedKeys.has('Space') || input.actionTriggered === 'jump') {
        jumpBuffer = 0.12;
      }

      if (jumpBuffer > 0 && canTriggerPlatformerJump(isGrounded, timeSinceLedge, ctx.mode)) {
        vy = 9.4;
        isGrounded = false;
        jumpBuffer = 0;
        ctx.burst(runner.position.x, playerY, 0, 0xc084fc, 8);
        soundFx.playSelect();
      }

      // Variable jump cut (release Space early or press short-hop)
      if (
        (input.actionTriggered === 'short' ||
          input.justPressedKeys.has('KeyS') ||
          (!input.heldKeys.has('Space') && !input.actionTriggered && vy > 4.8)) &&
        vy > 3.2
      ) {
        vy *= 0.55;
      }

      // Air dash
      if (
        (input.justPressedKeys.has('KeyK') ||
          input.justPressedKeys.has('ShiftLeft') ||
          input.actionTriggered === 'dash') &&
        dashCharges > 0
      ) {
        dashCharges -= 1;
        dashTimer = 0.28;
        vy = Math.max(vy, 2.2);
        ctx.burst(runner.position.x, playerY + 0.7, 0, 0x5ce1e6, 14);
        soundFx.playConfirm();
        statusLine = 'Burst air dash engaged!';
      }

      vy -= 21.5 * dt;
      playerY += vy * dt;

      if (ceilingSpikeHit) {
        vy = -3.0;
        playerY = 2.6;
        hp = Math.max(0, hp - 1);
        ctx.addTrauma(0.5);
        soundFx.playError();
        statusLine = 'Hit overhead spike ceiling! Tap Space briefly for a low hop.';
      }

      // Respawn on safe block if falling into sky void
      if (playerY < -2.0) {
        hp = Math.max(0, hp - 1);
        playerY = 3.5;
        vy = 0;
        ctx.addTrauma(0.55);
        soundFx.playError();
        statusLine = 'Fell into void! Jump right at the outer edge (coyote grace).';
      }

      runner.position.y = playerY;
      runner.scale.set(
        THREE.MathUtils.damp(runner.scale.x, dashTimer > 0 ? 1.2 : 1.0, 10, dt),
        THREE.MathUtils.damp(runner.scale.y, vy > 2 ? 1.15 : 1.0, 10, dt),
        1,
      );

      if (hp <= 0) {
        finished = true;
        ctx.onFinish(false, `Course failed (${progress}/${ctx.goal} gaps cleared).`, {
          waveReached: wave,
          elapsedSec,
        });
      } else if (ctx.playMode === 'endless' && progress >= 4 * wave) {
        wave += 1;
        soundFx.playWaveUp();
        ctx.onWaveUp(wave);
        statusLine = `Endless Sky Speed ${wave} — Platform speed increased!`;
      } else if (ctx.playMode !== 'endless' && progress >= ctx.goal) {
        finished = true;
        ctx.onFinish(true, `Course cleared (${ctx.goal}) in ${elapsedSec.toFixed(1)}s`, {
          elapsedSec,
        });
      }

      ctx.camera.position.y = THREE.MathUtils.damp(ctx.camera.position.y, 3.9 + playerY * 0.35, 6, dt);
      ctx.camera.lookAt(0, 2.2, 0);

      return {
        hp,
        maxHp: ctx.playerMaxHp,
        progress,
        goal: ctx.playMode === 'endless' ? wave * 4 : ctx.goal,
        wave,
        timeLeft: ctx.playMode === 'endless' ? elapsedSec : Math.max(0, ctx.durationSec - elapsedSec),
        elapsedSec,
        statusLine,
        secondaryLabel: variant === 'momentum-dash' ? 'DASH' : 'COYOTE',
        secondaryValue:
          variant === 'momentum-dash'
            ? `${dashCharges} READY`
            : isGrounded
              ? 'GROUNDED'
              : `${Math.round(timeSinceLedge * 1000)}ms`,
        cameraLabel: ctx.tip.simConfig.cameraLabel ?? 'Side-Scroll 3D Course Cam',
      };
    },

    dispose() {
      disposeGroup(root, ctx.scene);
    },
  };
}
