import * as THREE from 'three';

const _tempMatrix = new THREE.Matrix4();
const _tempColor = new THREE.Color();

export function createVoxelFloorTexture(accentHex = '#5CE1E6'): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#0D0824';
    ctx.fillRect(0, 0, size, size);

    const cell = 64;
    for (let gx = 0; gx < 4; gx += 1) {
      for (let gy = 0; gy < 4; gy += 1) {
        const alt = (gx + gy) % 2 === 0;
        ctx.fillStyle = alt ? '#130D33' : '#191142';
        ctx.fillRect(gx * cell + 2, gy * cell + 2, cell - 4, cell - 4);
        ctx.strokeStyle = 'rgba(192, 132, 252, 0.22)';
        ctx.lineWidth = 2;
        ctx.strokeRect(gx * cell + 2, gy * cell + 2, cell - 4, cell - 4);
      }
    }

    ctx.fillStyle = accentHex;
    ctx.globalAlpha = 0.22;
    ctx.fillRect(0, 0, 6, 6);
    ctx.fillRect(size - 6, size - 6, 6, 6);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.NearestFilter;
  return tex;
}

export function createContactShadow(radius = 0.75): THREE.Mesh {
  const geo = new THREE.CircleGeometry(radius, 16);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    color: 0x03010a,
    transparent: true,
    opacity: 0.45,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = 0.015;
  return mesh;
}

// 8-part composite voxel hero grounded at bottom-center (y = 0)
export function buildVoxelHero(armorHex = 0x0e7490, trimHex = 0x5ce1e6): THREE.Group {
  const group = new THREE.Group();

  const armorMat = new THREE.MeshStandardMaterial({
    color: armorHex,
    roughness: 0.62,
    metalness: 0.18,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: trimHex,
    emissive: trimHex,
    emissiveIntensity: 0.35,
    roughness: 0.22,
    metalness: 0.65,
  });
  const darkMat = new THREE.MeshStandardMaterial({
    color: 0x1e1646,
    roughness: 0.85,
    metalness: 0.1,
  });

  // 1-2: Left & Right Boots
  const bootGeo = new THREE.BoxGeometry(0.28, 0.36, 0.32);
  const leftBoot = new THREE.Mesh(bootGeo, darkMat);
  leftBoot.position.set(-0.2, 0.18, 0);
  const rightBoot = new THREE.Mesh(bootGeo, darkMat);
  rightBoot.position.set(0.2, 0.18, 0);
  group.add(leftBoot, rightBoot);

  // 3: Primary Torso
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.82, 0.46), armorMat);
  torso.position.set(0, 0.77, 0);
  torso.castShadow = true;
  group.add(torso);

  // 4-5: Shoulder Pauldrons
  const pauldronGeo = new THREE.BoxGeometry(0.26, 0.28, 0.5);
  const leftPauldron = new THREE.Mesh(pauldronGeo, trimMat);
  leftPauldron.position.set(-0.5, 1.04, 0);
  const rightPauldron = new THREE.Mesh(pauldronGeo, trimMat);
  rightPauldron.position.set(0.5, 1.04, 0);
  group.add(leftPauldron, rightPauldron);

  // 6: Head Cube
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.54, 0.54), armorMat);
  head.position.set(0, 1.48, 0);
  head.castShadow = true;
  group.add(head);

  // 7: Glowing Visor
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.16, 0.08), trimMat);
  visor.position.set(0, 1.5, -0.27);
  group.add(visor);

  // 8: Energy Blade / Pack
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.86, 0.16), trimMat);
  blade.position.set(0.54, 0.92, -0.22);
  blade.rotation.x = -0.35;
  group.add(blade);

  const shadow = createContactShadow(0.68);
  group.add(shadow);
  group.userData = { torso, leftBoot, rightBoot, blade, visor };
  return group;
}

