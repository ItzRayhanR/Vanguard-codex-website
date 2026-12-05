import * as THREE from 'three';
import {
  computeEndlessWaveParams,
  computeFpsSpread,
  evaluateDodgeDirection,
  evaluateFpsShot,
  isTimingWindowHit,
} from '../../../utils/simulationRules';
import { soundFx } from '../../../utils/soundFx';
import { buildVoxelBoss, buildVoxelHero, buildVoxelSoldier } from '../voxelModels';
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
// 1. ACTION RPG SCENARIO (3rd-Person Chase / Boss Cam)
// ---------------------------------------------------------------------------
export function createActionRpgScenario(ctx: ScenarioContext): SimScenarioController {
  const root = new THREE.Group();
  ctx.scene.add(root);

  const hero = buildVoxelHero(0x0e7490, 0x5ce1e6);
  hero.position.set(-0.4, 0, 3.8);
  root.add(hero);

  const boss = buildVoxelBoss(0xff6b9c);
  boss.position.set(0, 0, -2.5);
  root.add(boss);

  // Voxel blade telegraph arc ring on floor
  const arcGeo = new THREE.RingGeometry(1.8, 7.2, 24, 1, -Math.PI * 0.45, Math.PI * 0.9);
  arcGeo.rotateX(-Math.PI / 2);
  const arcMat = new THREE.MeshBasicMaterial({
    color: 0xff6b9c,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const arcMesh = new THREE.Mesh(arcGeo, arcMat);
  arcMesh.position.set(0, 0.04, -2.5);
  root.add(arcMesh);

  let hp = ctx.playerMaxHp;
  let stamina = 100;
  let progress = 0;
  let wave = 1;
  let elapsedSec = 0;
  let bossCycle = 0;
  let swingActive = false;
  let swingResolved = false;
  let iframeTimer = 0;
  let dodgeCool = 0;
  let posture = 0;
  let postureDecay = 0;
  let dartTimer = 0;
  let finished = false;
  let statusLine = 'Read the boss shoulder and roll inward when the blade flashes!';

  const variant = ctx.tip.simConfig.variant;

  // Initial angled 3rd-person framing showing both hero and boss silhouettes clearly
  ctx.camera.position.set(2.2, 5.4, 10.4);
  ctx.camera.lookAt(0, 1.1, 0.4);

  return {
    getActionControls() {
      if (variant === 'dodge-inward') {
        return [
          { id: 'roll', label: 'Roll Inward', hotkey: 'Space', variant: 'primary' },
          { id: 'counter', label: 'Counter Strike', hotkey: 'J', variant: 'emerald' },
        ];
      }
      if (variant === 'stamina-floor') {
        return [
          { id: 'strike', label: 'Attack Strike', hotkey: 'J', variant: 'primary' },
          { id: 'guard', label: 'Toggle Guard', hotkey: 'Shift', variant: 'secondary' },
        ];
      }
      return [
        { id: 'heavy', label: 'Heavy Stagger', hotkey: 'K', variant: 'primary' },
        { id: 'dart', label: 'Quick Dart', hotkey: 'F', variant: 'emerald' },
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
          secondaryLabel: variant === 'stagger-reset' ? 'POSTURE' : 'STAMINA',
          secondaryValue: variant === 'stagger-reset' ? `${Math.round(posture)}%` : `${Math.round(stamina)}%`,
          cameraLabel: ctx.tip.simConfig.cameraLabel ?? '3rd-Person Chase Cam',
        };
      }

      const waveScale =
        ctx.playMode === 'endless'
          ? computeEndlessWaveParams(wave, ctx.mode).speedMult
          : ctx.speedMult;

      elapsedSec += dt;
      if (ctx.playMode !== 'endless' && elapsedSec >= ctx.durationSec) {
        finished = true;
        ctx.onFinish(false, `Time expired (${progress}/${ctx.goal}).`);
      }

      // Movement
      let moveX = 0;
      let moveZ = 0;
      if (input.heldKeys.has('KeyA') || input.heldKeys.has('ArrowLeft')) moveX -= 1;
      if (input.heldKeys.has('KeyD') || input.heldKeys.has('ArrowRight')) moveX += 1;
      if (input.heldKeys.has('KeyW') || input.heldKeys.has('ArrowUp')) moveZ -= 1;
      if (input.heldKeys.has('KeyS') || input.heldKeys.has('ArrowDown')) moveZ += 1;

      const moveSpeed = 5.4;
      if (moveX !== 0 || moveZ !== 0) {
        const len = Math.hypot(moveX, moveZ);
        hero.position.x = THREE.MathUtils.clamp(
          hero.position.x + (moveX / len) * moveSpeed * dt,
          -6.5,
          6.5,
        );
        hero.position.z = THREE.MathUtils.clamp(
          hero.position.z + (moveZ / len) * moveSpeed * dt,
          0.2,
          7.5,
        );
        hero.rotation.y = THREE.MathUtils.damp(
          hero.rotation.y,
          Math.atan2(-moveX, -moveZ),
          12,
          dt,
        );
      } else {
        hero.rotation.y = THREE.MathUtils.damp(hero.rotation.y, 0, 10, dt);
      }

      // Timers & regen
      iframeTimer = Math.max(0, iframeTimer - dt);
      dodgeCool = Math.max(0, dodgeCool - dt);
      dartTimer = Math.max(0, dartTimer - dt);

      const isGuarding =
        variant === 'stamina-floor' &&
        (input.heldKeys.has('ShiftLeft') ||
          input.heldKeys.has('ShiftRight') ||
          input.actionTriggered === 'guard');

      stamina = Math.min(100, stamina + (isGuarding ? 11 : 34) * dt);

      // Visual dodge jump/squash
      hero.position.y = iframeTimer > 0 ? Math.sin((iframeTimer / 0.38) * Math.PI) * 0.7 : 0;

      // Roll / Dodge action
      const rollPressed =
        input.justPressedKeys.has('Space') || input.actionTriggered === 'roll';
      if (rollPressed && dodgeCool <= 0 && stamina >= 18) {
        stamina = Math.max(0, stamina - 20);
        iframeTimer = 0.42 * ctx.windowMult;
        dodgeCool = 0.55;
        const dir = evaluateDodgeDirection(
          hero.position.x,
          hero.position.z,
          boss.position.x,
          boss.position.z,
          moveX,
          moveZ === 0 && moveX === 0 ? -1 : moveZ,
        );
        // Step hero inward toward flank if rolling
        hero.position.z = Math.max(0.2, hero.position.z - 1.6);
        hero.position.x = THREE.MathUtils.clamp(
          hero.position.x + (hero.position.x >= 0 ? -0.9 : 0.9),
          -5.5,
          5.5,
        );
        ctx.burst(hero.position.x, 0.8, hero.position.z, 0x5ce1e6, 10);
        soundFx.playSelect();

        if (swingActive && !swingResolved && dir !== 'backward') {
          swingResolved = true;
          progress += 1;
          statusLine = `Clean inward roll! Flank open (${progress}/${ctx.goal})`;
          ctx.burst(boss.position.x, 1.4, boss.position.z, 0xc084fc, 14);
          soundFx.playConfirm();
        } else if (dir === 'backward') {
          statusLine = 'Rolled backward along blade arc — push forward (W) next swing!';
        }
      }

      // Counter / Attack / Stagger actions
      const attackPressed =
        input.justPressedKeys.has('KeyJ') ||
        input.justPressedKeys.has('KeyK') ||
        input.actionTriggered === 'counter' ||
        input.actionTriggered === 'strike' ||
        input.actionTriggered === 'heavy';

      const dartPressed =
        input.justPressedKeys.has('KeyF') || input.actionTriggered === 'dart';

      if (dartPressed && dartTimer <= 0 && variant === 'stagger-reset') {
        dartTimer = 0.65;
        postureDecay = 0;
        posture = Math.min(100, posture + 12);
        ctx.burst(boss.position.x, 1.5, boss.position.z, 0x5ce1e6, 8);
        soundFx.playSelect();
        statusLine = 'Quick dart tagged the boss — posture decay reset!';
      }

      if (attackPressed) {
        if (variant === 'stamina-floor') {
          if (stamina < 22) {
            stamina = 0;
            hp = Math.max(0, hp - 1);
            ctx.addTrauma(0.5);
            soundFx.playError();
            statusLine = 'Exhausted to 0% stamina! Keep >=20% reserve for emergencies.';
          } else {
            stamina -= 24;
            progress += 1;
            ctx.burst(boss.position.x, 1.3, boss.position.z, 0x5ce1e6, 12);
            ctx.triggerHitstop(0.04);
            soundFx.playConfirm();
            statusLine = `Disciplined strike with stamina reserve (${progress}/${ctx.goal})!`;
          }
        } else if (variant === 'stagger-reset') {
          const dist = hero.position.distanceTo(boss.position);
          if (dist <= 4.8) {
            postureDecay = 0;
            posture = Math.min(100, posture + 26);
            ctx.burst(boss.position.x, 1.4, boss.position.z, 0xff6b9c, 12);
            ctx.triggerHitstop(0.045);
            soundFx.playConfirm();
            statusLine = `Heavy stagger blow! Boss posture at ${Math.round(posture)}%`;
            progress = Math.round(posture);
          } else {
            statusLine = 'Too far for Heavy! Walk closer (W) or toss Quick Dart (F).';
          }
        } else if (swingResolved) {
          progress += 1;
          ctx.burst(boss.position.x, 1.5, boss.position.z, 0x5ce1e6, 14);
          ctx.triggerHitstop(0.04);
          soundFx.playConfirm();
          statusLine = `Flank counter hit! (${progress}/${ctx.goal})`;
        }
      }

      // Boss animation & sweep cycle
      bossCycle += dt * waveScale;
      const cycleDuration = 3.2;
      const tInCycle = bossCycle % cycleDuration;

      // Boss leaps away occasionally in stagger-reset
      if (variant === 'stagger-reset') {
        postureDecay += dt * waveScale;
        if (postureDecay > 4.6 * ctx.windowMult) {
          posture = Math.max(0, posture - 28 * dt);
          progress = Math.round(posture);
          statusLine = 'Posture decaying! Toss Dart (F) or strike immediately!';
        }
        const leapWave = Math.sin(elapsedSec * 1.15);
        boss.position.z = leapWave > 0.55 ? -6.0 : -2.5;
      }

      const windupStart = 0.9;
      const strikeStart = 1.9;
      const strikeEnd = 2.45;
      const armPivot = boss.userData.armPivot as THREE.Group | undefined;

      if (tInCycle < windupStart) {
        swingActive = false;
        swingResolved = false;
        arcMat.opacity = 0;
        if (armPivot) armPivot.rotation.y = THREE.MathUtils.damp(armPivot.rotation.y, 0.4, 8, dt);
      } else if (tInCycle < strikeStart) {
        swingActive = true;
        arcMat.color.setHex(0xc084fc);
        arcMat.opacity = 0.25 + ((tInCycle - windupStart) / (strikeStart - windupStart)) * 0.3;
        arcMesh.position.z = boss.position.z;
        if (armPivot) armPivot.rotation.y = THREE.MathUtils.damp(armPivot.rotation.y, -1.35, 10, dt);
      } else if (tInCycle < strikeEnd) {
        arcMat.color.setHex(0xff6b9c);
        arcMat.opacity = 0.72;
        if (armPivot) armPivot.rotation.y = THREE.MathUtils.damp(armPivot.rotation.y, 1.45, 22, dt);

        // Check player overlap
        const dist = hero.position.distanceTo(boss.position);
        if (!swingResolved && dist < 7.1) {
          if (iframeTimer > 0) {
            swingResolved = true;
            progress += 1;
            ctx.burst(hero.position.x, 1.0, hero.position.z, 0x5ce1e6, 14);
            soundFx.playConfirm();
            statusLine = `I-frame evade! (${progress}/${ctx.goal})`;
          } else if (isGuarding && stamina >= 25) {
            swingResolved = true;
            stamina -= 25;
            progress += 1;
            soundFx.playSelect();
            statusLine = 'Blocked sweep cleanly — drop Shift to recover stamina!';
          } else {
            swingResolved = true;
            hp = Math.max(0, hp - 1);
            ctx.addTrauma(0.65);
            ctx.triggerHitstop(0.05);
            ctx.burst(hero.position.x, 1.0, hero.position.z, 0xfb7185, 16);
            soundFx.playError();
            statusLine = 'Caught by wide blade arc! Roll inward (W + Space) at flash.';
          }
        }
      } else {
        swingActive = false;
        arcMat.opacity = 0;
        if (armPivot) armPivot.rotation.y = THREE.MathUtils.damp(armPivot.rotation.y, 0.2, 6, dt);
      }

      // Check defeat / victory / endless wave-up
      if (hp <= 0) {
        finished = true;
        ctx.onFinish(
          false,
          ctx.playMode === 'endless'
            ? `Fell on Wave ${wave} (${progress} actions).`
            : `Defeated (${progress}/${ctx.goal}).`,
          { waveReached: wave, elapsedSec },
        );
      } else if (ctx.playMode === 'endless' && progress >= 3 * wave) {
        wave += 1;
        soundFx.playWaveUp();
        ctx.onWaveUp(wave);
        ctx.burst(hero.position.x, 1.5, hero.position.z, 0x5ce1e6, 20);
        statusLine = `Endless Wave ${wave} — Boss blade speed escalated!`;
      } else if (ctx.playMode !== 'endless' && progress >= ctx.goal) {
        finished = true;
        ctx.onFinish(true, `Cleared ${ctx.goal} in ${elapsedSec.toFixed(1)}s`, {
          elapsedSec,
        });
      }

      // Smooth 3rd-Person Chase Camera
      const desiredCamX = hero.position.x * 0.55;
      const desiredCamZ = hero.position.z + 6.8;
      ctx.camera.position.x = THREE.MathUtils.damp(ctx.camera.position.x, desiredCamX, 7, dt);
      ctx.camera.position.y = THREE.MathUtils.damp(ctx.camera.position.y, 5.8, 7, dt);
      ctx.camera.position.z = THREE.MathUtils.damp(ctx.camera.position.z, desiredCamZ, 7, dt);
      ctx.camera.lookAt(boss.position.x * 0.4, 1.3, boss.position.z * 0.6);

      return {
        hp,
        maxHp: ctx.playerMaxHp,
        progress,
        goal: ctx.playMode === 'endless' ? wave * 3 : ctx.goal,
        wave,
        timeLeft: ctx.playMode === 'endless' ? elapsedSec : Math.max(0, ctx.durationSec - elapsedSec),
        elapsedSec,
        statusLine,
        secondaryLabel: variant === 'stagger-reset' ? 'POSTURE' : 'STAMINA',
        secondaryValue:
          variant === 'stagger-reset' ? `${Math.round(posture)}%` : `${Math.round(stamina)}%`,
        cameraLabel: ctx.tip.simConfig.cameraLabel ?? '3rd-Person Chase Cam',
      };
    },

    dispose() {
      disposeGroup(root, ctx.scene);
    },
  };
}

// ---------------------------------------------------------------------------
// 2. TACTICAL FPS SCENARIO (1st-Person Sightline Cam)
// ---------------------------------------------------------------------------
export function createTacticalFpsScenario(ctx: ScenarioContext): SimScenarioController {
  const root = new THREE.Group();
  ctx.scene.add(root);

  // Voxel Tactical Corridor Walls & Head-Line Architectural Trim
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x231a52, roughness: 0.78 });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x5ce1e6,
    emissive: 0x5ce1e6,
    emissiveIntensity: 0.35,
    roughness: 0.3,
  });

  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(1.5, 4.2, 22), wallMat);
  leftWall.position.set(-7.5, 2.1, -4);
  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(1.5, 4.2, 22), wallMat);
  rightWall.position.set(7.5, 2.1, -4);

  // Head-height architectural stripe along corridor walls (y = 1.72 matches target head!)
  const leftLine = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, 21), trimMat);
  leftLine.position.set(-6.7, 1.72, -4);
  const rightLine = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, 21), trimMat);
  rightLine.position.set(6.7, 1.72, -4);

  // Central Cover Pillar Box
  const coverBox = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.2, 1.4), wallMat);
  coverBox.position.set(-2.3, 1.1, -2.2);
  coverBox.castShadow = true;

  root.add(leftWall, rightWall, leftLine, rightLine, coverBox);

  const enemy = buildVoxelSoldier(true);
  enemy.position.set(0.8, 0, -5.4);
  root.add(enemy);

  let hp = ctx.playerMaxHp;
  let progress = 0;
  let wave = 1;
  let elapsedSec = 0;
  let playerX = 0.6;
  let playerZ = 4.2;
  let vx = 0;
  let yaw = 0;
  let pitch = 0;
  let targetBaseX = 0.8;
  let peekTimer = 0;
  let shotFlash = 0;
  let finished = false;
  let statusLine = 'Anchor crosshair on the cyan head-level trim and fire when stopped!';

  const variant = ctx.tip.simConfig.variant;
  const enemyHitTargets = [enemy.userData.head as THREE.Object3D, enemy.userData.torso as THREE.Object3D];

  // Initial 1st-person sightline framing at eye level (y=1.72)
  ctx.camera.position.set(playerX, 1.72, playerZ);
  ctx.camera.lookAt(0.6, 1.65, -5.4);

  return {
    getActionControls() {
      return [
        { id: 'fire', label: 'Fire Precision Shot', hotkey: 'Click / F', variant: 'primary' },
        { id: 'stop', label: 'Counter-Strafe Brake', hotkey: 'A / D', variant: 'emerald' },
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
          secondaryLabel: 'VEL / SPREAD',
          secondaryValue: '0',
          cameraLabel: ctx.tip.simConfig.cameraLabel ?? '1st-Person Sightline',
        };
      }

      const waveScale =
        ctx.playMode === 'endless'
          ? computeEndlessWaveParams(wave, ctx.mode).speedMult
          : ctx.speedMult;

      elapsedSec += dt;
      if (ctx.playMode !== 'endless' && elapsedSec >= ctx.durationSec) {
        finished = true;
        ctx.onFinish(false, `Time expired (${progress}/${ctx.goal} headshots).`, { elapsedSec });
      }

      // Lateral Counter-Strafe Physics
      let dirX = 0;
      if (input.heldKeys.has('KeyA') || input.heldKeys.has('ArrowLeft')) dirX -= 1;
      if (input.heldKeys.has('KeyD') || input.heldKeys.has('ArrowRight')) dirX += 1;

      if (dirX !== 0) {
        const opposing = Math.sign(dirX) !== Math.sign(vx) && Math.abs(vx) > 20;
        const accel = opposing ? 1150 : 620;
        vx = THREE.MathUtils.clamp(vx + dirX * accel * dt, -220, 220);
      } else {
        vx *= Math.exp(-7.5 * dt);
        if (Math.abs(vx) < 6) vx = 0;
      }

      if (input.actionTriggered === 'stop') {
        vx = 0;
      }

      playerX = THREE.MathUtils.clamp(playerX + (vx / 52) * dt, -5.2, 5.2);

      // Distance-to-cover W/S adjustment
      if (input.heldKeys.has('KeyW') || input.heldKeys.has('ArrowUp')) {
        playerZ = Math.max(0.5, playerZ - 4.2 * dt);
      }
      if (input.heldKeys.has('KeyS') || input.heldKeys.has('ArrowDown')) {
        playerZ = Math.min(7.5, playerZ + 4.2 * dt);
      }

      // Aim look from pointer NDC
      const targetYaw = -input.pointerNdcX * 0.42;
      const targetPitch = input.pointerNdcY * 0.25;
      yaw = THREE.MathUtils.damp(yaw, targetYaw, 14, dt);
      pitch = THREE.MathUtils.damp(pitch, targetPitch, 14, dt);

      shotFlash = Math.max(0, shotFlash - dt);
      ctx.camera.position.set(playerX, 1.72, playerZ);
      ctx.camera.rotation.set(pitch + shotFlash * 0.04, yaw, 0, 'YXZ');

      // Enemy peeks cleanly around corridor angles
      peekTimer += dt * waveScale;
      enemy.position.x = targetBaseX + Math.sin(peekTimer * 1.45) * 1.65;

      // Enemy return fire if player stands exposed too close to cover in angle-geometry
      if (variant === 'angle-geometry' && playerZ < 2.2 && peekTimer % 3.2 < dt * waveScale) {
        hp = Math.max(0, hp - 1);
        ctx.addTrauma(0.5);
        soundFx.playError();
        statusLine = 'Too close to cover! Hold S to step back for angle lead!';
      }

      const spread = computeFpsSpread(Math.abs(vx), ctx.mode);
      const isZeroVel = spread === 0;

      // Fire handling (click or F/Space)
      const fired =
        input.pointerClicked ||
        input.justPressedKeys.has('KeyF') ||
        input.justPressedKeys.has('Space') ||
        input.actionTriggered === 'fire';

      if (fired) {
        shotFlash = 0.25;
        // Raycast from center crosshair (0,0) in 1st-person OR pointer ray
        raycaster.setFromCamera(
          input.pointerClicked
            ? new THREE.Vector2(input.pointerNdcX, input.pointerNdcY)
            : new THREE.Vector2(0, 0),
          ctx.camera,
        );
        const hits = raycaster.intersectObjects(enemyHitTargets, false);
        const headObj = enemy.userData.head;

        // Also map against pure evaluation helper for spread penalty
        const pseudoEval = evaluateFpsShot(
          200,
          hits[0]?.object === headObj ? 112 : 138,
          200,
          112,
          spread,
          ctx.mode,
        );

        if (hits.length > 0 && pseudoEval === 'headshot') {
          progress += 1;
          ctx.burst(enemy.position.x, 1.72, enemy.position.z, 0x5ce1e6, 16);
          ctx.triggerHitstop(0.035);
          soundFx.playConfirm();
          targetBaseX = (Math.random() - 0.5) * 6.0;
          statusLine = `Crisp 1-tap headshot! (${progress}/${ctx.goal})`;
        } else if (hits.length > 0 && pseudoEval === 'body') {
          statusLine = 'Body hit — raise aim to cyan head trim line!';
          ctx.burst(enemy.position.x, 1.1, enemy.position.z, 0xff6b9c, 6);
          soundFx.playSelect();
        } else if (spread > 5) {
          soundFx.playError();
          statusLine = 'Moving spread too high! Counter-strafe to 0 velocity first.';
        } else {
          soundFx.playError();
          statusLine = 'Shot missed — track enemy head on the cyan trim line.';
        }
      }

      if (hp <= 0) {
        finished = true;
        ctx.onFinish(false, `Eliminated (${progress} headshots).`, {
          waveReached: wave,
          elapsedSec,
        });
      } else if (ctx.playMode === 'endless' && progress >= 4 * wave) {
        wave += 1;
        soundFx.playWaveUp();
        ctx.onWaveUp(wave);
        statusLine = `Endless Wave ${wave} — Target strafe speed increased!`;
      } else if (ctx.playMode !== 'endless' && progress >= ctx.goal) {
        finished = true;
        ctx.onFinish(true, `${ctx.goal} headshots in ${elapsedSec.toFixed(1)}s`, { elapsedSec });
      }

      return {
        hp,
        maxHp: ctx.playerMaxHp,
        progress,
        goal: ctx.playMode === 'endless' ? wave * 4 : ctx.goal,
        wave,
        timeLeft: ctx.playMode === 'endless' ? elapsedSec : Math.max(0, ctx.durationSec - elapsedSec),
        elapsedSec,
        statusLine,
        secondaryLabel: 'SPREAD',
        secondaryValue: isZeroVel ? '0px (LOCKED)' : `${spread}px`,
        cameraLabel: ctx.tip.simConfig.cameraLabel ?? '1st-Person Sightline',
        crosshairInfo: {
          xPct: 50 + input.pointerNdcX * 42,
          yPct: 50 - input.pointerNdcY * 40,
          spreadPx: spread,
          isZeroVel,
        },
      };
    },

    dispose() {
      ctx.camera.rotation.set(0, 0, 0);
      disposeGroup(root, ctx.scene);
    },
  };
}

