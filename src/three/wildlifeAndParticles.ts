import * as THREE from 'three';
import type { WeatherMode } from '../garden/types';

interface Butterfly {
  group: THREE.Group;
  wingL: THREE.Mesh;
  wingR: THREE.Mesh;
  centerX: number;
  centerZ: number;
  radius: number;
  speed: number;
  phase: number;
  baseY: number;
}

interface SplashDrop {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
}

const _dummy = new THREE.Object3D();

export interface WildlifeSystem {
  update: (
    dt: number,
    elapsed: number,
    weather: WeatherMode,
    fireflyOpacity: number,
    dayVisibility: number,
  ) => void;
  spawnWaterSplash: (x: number, y: number, z: number) => void;
  dispose: () => void;
}

export function createWildlifeAndParticles(
  scene: THREE.Scene,
  isSoftwareGl: boolean,
): WildlifeSystem {
  const disposables: { dispose: () => void }[] = [];
  const root = new THREE.Group();
  scene.add(root);

  // 1. Butterflies (6 composite 3-part flapping actors)
  const butterflies: Butterfly[] = [];
  const wingGeo = new THREE.BoxGeometry(0.14, 0.01, 0.11);
  wingGeo.translate(0.07, 0, 0);
  const bodyGeo = new THREE.CapsuleGeometry(0.015, 0.09, 3, 4);
  bodyGeo.rotateX(Math.PI / 2);
  const bBodyMat = new THREE.MeshStandardMaterial({ color: '#2b2420', roughness: 0.6 });
  const wingColors = ['#f6b84c', '#f28fa8', '#9ec5ff', '#ffe27a'];
  disposables.push(wingGeo, bodyGeo, bBodyMat);

  const bSpots: [number, number][] = [
    [-12, -5],
    [14, 2],
    [10, 11],
    [-8, 10],
    [0, -14],
    [2, 2],
  ];

  bSpots.forEach(([cx, cz], i) => {
    const group = new THREE.Group();
    const wMat = new THREE.MeshStandardMaterial({
      color: wingColors[i % wingColors.length],
      roughness: 0.45,
      emissive: wingColors[i % wingColors.length],
      emissiveIntensity: 0.1,
    });
    disposables.push(wMat);

    const body = new THREE.Mesh(bodyGeo, bBodyMat);
    const wingL = new THREE.Mesh(wingGeo, wMat);
    const wingR = new THREE.Mesh(wingGeo, wMat);
    wingR.scale.x = -1;
    group.add(body, wingL, wingR);
    root.add(group);

    butterflies.push({
      group,
      wingL,
      wingR,
      centerX: cx,
      centerZ: cz,
      radius: 2.2 + (i % 3) * 0.9,
      speed: 0.55 + (i % 3) * 0.14,
      phase: i * 1.1,
      baseY: 1.35 + (i % 3) * 0.35,
    });
  });

  // 2. Fireflies (Points pool over pond and grove)
  const fireflyCount = isSoftwareGl ? 24 : 42;
  const fireflyBase = new Float32Array(fireflyCount * 3);
  const fireflyPos = new Float32Array(fireflyCount * 3);
  for (let i = 0; i < fireflyCount; i++) {
    const a = (i / fireflyCount) * Math.PI * 2 * 3;
    const rad = 2.5 + ((i * 71) % 19);
    fireflyBase[i * 3] = Math.cos(a) * rad;
    fireflyBase[i * 3 + 1] = 0.7 + ((i * 37) % 18) * 0.14;
    fireflyBase[i * 3 + 2] = Math.sin(a) * rad - 2;
    fireflyPos[i * 3] = fireflyBase[i * 3];
    fireflyPos[i * 3 + 1] = fireflyBase[i * 3 + 1];
    fireflyPos[i * 3 + 2] = fireflyBase[i * 3 + 2];
  }
  const fireflyGeo = new THREE.BufferGeometry();
  fireflyGeo.setAttribute('position', new THREE.BufferAttribute(fireflyPos, 3));
  const fireflyMat = new THREE.PointsMaterial({
    color: '#ffe57f',
    size: 0.22,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const fireflies = new THREE.Points(fireflyGeo, fireflyMat);
  root.add(fireflies);
  disposables.push(fireflyGeo, fireflyMat);

  // 3. Drifting Cherry Blossom Petals (InstancedMesh pool)
  const petalCount = isSoftwareGl ? 40 : 85;
  const petalGeo = new THREE.PlaneGeometry(0.11, 0.08);
  const petalMat = new THREE.MeshBasicMaterial({
    color: '#ffd4e2',
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.85,
  });
  const petals = new THREE.InstancedMesh(petalGeo, petalMat, petalCount);
  petals.frustumCulled = false;
  const petalData = new Float32Array(petalCount * 4); // x, y, z, speed
  for (let i = 0; i < petalCount; i++) {
    petalData[i * 4] = (((i * 97) % 44) - 22);
    petalData[i * 4 + 1] = 1 + ((i * 53) % 70) * 0.1;
    petalData[i * 4 + 2] = (((i * 61) % 44) - 22);
    petalData[i * 4 + 3] = 0.6 + ((i * 19) % 10) * 0.06;
  }
  root.add(petals);
  disposables.push(petalGeo, petalMat);

  // 4. Gentle Rain Streaks (Points pool)
  const rainCount = isSoftwareGl ? 180 : 380;
  const rainPos = new Float32Array(rainCount * 3);
  for (let i = 0; i < rainCount; i++) {
    rainPos[i * 3] = (((i * 131) % 52) - 26);
    rainPos[i * 3 + 1] = ((i * 73) % 18);
    rainPos[i * 3 + 2] = (((i * 89) % 52) - 26);
  }
  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
  const rainMat = new THREE.PointsMaterial({
    color: '#c7e2f5',
    size: 0.13,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const rainPoints = new THREE.Points(rainGeo, rainMat);
  rainPoints.visible = false;
  root.add(rainPoints);
  disposables.push(rainGeo, rainMat);

  // 5. Watering Splash Droplets Ring Buffer (InstancedMesh)
  const splashPoolSize = 36;
  const splashDrops: SplashDrop[] = Array.from({ length: splashPoolSize }, () => ({
    active: false,
    x: 0,
    y: -10,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    life: 0,
  }));
  let splashCursor = 0;
  const dropGeo = new THREE.SphereGeometry(0.055, 6, 4);
  const dropMat = new THREE.MeshBasicMaterial({
    color: '#88d8ff',
    transparent: true,
    opacity: 0.9,
  });
  const splashMesh = new THREE.InstancedMesh(dropGeo, dropMat, splashPoolSize);
  splashMesh.frustumCulled = false;
  root.add(splashMesh);
  disposables.push(dropGeo, dropMat);

  function spawnWaterSplash(x: number, y: number, z: number) {
    for (let i = 0; i < 12; i++) {
      const slot = splashDrops[splashCursor];
      splashCursor = (splashCursor + 1) % splashPoolSize;
      const a = (i / 12) * Math.PI * 2;
      const spd = 0.9 + (i % 3) * 0.45;
      slot.active = true;
      slot.x = x;
      slot.y = y + 0.6;
      slot.z = z;
      slot.vx = Math.cos(a) * spd;
      slot.vy = 2.2 + (i % 4) * 0.4;
      slot.vz = Math.sin(a) * spd;
      slot.life = 0.85;
    }
  }

  function update(
    dt: number,
    elapsed: number,
    weather: WeatherMode,
    fireflyOpacity: number,
    dayVisibility: number,
  ) {
    // Update butterflies (active when not raining and during day/dawn/golden)
    const showButterflies = weather !== 'rain' && dayVisibility > 0.15;
    for (let i = 0; i < butterflies.length; i++) {
      const b = butterflies[i];
      b.group.visible = showButterflies;
      if (!showButterflies) continue;

      const t = elapsed * b.speed + b.phase;
      const nx = b.centerX + Math.cos(t) * b.radius;
      const nz = b.centerZ + Math.sin(t * 1.4) * b.radius * 0.7;
      const ny = b.baseY + Math.sin(t * 2.7) * 0.35;

      const dx = -Math.sin(t) * b.radius * b.speed;
      const dz = Math.cos(t * 1.4) * b.radius * 0.7 * b.speed * 1.4;
      b.group.position.set(nx, ny, nz);
      b.group.rotation.y = Math.atan2(dx, dz);

      const flap = Math.sin(elapsed * 14 + b.phase) * 0.85;
      b.wingL.rotation.z = flap;
      b.wingR.rotation.z = -flap;
    }

    // Update fireflies
    fireflies.visible = fireflyOpacity > 0.02;
    if (fireflies.visible) {
      fireflyMat.opacity = fireflyOpacity * (0.65 + 0.35 * Math.sin(elapsed * 2.6));
      const posAttr = fireflyGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < fireflyCount; i++) {
        posAttr.setXYZ(
          i,
          fireflyBase[i * 3] + Math.sin(elapsed * 0.9 + i) * 0.6,
          fireflyBase[i * 3 + 1] + Math.cos(elapsed * 1.3 + i * 0.7) * 0.35,
          fireflyBase[i * 3 + 2] + Math.cos(elapsed * 0.8 + i * 1.1) * 0.6,
        );
      }
      posAttr.needsUpdate = true;
    }

    // Update drifting cherry petals (active in breeze)
    petals.visible = weather === 'breeze';
    if (petals.visible) {
      for (let i = 0; i < petalCount; i++) {
        const idx = i * 4;
        petalData[idx] += dt * (0.85 * petalData[idx + 3]);
        petalData[idx + 1] -= dt * (0.48 * petalData[idx + 3]);
        petalData[idx + 2] += Math.sin(elapsed * 1.4 + i) * dt * 0.35;

        if (petalData[idx + 1] < 0.08 || petalData[idx] > 23) {
          petalData[idx] = -22 + ((i * 37) % 36);
          petalData[idx + 1] = 6.5 + (i % 4);
          petalData[idx + 2] = -20 + ((i * 59) % 40);
        }

        _dummy.position.set(petalData[idx], petalData[idx + 1], petalData[idx + 2]);
        _dummy.rotation.set(elapsed * 1.8 + i, elapsed * 1.2 + i, Math.sin(elapsed + i));
        _dummy.scale.setScalar(1);
        _dummy.updateMatrix();
        petals.setMatrixAt(i, _dummy.matrix);
      }
      petals.instanceMatrix.needsUpdate = true;
    }

    // Update rain streaks
    rainPoints.visible = weather === 'rain';
    if (rainPoints.visible) {
      rainMat.opacity = 0.55;
      const rAttr = rainGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < rainCount; i++) {
        let ry = rAttr.getY(i) - dt * 16;
        if (ry < 0) ry = 17 + (i % 3);
        rAttr.setY(i, ry);
      }
      rAttr.needsUpdate = true;
    }

    // Update watering droplets
    let anyActive = false;
    for (let i = 0; i < splashPoolSize; i++) {
      const d = splashDrops[i];
      if (!d.active) {
        _dummy.position.set(0, -50, 0);
        _dummy.scale.setScalar(0.001);
        _dummy.updateMatrix();
        splashMesh.setMatrixAt(i, _dummy.matrix);
        continue;
      }
      anyActive = true;
      d.life -= dt;
      d.vy -= 8.5 * dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.z += d.vz * dt;
      if (d.life <= 0 || d.y < -0.5) {
        d.active = false;
      }
      _dummy.position.set(d.x, d.y, d.z);
      _dummy.scale.setScalar(Math.max(0.01, d.life));
      _dummy.updateMatrix();
      splashMesh.setMatrixAt(i, _dummy.matrix);
    }
    splashMesh.visible = anyActive;
    if (anyActive) {
      splashMesh.instanceMatrix.needsUpdate = true;
    }
  }

  return {
    update,
    spawnWaterSplash,
    dispose: () => {
      scene.remove(root);
      for (const d of disposables) d.dispose();
    },
  };
}