// 8-part composite voxel boss grounded at y = 0
export function buildVoxelBoss(accentHex = 0xff6b9c): THREE.Group {
  const group = new THREE.Group();

  const hullMat = new THREE.MeshStandardMaterial({
    color: 0x261856,
    roughness: 0.72,
    metalness: 0.22,
  });
  const glowMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    emissive: accentHex,
    emissiveIntensity: 0.55,
    roughness: 0.2,
    metalness: 0.7,
  });
  const goldTrimMat = new THREE.MeshStandardMaterial({
    color: 0xc084fc,
    roughness: 0.3,
    metalness: 0.65,
  });

  // 1: Lower Pillar Legs
  const legs = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.75, 0.85), hullMat);
  legs.position.set(0, 0.375, 0);
  group.add(legs);

  // 2: Heavy Chest
  const chest = new THREE.Mesh(new THREE.BoxGeometry(1.48, 1.25, 0.96), hullMat);
  chest.position.set(0, 1.38, 0);
  chest.castShadow = true;
  group.add(chest);

  // 3: Chest Core Crystal
  const core = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.45, 0.2), glowMat);
  core.position.set(0, 1.42, 0.46);
  group.add(core);

  // 4: Head + Horns
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.72, 0.72), hullMat);
  head.position.set(0, 2.38, 0);
  group.add(head);

  // 5-6: Twin Crown Horns
  const hornGeo = new THREE.BoxGeometry(0.18, 0.48, 0.18);
  const leftHorn = new THREE.Mesh(hornGeo, goldTrimMat);
  leftHorn.position.set(-0.38, 2.86, 0);
  const rightHorn = new THREE.Mesh(hornGeo, goldTrimMat);
  rightHorn.position.set(0.38, 2.86, 0);
  group.add(leftHorn, rightHorn);

  // 7: Glowing Eyes
  const eyes = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.14, 0.08), glowMat);
  eyes.position.set(0, 2.4, 0.36);
  group.add(eyes);

  // 8: Pivoted Weapon Arm + Greatsword
  const armPivot = new THREE.Group();
  armPivot.position.set(-0.95, 1.65, 0);
  const armBlock = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.8, 0.42), goldTrimMat);
  armBlock.position.set(0, -0.35, 0.2);
  const sword = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 2.7), glowMat);
  sword.position.set(0, -0.55, 1.45);
  armPivot.add(armBlock, sword);
  group.add(armPivot);

  group.add(createContactShadow(1.25));
  group.userData = { armPivot, core, eyes, chest };
  return group;
}

// 6-part voxel tactical soldier for FPS & Battle Royale
export function buildVoxelSoldier(isEnemy = true): THREE.Group {
  const group = new THREE.Group();
  const baseColor = isEnemy ? 0x9f1239 : 0x0e7490;
  const accentColor = isEnemy ? 0xff6b9c : 0x5ce1e6;

  const bodyMat = new THREE.MeshStandardMaterial({
    color: baseColor,
    roughness: 0.7,
    metalness: 0.15,
  });
  const visorMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    emissive: accentColor,
    emissiveIntensity: 0.5,
    roughness: 0.2,
    metalness: 0.7,
  });
  const gearMat = new THREE.MeshStandardMaterial({
    color: 0x1e1b4b,
    roughness: 0.5,
    metalness: 0.5,
  });

  // 1: Legs
  const legs = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.72, 0.36), gearMat);
  legs.position.set(0, 0.36, 0);
  // 2: Torso
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.74, 0.42), bodyMat);
  torso.position.set(0, 1.09, 0);
  torso.castShadow = true;
  // 3: Head (hitbox target!)
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.46, 0.46), bodyMat);
  head.position.set(0, 1.72, 0);
  head.castShadow = true;
  // 4: Visor
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.14, 0.08), visorMat);
  visor.position.set(0, 1.74, 0.23);
  // 5: Helmet Rim
  const helmet = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.14, 0.52), gearMat);
  helmet.position.set(0, 1.98, 0);
  // 6: Voxel Carbine
  const rifle = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.18, 0.85), gearMat);
  rifle.position.set(0.38, 1.15, 0.32);

  group.add(legs, torso, head, visor, helmet, rifle, createContactShadow(0.58));
  group.userData = { head, torso, visor };
  return group;
}