// ---------------------------------------------------------------------------
// 3. FIGHTING SCENARIO (2.5D Dojo Stage Cam)
// ---------------------------------------------------------------------------
export function createFightingScenario(ctx: ScenarioContext): SimScenarioController {
  const root = new THREE.Group();
  ctx.scene.add(root);

  // Voxel Dojo Tatami Stage Platform
  const stage = new THREE.Mesh(
    new THREE.BoxGeometry(13, 0.5, 5.5),
    new THREE.MeshStandardMaterial({ color: 0x1d1645, roughness: 0.75 }),
  );
  stage.position.set(0, -0.25, 0);
  stage.receiveShadow = true;
  root.add(stage);

  const p1 = buildVoxelHero(0x0e7490, 0x5ce1e6);
  p1.position.set(-2.2, 0, 0);
  p1.rotation.y = -Math.PI / 2;
  root.add(p1);

  const p2 = buildVoxelBoss(0xff6b9c);
  p2.scale.setScalar(0.75);
  p2.position.set(2.2, 0, 0);
  p2.rotation.y = Math.PI / 2;
  root.add(p2);

  // Timing Flash Indicator Block floating above fighters
  const sigilMat = new THREE.MeshBasicMaterial({ color: 0x231a52 });
  const sigil = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.1, 0.3), sigilMat);
  sigil.position.set(0, 3.2, 0);
  root.add(sigil);

  let hp = ctx.playerMaxHp;
  let progress = 0;
  let wave = 1;
  let elapsedSec = 0;
  let cycleMs = 0;
  let hitState: 'hit' | 'block' | 'throw' | 'strike' = 'hit';
  let chainStep = 0;
  let roundResolved = false;
  let zoomBoost = 0;
  let finished = false;
  let statusLine = 'Start light string (J), read cyan Hit vs pink Block, then confirm!';

  const variant = ctx.tip.simConfig.variant;
  ctx.camera.position.set(0, 3.6, 10.2);
  ctx.camera.lookAt(0, 1.4, 0);

  return {
    getActionControls() {
      if (variant === 'hit-confirm') {
        return [
          { id: 'light', label: 'Light Poke', hotkey: 'J', variant: 'primary' },
          { id: 'special', label: 'Special Cancel', hotkey: 'L', variant: 'emerald' },
          { id: 'guard', label: 'Safe Stop', hotkey: 'S', variant: 'secondary' },
        ];
      }
      if (variant === 'frame-trap') {
        return [
          { id: 'setup', label: '+2 Setup', hotkey: 'J', variant: 'primary' },
          { id: 'medium', label: 'Medium Trap', hotkey: 'K', variant: 'emerald' },
        ];
      }
      return [
        { id: 'crouch', label: 'Crouch Guard', hotkey: 'S', variant: 'secondary' },
        { id: 'tech', label: 'Delay Throw Tech', hotkey: 'L', variant: 'emerald' },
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
          secondaryLabel: 'STATE',
          secondaryValue: hitState.toUpperCase(),
          cameraLabel: ctx.tip.simConfig.cameraLabel ?? '2.5D Dojo Stage Cam',
        };
      }

      const waveScale =
        ctx.playMode === 'endless'
          ? computeEndlessWaveParams(wave, ctx.mode).speedMult
          : ctx.speedMult;

      elapsedSec += dt;
      if (ctx.playMode !== 'endless' && elapsedSec >= ctx.durationSec) {
        finished = true;
        ctx.onFinish(false, `Round timer expired (${progress}/${ctx.goal}).`, { elapsedSec });
      }

      cycleMs += dt * 1000 * waveScale;
      const roundPeriod = 2400;
      if (cycleMs >= roundPeriod) {
        cycleMs %= roundPeriod;
        roundResolved = false;
        chainStep = 0;
        hitState =
          variant === 'delay-tech'
            ? Math.random() > 0.45
              ? 'throw'
              : 'strike'
            : Math.random() > 0.4
              ? 'hit'
              : 'block';
      }

      // Sigil pulse during timing window (750ms - 1450ms)
      const inWindow = isTimingWindowHit(cycleMs, 720, 1450, ctx.mode);
      sigil.rotation.y += dt * 2.5;
      if (inWindow && !roundResolved) {
        sigilMat.color.setHex(
          hitState === 'hit' || hitState === 'throw' ? 0x5ce1e6 : 0xff6b9c,
        );
      } else {
        sigilMat.color.setHex(0x231a52);
      }

      const lightHit = input.justPressedKeys.has('KeyJ') || input.actionTriggered === 'light' || input.actionTriggered === 'setup';
      const mediumHit = input.justPressedKeys.has('KeyK') || input.actionTriggered === 'medium';
      const specialHit = input.justPressedKeys.has('KeyL') || input.actionTriggered === 'special' || input.actionTriggered === 'tech';
      const guardHold = input.heldKeys.has('KeyS') || input.justPressedKeys.has('KeyS') || input.actionTriggered === 'guard' || input.actionTriggered === 'crouch';

      if (variant === 'hit-confirm' && !roundResolved) {
        if (lightHit) {
          chainStep = Math.min(2, chainStep + 1);
          p1.position.x = -0.8;
          ctx.burst(0.5, 1.3, 0, hitState === 'hit' ? 0x5ce1e6 : 0xc084fc, 8);
          soundFx.playSelect();
          statusLine = hitState === 'hit' ? 'CLEAN HIT! Cancel with Special [L]!' : 'BLOCKED! Hold Safe Stop [S]!';
        } else if (specialHit) {
          roundResolved = true;
          if (hitState === 'hit' && chainStep >= 1) {
            progress += 1;
            zoomBoost = 1.4;
            ctx.burst(1.5, 1.5, 0, 0x5ce1e6, 18);
            ctx.triggerHitstop(0.05);
            soundFx.playConfirm();
            statusLine = `Special converted! (${progress}/${ctx.goal})`;
          } else {
            hp = Math.max(0, hp - 1);
            ctx.addTrauma(0.5);
            soundFx.playError();
            statusLine = 'Punished on block! Stop safely on Pink guard spark.';
          }
        } else if (guardHold && chainStep >= 1) {
          roundResolved = true;
          if (hitState === 'block') {
            progress += 1;
            soundFx.playConfirm();
            statusLine = `Safe check! Stayed -2f neutral (${progress}/${ctx.goal}).`;
          } else {
            statusLine = 'Enemy was hit — press L to cash out next time!';
          }
        }
      } else if (variant === 'frame-trap' && !roundResolved) {
        if (lightHit) {
          chainStep = 1;
          p1.position.x = -0.9;
          soundFx.playSelect();
          statusLine = 'At +2f advantage! Wait for Cyan sigil gap then press [K]!';
        } else if (mediumHit) {
          roundResolved = true;
          if (chainStep >= 1 && inWindow) {
            progress += 1;
            zoomBoost = 1.5;
            ctx.burst(1.4, 1.5, 0, 0x5ce1e6, 20);
            ctx.triggerHitstop(0.055);
            soundFx.playConfirm();
            statusLine = `COUNTER-HIT TRAP! Caught 4f jab (${progress}/${ctx.goal})`;
          } else {
            hp = Math.max(0, hp - 1);
            ctx.addTrauma(0.45);
            soundFx.playError();
            statusLine = 'Missed gap timing! Setup [J], pause briefly, then [K] on Cyan.';
          }
        }
      } else if (variant === 'delay-tech' && !roundResolved) {
        if (specialHit) {
          roundResolved = true;
          if (hitState === 'throw' && inWindow) {
            progress += 1;
            zoomBoost = 1.2;
            ctx.burst(0, 1.4, 0, 0x5ce1e6, 16);
            soundFx.playConfirm();
            statusLine = `Delayed throw tech broke grab! (${progress}/${ctx.goal})`;
          } else if (hitState === 'strike' && guardHold) {
            progress += 1;
            soundFx.playConfirm();
            statusLine = `Crouch-block beat meaty strike! (${progress}/${ctx.goal})`;
          } else {
            hp = Math.max(0, hp - 1);
            ctx.addTrauma(0.5);
            soundFx.playError();
            statusLine = 'Hit on wakeup! Hold [S] crouch-guard then tap [L] on Cyan beat.';
          }
        }
      }

      p1.position.x = THREE.MathUtils.damp(p1.position.x, -2.0, 6, dt);
      zoomBoost = THREE.MathUtils.damp(zoomBoost, 0, 5, dt);

      if (hp <= 0) {
        finished = true;
        ctx.onFinish(false, `KO on Dojo Stage (${progress} confirms).`, {
          waveReached: wave,
          elapsedSec,
        });
      } else if (ctx.playMode === 'endless' && progress >= 3 * wave) {
        wave += 1;
        soundFx.playWaveUp();
        ctx.onWaveUp(wave);
        statusLine = `Endless Wave ${wave} — Mixup speed accelerated!`;
      } else if (ctx.playMode !== 'endless' && progress >= ctx.goal) {
        finished = true;
        ctx.onFinish(true, `${ctx.goal} Dojo confirms in ${elapsedSec.toFixed(1)}s`, {
          elapsedSec,
        });
      }

      ctx.camera.position.z = THREE.MathUtils.damp(ctx.camera.position.z, 10.2 - zoomBoost, 8, dt);
      ctx.camera.lookAt(0, 1.4, 0);

      return {
        hp,
        maxHp: ctx.playerMaxHp,
        progress,
        goal: ctx.playMode === 'endless' ? wave * 3 : ctx.goal,
        wave,
        timeLeft: ctx.playMode === 'endless' ? elapsedSec : Math.max(0, ctx.durationSec - elapsedSec),
        elapsedSec,
        statusLine,
        secondaryLabel: 'MIXUP',
        secondaryValue: hitState.toUpperCase(),
        cameraLabel: ctx.tip.simConfig.cameraLabel ?? '2.5D Dojo Stage Cam',
      };
    },

    dispose() {
      disposeGroup(root, ctx.scene);
    },
  };
}