// 5-part voxel unit for MOBA & RTS
export function buildVoxelUnit(
  role: 'caster' | 'melee' | 'turret' | 'harvester' | 'scout',
  isFriendly: boolean,
): THREE.Group {
  const group = new THREE.Group();
  const primary = isFriendly ? 0x0e7490 : 0xbe123c;
  const glow = isFriendly ? 0x5ce1e6 : 0xff6b9c;

  const baseMat = new THREE.MeshStandardMaterial({
    color: primary,
    roughness: 0.68,
    metalness: 0.2,
  });
  const glowMat = new THREE.MeshStandardMaterial({
    color: glow,
    emissive: glow,
    emissiveIntensity: 0.55,
    roughness: 0.2,
    metalness: 0.7,
  });
  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0x261d56,
    roughness: 0.82,
    metalness: 0.15,
  });

  if (role === 'turret') {
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.45, 1.4), stoneMat);
    plinth.position.y = 0.225;
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.9, 0.9), baseMat);
    shaft.position.y = 1.4;
    shaft.castShadow = true;
    const crown = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.35, 1.15), stoneMat);
    crown.position.y = 2.45;
    const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), glowMat);
    orb.position.y = 3.15;
    group.add(plinth, shaft, crown, orb, createContactShadow(1.0));
    group.userData = { orb };
    return group;
  }

  if (role === 'scout') {
    const hull = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.22, 0.85), baseMat);
    hull.position.y = 1.1;
    const leftWing = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.08, 0.35), stoneMat);
    leftWing.position.set(-0.5, 1.1, 0.05);
    const rightWing = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.08, 0.35), stoneMat);
    rightWing.position.set(0.5, 1.1, 0.05);
    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.24), glowMat);
    eye.position.set(0, 1.24, -0.15);
    group.add(hull, leftWing, rightWing, eye, createContactShadow(0.55));
    return group;
  }

  const base = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.52, 0.58), baseMat);
  base.position.y = 0.26;
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.48, 0.48), stoneMat);
  body.position.y = 0.72;
  const crest = new THREE.Mesh(
    new THREE.BoxGeometry(role === 'caster' ? 0.62 : 0.38, 0.22, 0.62),
    glowMat,
  );
  crest.position.y = 1.06;
  const pod = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.22), glowMat);
  pod.position.set(0.34, 0.65, 0);
  group.add(base, body, crest, pod, createContactShadow(0.48));
  return group;
}

// 5-part glowing supply/shield crate or crystal node
export function buildVoxelCrate(colorHex = 0x5ce1e6): THREE.Group {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0x1e1646,
    roughness: 0.75,
    metalness: 0.2,
  });
  const glowMat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: 0.65,
    roughness: 0.2,
    metalness: 0.65,
  });
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.75, 0.95), bodyMat);
  box.position.y = 0.375;
  box.castShadow = true;
  const lid = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.16, 1.04), glowMat);
  lid.position.y = 0.78;
  const stripA = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.14, 0.14), glowMat);
  stripA.position.set(0, 0.38, 0.44);
  const stripB = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.14, 0.14), glowMat);
  stripB.position.set(0, 0.38, -0.44);
  group.add(box, lid, stripA, stripB, createContactShadow(0.7));
  return group;
}

// 4-part floating platformer crystal or relic gem
export function buildVoxelCrystal(colorHex = 0x5ce1e6): THREE.Group {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: 0.6,
    roughness: 0.15,
    metalness: 0.8,
  });
  const ringMat = new THREE.MeshStandardMaterial({
    color: 0xf5d0fe,
    roughness: 0.35,
    metalness: 0.6,
  });
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.48, 0), mat);
  core.position.y = 0.65;
  const capTop = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.32), ringMat);
  capTop.position.y = 1.18;
  const capBot = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.32), ringMat);
  capBot.position.y = 0.12;
  group.add(core, capTop, capBot, createContactShadow(0.45));
  group.userData = { core };
  return group;
}

// Instanced cosmic voxel monoliths surrounding the outer arena beyond playable bounds
export function buildPerimeterMonoliths(radius = 20, count = 28): THREE.InstancedMesh {
  const geo = new THREE.BoxGeometry(1.5, 4.5, 1.5);
  const mat = new THREE.MeshStandardMaterial({
    color: 0x2a1d5e,
    roughness: 0.8,
    metalness: 0.2,
  });
  const mesh = new THREE.InstancedMesh(geo, mat, count);
  mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(count * 3), 3);

  const dummy = new THREE.Object3D();
  for (let i = 0; i < count; i += 1) {
    const angle = (i / count) * Math.PI * 2;
    const r = radius + (i % 3) * 2.4;
    const heightScale = 0.75 + ((i * 37) % 10) * 0.12;
    dummy.position.set(Math.cos(angle) * r, heightScale * 2.0, Math.sin(angle) * r);
    dummy.rotation.y = angle + (i % 2) * 0.2;
    dummy.scale.set(0.85 + (i % 3) * 0.15, heightScale, 0.85 + (i % 2) * 0.15);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);

    const tint = i % 3 === 0 ? 0x3b277a : i % 3 === 1 ? 0x22184a : 0x1e2c5c;
    _tempColor.setHex(tint);
    mesh.setColorAt(i, _tempColor);
  }

  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.computeBoundingSphere();
  return mesh;
}

// Pooled 3D Voxel Particle Ring Buffer (zero GC inside tick loop)
export class VoxelParticlePool {
  readonly mesh: THREE.InstancedMesh;
  private readonly capacity: number;
  private readonly active: Uint8Array;
  private readonly pos: Float32Array;
  private readonly vel: Float32Array;
  private readonly life: Float32Array;
  private readonly maxLife: Float32Array;
  private cursor = 0;

  constructor(capacity = 48) {
    this.capacity = capacity;
    this.active = new Uint8Array(capacity);
    this.pos = new Float32Array(capacity * 3);
    this.vel = new Float32Array(capacity * 3);
    this.life = new Float32Array(capacity);
    this.maxLife = new Float32Array(capacity);

    const geo = new THREE.BoxGeometry(0.18, 0.18, 0.18);
    const mat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.mesh = new THREE.InstancedMesh(geo, mat, capacity);
    this.mesh.frustumCulled = false;
    this.mesh.instanceColor = new THREE.InstancedBufferAttribute(
      new Float32Array(capacity * 3),
      3,
    );

    for (let i = 0; i < capacity; i += 1) {
      _tempMatrix.makeScale(0, 0, 0);
      this.mesh.setMatrixAt(i, _tempMatrix);
      _tempColor.setHex(0x5ce1e6);
      this.mesh.setColorAt(i, _tempColor);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }

  burst(x: number, y: number, z: number, colorHex: number, count = 10, speed = 4.2) {
    _tempColor.setHex(colorHex);
    for (let n = 0; n < count; n += 1) {
      const i = this.cursor;
      this.cursor = (this.cursor + 1) % this.capacity;

      this.active[i] = 1;
      const idx3 = i * 3;
      this.pos[idx3] = x;
      this.pos[idx3 + 1] = y;
      this.pos[idx3 + 2] = z;

      const angle = (n / count) * Math.PI * 2 + (i % 5) * 0.2;
      const up = 2.0 + (n % 3) * 1.1;
      const rad = speed * (0.45 + ((n * 19) % 7) * 0.1);
      this.vel[idx3] = Math.cos(angle) * rad;
      this.vel[idx3 + 1] = up;
      this.vel[idx3 + 2] = Math.sin(angle) * rad;

      this.life[i] = 0.45;
      this.maxLife[i] = 0.45;
      this.mesh.setColorAt(i, _tempColor);
    }
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }

  update(dt: number) {
    let dirty = false;
    for (let i = 0; i < this.capacity; i += 1) {
      if (!this.active[i]) continue;
      dirty = true;
      this.life[i] -= dt;
      if (this.life[i] <= 0) {
        this.active[i] = 0;
        _tempMatrix.makeScale(0, 0, 0);
        this.mesh.setMatrixAt(i, _tempMatrix);
        continue;
      }

      const idx3 = i * 3;
      this.vel[idx3 + 1] -= 9.5 * dt;
      this.pos[idx3] += this.vel[idx3] * dt;
      this.pos[idx3 + 1] = Math.max(0.09, this.pos[idx3 + 1] + this.vel[idx3 + 1] * dt);
      this.pos[idx3 + 2] += this.vel[idx3 + 2] * dt;

      const s = Math.max(0.05, this.life[i] / this.maxLife[i]);
      _tempMatrix.makeScale(s, s, s);
      _tempMatrix.setPosition(this.pos[idx3], this.pos[idx3 + 1], this.pos[idx3 + 2]);
      this.mesh.setMatrixAt(i, _tempMatrix);
    }
    if (dirty) {
      this.mesh.instanceMatrix.needsUpdate = true;
    }
  }

  dispose() {
    this.mesh.geometry.dispose();
    (this.mesh.material as THREE.Material).dispose();
  }
}
