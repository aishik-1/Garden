import * as THREE from 'three';
import {
  bridgeHeightAt,
  distanceToPath,
  groundHeightAt,
  isInPond,
  PLANTER_BEDS,
  POND_CENTER_X,
  POND_CENTER_Z,
  pondNormalizedRadius,
  SANCTUARY_RADIUS,
  WATER_LEVEL,
  WORLD_RADIUS,
} from '../garden/terrain';
import type { GardenTextureSet } from './proceduralTextures';

export interface LanternRig {
  light: THREE.PointLight | null;
  emissiveMat: THREE.MeshStandardMaterial;
}

export interface KoiActor {
  group: THREE.Group;
  phase: number;
  speed: number;
  radiusX: number;
  radiusZ: number;
  depth: number;
}

export interface EnvironmentObjects {
  root: THREE.Group;
  skyMaterial: THREE.ShaderMaterial;
  starsPoints: THREE.Points;
  waterMesh: THREE.Mesh;
  waterMaterial: THREE.MeshStandardMaterial;
  lanternRigs: LanternRig[];
  koiActors: KoiActor[];
  grassInstances: THREE.InstancedMesh;
  wildflowerInstances: THREE.InstancedMesh;
  terrainMesh: THREE.Mesh;
  pondHitMesh: THREE.Mesh;
  planterHitMeshes: THREE.Mesh[];
  dispose: () => void;
}

export function buildGardenEnvironment(
  textures: GardenTextureSet,
  isSoftwareGl: boolean,
): EnvironmentObjects {
  const root = new THREE.Group();
  const disposables: { dispose: () => void }[] = [];

  // 1. Procedural Sky Dome with Zenith-Horizon Gradient + Sun/Moon Halo
  const skyGeo = new THREE.SphereGeometry(145, 32, 20);
  const skyMaterial = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTopColor: { value: new THREE.Color('#40608a') },
      uHorizonColor: { value: new THREE.Color('#f5b87e') },
      uSunDir: { value: new THREE.Vector3(-0.6, 0.35, 0.4).normalize() },
      uSunColor: { value: new THREE.Color('#ffc278') },
      uSunGlow: { value: 0.7 },
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      varying vec3 vWorldPos;
      uniform vec3 uTopColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform float uSunGlow;
      void main() {
        vec3 dir = normalize(vWorldPos);
        float h = clamp(dir.y * 1.35 + 0.05, 0.0, 1.0);
        vec3 col = mix(uHorizonColor, uTopColor, pow(h, 0.58));
        float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
        col += uSunColor * pow(sunDot, 22.0) * 0.45 * uSunGlow;
        col += uSunColor * smoothstep(0.9965, 0.9992, sunDot) * 1.2 * uSunGlow;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const skyMesh = new THREE.Mesh(skyGeo, skyMaterial);
  root.add(skyMesh);
  disposables.push(skyGeo, skyMaterial);

  // Night Sky Starfield
  const starCount = 320;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const theta = ((i * 137.5) % 360) * (Math.PI / 180);
    const phi = Math.acos(0.15 + ((i * 0.6180339) % 0.82));
    const rad = 136;
    starPos[i * 3] = rad * Math.sin(phi) * Math.cos(theta);
    starPos[i * 3 + 1] = rad * Math.cos(phi);
    starPos[i * 3 + 2] = rad * Math.sin(phi) * Math.sin(theta);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starMat = new THREE.PointsMaterial({
    color: '#e8f1ff',
    size: 0.7,
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
    fog: false,
  });
  const starsPoints = new THREE.Points(starGeo, starMat);
  root.add(starsPoints);
  disposables.push(starGeo, starMat);

  // 2. Continuous Terrain Mesh (Sanctuary + Pond Basin + Outer Valley Hills)
  const terrainSize = WORLD_RADIUS * 2;
  const segs = isSoftwareGl ? 84 : 112;
  const terrainGeo = new THREE.PlaneGeometry(terrainSize, terrainSize, segs, segs);
  terrainGeo.rotateX(-Math.PI / 2);

  const posAttr = terrainGeo.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(posAttr.count * 3);
  const cLawn = new THREE.Color('#86a56b');
  const cLush = new THREE.Color('#6f9459');
  const cPathBed = new THREE.Color('#8f846a');
  const cPondBed = new THREE.Color('#475645');
  const cOuterHill = new THREE.Color('#5a7a4a');
  const tempCol = new THREE.Color();

  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const z = posAttr.getZ(i);
    const y = groundHeightAt(x, z);
    posAttr.setY(i, y);

    const pNorm = pondNormalizedRadius(x, z);
    const dPath = distanceToPath(x, z);
    const r = Math.sqrt(x * x + z * z);

    tempCol.copy(cLawn);
    const patch = 0.5 + 0.5 * Math.sin(x * 0.22) * Math.cos(z * 0.19);
    tempCol.lerp(cLush, patch * 0.45);

    if (dPath < 1.65) {
      const t = 1 - Math.max(0, (dPath - 0.85) / 0.8);
      tempCol.lerp(cPathBed, t * 0.65);
    }
    if (pNorm < 1.12) {
      const t = Math.min(1, (1.12 - pNorm) / 0.35);
      tempCol.lerp(cPondBed, t);
    }
    if (r > SANCTUARY_RADIUS) {
      const t = Math.min(1, (r - SANCTUARY_RADIUS) / 28);
      tempCol.lerp(cOuterHill, t * 0.8);
    }

    colors[i * 3] = tempCol.r;
    colors[i * 3 + 1] = tempCol.g;
    colors[i * 3 + 2] = tempCol.b;
  }
  terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  terrainGeo.computeVertexNormals();

  const terrainMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.grassColor,
    bumpMap: textures.grassBump,
    bumpScale: 0.06,
    vertexColors: true,
    roughness: 0.92,
    metalness: 0.0,
  });
  const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
  terrainMesh.receiveShadow = true;
  root.add(terrainMesh);
  disposables.push(terrainGeo, terrainMat);

  // 3. Pond Water Surface + Hit Proxy + Shoreline Stones + Koi Fish
  const waterGeo = new THREE.CircleGeometry(9.2, 48);
  waterGeo.rotateX(-Math.PI / 2);
  waterGeo.scale(1.0, 1.0, 0.72);
  const waterMaterial = new THREE.MeshStandardMaterial({
    color: '#2e6f74',
    roughness: 0.14,
    metalness: 0.18,
    bumpMap: textures.waterNormal,
    bumpScale: 0.035,
    transparent: true,
    opacity: 0.84,
    envMapIntensity: 1.3,
  });
  const waterMesh = new THREE.Mesh(waterGeo, waterMaterial);
  waterMesh.position.set(POND_CENTER_X, WATER_LEVEL, POND_CENTER_Z);
  waterMesh.receiveShadow = true;
  root.add(waterMesh);
  disposables.push(waterGeo, waterMaterial);

  // Invisible flat pond hit mesh for lotus raycasting
  const pondHitGeo = new THREE.PlaneGeometry(18, 13);
  pondHitGeo.rotateX(-Math.PI / 2);
  const pondHitMat = new THREE.MeshBasicMaterial({ visible: false });
  const pondHitMesh = new THREE.Mesh(pondHitGeo, pondHitMat);
  pondHitMesh.position.set(POND_CENTER_X, WATER_LEVEL + 0.01, POND_CENTER_Z);
  root.add(pondHitMesh);
  disposables.push(pondHitGeo, pondHitMat);

  // Shoreline Boulders & River Stones (InstancedMesh)
  const rockGeo = new THREE.DodecahedronGeometry(0.42, 1);
  const rockMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.stoneColor,
    bumpMap: textures.stoneBump,
    bumpScale: 0.04,
    roughness: 0.85,
    metalness: 0.04,
  });
  const shoreRockCount = 62;
  const shoreRocks = new THREE.InstancedMesh(rockGeo, rockMat, shoreRockCount);
  shoreRocks.castShadow = !isSoftwareGl;
  shoreRocks.receiveShadow = true;
  const dummy = new THREE.Object3D();
  const rockCol = new THREE.Color();
  for (let i = 0; i < shoreRockCount; i++) {
    const angle = (i / shoreRockCount) * Math.PI * 2;
    const lobeWarp = 1 + 0.14 * Math.cos(angle * 2 - 0.5) + 0.08 * Math.sin(angle * 3 + 0.4);
    const rx = 7.4 * lobeWarp * (0.95 + (i % 3) * 0.04);
    const rz = 5.1 * lobeWarp * (0.95 + ((i + 1) % 3) * 0.04);
    const x = POND_CENTER_X + Math.cos(angle) * rx;
    const z = POND_CENTER_Z + Math.sin(angle) * rz;
    const y = groundHeightAt(x, z);
    dummy.position.set(x, y + 0.08, z);
    dummy.rotation.set(i * 0.7, angle, i * 0.4);
    const sx = 0.7 + ((i * 37) % 100) / 110;
    const sy = 0.45 + ((i * 53) % 100) / 180;
    const sz = 0.7 + ((i * 71) % 100) / 120;
    dummy.scale.set(sx, sy, sz);
    dummy.updateMatrix();
    shoreRocks.setMatrixAt(i, dummy.matrix);
    rockCol.setHSL(0.08, 0.07, 0.52 + ((i * 19) % 24) / 100);
    shoreRocks.setColorAt(i, rockCol);
  }
  shoreRocks.instanceMatrix.needsUpdate = true;
  if (shoreRocks.instanceColor) shoreRocks.instanceColor.needsUpdate = true;
  shoreRocks.computeBoundingSphere();
  root.add(shoreRocks);
  disposables.push(rockGeo, rockMat);

  // Koi Fish swimming gracefully in the pond (3-part composite models)
  const koiActors: KoiActor[] = [];
  const koiBodyGeo = new THREE.CapsuleGeometry(0.08, 0.28, 4, 8);
  koiBodyGeo.rotateZ(Math.PI / 2);
  const koiTailGeo = new THREE.ConeGeometry(0.09, 0.18, 4);
  koiTailGeo.rotateZ(-Math.PI / 2);
  const koiFinGeo = new THREE.BoxGeometry(0.08, 0.01, 0.16);
  const koiColors = ['#e85d2a', '#f2efe9', '#f0a630', '#d9483b'];
  const koiFinMat = new THREE.MeshStandardMaterial({ color: '#f7efe3', roughness: 0.35 });
  disposables.push(koiBodyGeo, koiTailGeo, koiFinGeo, koiFinMat);

  for (let i = 0; i < 4; i++) {
    const koiGroup = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({
      color: koiColors[i % koiColors.length],
      roughness: 0.28,
      metalness: 0.05,
    });
    disposables.push(bodyMat);

    const body = new THREE.Mesh(koiBodyGeo, bodyMat);
    const tail = new THREE.Mesh(koiTailGeo, koiFinMat);
    tail.position.set(-0.22, 0, 0);
    const fin = new THREE.Mesh(koiFinGeo, koiFinMat);
    fin.position.set(0.04, -0.02, 0);

    koiGroup.add(body, tail, fin);
    root.add(koiGroup);
    koiActors.push({
      group: koiGroup,
      phase: i * 1.55,
      speed: 0.32 + i * 0.05,
      radiusX: 2.2 + (i % 2) * 1.3,
      radiusZ: 1.5 + ((i + 1) % 2) * 0.9,
      depth: WATER_LEVEL - 0.16 - (i % 2) * 0.07,
    });
  }

  // 4. Flagstone Garden Paths (Instanced stepping stones along all paths)
  const stonePoints: { x: number; z: number; rot: number; scale: number }[] = [];
  // South entrance walk (z from 24 down to 6.5)
  for (let z = 23.5; z >= 6.8; z -= 1.05) {
    const x = Math.sin((z - 6) * 0.18) * 1.1;
    stonePoints.push({ x, z, rot: z * 0.4, scale: 0.95 + (Math.abs(Math.sin(z)) * 0.2) });
    if (Math.floor(z * 10) % 2 === 0) {
      stonePoints.push({ x: x + 0.55, z: z - 0.35, rot: z * 0.9, scale: 0.58 });
    }
  }
  // Ring path around the pond
  for (let i = 0; i < 34; i++) {
    const a = (i / 34) * Math.PI * 2;
    const warp = 1 + 0.14 * Math.cos(a * 2 - 0.5) + 0.08 * Math.sin(a * 3 + 0.4);
    const x = POND_CENTER_X + Math.cos(a) * 9.0 * warp;
    const z = POND_CENTER_Z + Math.sin(a) * 6.3 * warp;
    if (!isInPond(x, z)) {
      stonePoints.push({ x, z, rot: a, scale: 0.92 + ((i % 3) * 0.08) });
    }
  }
  // North spur to Pergola
  for (let z = -9.2; z >= -15.2; z -= 1.05) {
    const x = Math.sin((z + 9) * 0.2) * 0.6;
    stonePoints.push({ x, z, rot: z * 0.5, scale: 0.95 });
  }
  // West spur to Blossom Grove
  for (let x = -7.6; x >= -15.2; x -= 1.1) {
    const z = -3.5 + (x + 6) * 0.22;
    stonePoints.push({ x, z, rot: x * 0.4, scale: 0.9 });
  }
  // East spur to Herb Terrace
  for (let x = 7.6; x <= 12.0; x += 1.05) {
    const z = -1.0 + Math.sin((x - 6) * 0.25) * 0.5;
    stonePoints.push({ x, z, rot: x * 0.6, scale: 0.9 });
  }

  const slabGeo = new THREE.CylinderGeometry(0.62, 0.68, 0.08, 7);
  const slabMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.stoneColor,
    bumpMap: textures.stoneBump,
    bumpScale: 0.03,
    roughness: 0.86,
    metalness: 0.02,
  });
  const slabInstanced = new THREE.InstancedMesh(slabGeo, slabMat, stonePoints.length);
  slabInstanced.receiveShadow = true;
  const slabCol = new THREE.Color();
  stonePoints.forEach((pt, idx) => {
    const y = groundHeightAt(pt.x, pt.z);
    dummy.position.set(pt.x, y + 0.02, pt.z);
    dummy.rotation.set(0, pt.rot, 0);
    dummy.scale.set(pt.scale, 1, pt.scale * 0.82);
    dummy.updateMatrix();
    slabInstanced.setMatrixAt(idx, dummy.matrix);
    slabCol.setHSL(0.1, 0.08, 0.72 + ((idx * 13) % 18) / 100);
    slabInstanced.setColorAt(idx, slabCol);
  });
  slabInstanced.instanceMatrix.needsUpdate = true;
  if (slabInstanced.instanceColor) slabInstanced.instanceColor.needsUpdate = true;
  slabInstanced.computeBoundingSphere();
  root.add(slabInstanced);
  disposables.push(slabGeo, slabMat);

  // 5. Shared Architectural Materials
  const cedarMat = new THREE.MeshStandardMaterial({
    color: '#d9b99b',
    map: textures.woodColor,
    bumpMap: textures.woodBump,
    bumpScale: 0.04,
    roughness: 0.68,
    metalness: 0.04,
  });
  const darkCedarMat = new THREE.MeshStandardMaterial({
    color: '#9c7858',
    map: textures.woodColor,
    bumpMap: textures.woodBump,
    bumpScale: 0.04,
    roughness: 0.75,
    metalness: 0.05,
  });
  const stoneStructMat = new THREE.MeshStandardMaterial({
    color: '#cfc9bc',
    map: textures.stoneColor,
    bumpMap: textures.stoneBump,
    bumpScale: 0.04,
    roughness: 0.85,
    metalness: 0.03,
  });
  const bronzeMat = new THREE.MeshStandardMaterial({
    color: '#3f453f',
    roughness: 0.35,
    metalness: 0.72,
  });
  disposables.push(cedarMat, darkCedarMat, stoneStructMat, bronzeMat);

  // 6. Arched Cedar Footbridge across the Pond (Composite Multi-Part Group)
  const bridgeGroup = new THREE.Group();
  bridgeGroup.position.set(0, 0, POND_CENTER_Z);

  const plankGeo = new THREE.BoxGeometry(0.46, 0.09, 2.15);
  disposables.push(plankGeo);
  for (let i = -10; i <= 10; i++) {
    const bx = i * 0.52;
    const by = bridgeHeightAt(bx);
    const slope = Math.atan(-2 * 0.85 * (bx / (5.6 * 5.6)));
    const plank = new THREE.Mesh(plankGeo, cedarMat);
    plank.position.set(bx, by, 0);
    plank.rotation.z = slope;
    plank.castShadow = !isSoftwareGl;
    plank.receiveShadow = true;
    bridgeGroup.add(plank);
  }

  // Arch side stringers & handrails using TubeGeometry
  for (const zSide of [-1.02, 1.02]) {
    const stringerPts: THREE.Vector3[] = [];
    const railPts: THREE.Vector3[] = [];
    for (let i = -6; i <= 6; i++) {
      const bx = (i / 6) * 5.5;
      const by = bridgeHeightAt(bx);
      stringerPts.push(new THREE.Vector3(bx, by - 0.08, zSide));
      railPts.push(new THREE.Vector3(bx, by + 0.78, zSide));
    }
    const stringerCurve = new THREE.CatmullRomCurve3(stringerPts);
    const stringerGeo = new THREE.TubeGeometry(stringerCurve, 24, 0.09, 6, false);
    const stringer = new THREE.Mesh(stringerGeo, darkCedarMat);
    stringer.castShadow = !isSoftwareGl;
    bridgeGroup.add(stringer);
    disposables.push(stringerGeo);

    const railCurve = new THREE.CatmullRomCurve3(railPts);
    const railGeo = new THREE.TubeGeometry(railCurve, 24, 0.055, 6, false);
    const rail = new THREE.Mesh(railGeo, cedarMat);
    rail.castShadow = !isSoftwareGl;
    bridgeGroup.add(rail);
    disposables.push(railGeo);

    // Bridge Posts
    const postGeo = new THREE.BoxGeometry(0.12, 0.9, 0.12);
    const capGeo = new THREE.BoxGeometry(0.16, 0.08, 0.16);
    disposables.push(postGeo, capGeo);
    for (const px of [-5.2, -2.6, 0, 2.6, 5.2]) {
      const py = bridgeHeightAt(px);
      const post = new THREE.Mesh(postGeo, darkCedarMat);
      post.position.set(px, py + 0.42, zSide);
      post.castShadow = !isSoftwareGl;
      const cap = new THREE.Mesh(capGeo, bronzeMat);
      cap.position.set(px, py + 0.9, zSide);
      bridgeGroup.add(post, cap);
    }
  }
  root.add(bridgeGroup);

  // 7. Northern Wisteria Pergola Gazebo at (0, -18.5)
  const pergolaGroup = new THREE.Group();
  const pergY = groundHeightAt(0, -18.5);
  pergolaGroup.position.set(0, pergY, -18.5);

  const deckGeo = new THREE.CylinderGeometry(4.2, 4.45, 0.22, 8);
  const deckMesh = new THREE.Mesh(deckGeo, stoneStructMat);
  deckMesh.position.y = 0.06;
  deckMesh.receiveShadow = true;
  pergolaGroup.add(deckMesh);
  disposables.push(deckGeo);

  const plinthGeo = new THREE.CylinderGeometry(0.24, 0.29, 0.28, 6);
  const colGeo = new THREE.CylinderGeometry(0.13, 0.15, 3.1, 8);
  disposables.push(plinthGeo, colGeo);

  const colPositions: [number, number][] = [
    [-2.8, -2.2],
    [2.8, -2.2],
    [-3.1, 0],
    [3.1, 0],
    [-2.8, 2.2],
    [2.8, 2.2],
  ];
  for (const [cx, cz] of colPositions) {
    const plinth = new THREE.Mesh(plinthGeo, stoneStructMat);
    plinth.position.set(cx, 0.22, cz);
    const col = new THREE.Mesh(colGeo, darkCedarMat);
    col.position.set(cx, 1.85, cz);
    col.castShadow = !isSoftwareGl;
    col.receiveShadow = true;
    pergolaGroup.add(plinth, col);
  }

  // Pergola Roof Beams & Cross Rafters
  const mainBeamGeo = new THREE.BoxGeometry(0.22, 0.24, 5.6);
  const rafterGeo = new THREE.BoxGeometry(7.2, 0.16, 0.16);
  disposables.push(mainBeamGeo, rafterGeo);
  for (const bx of [-2.85, 2.85]) {
    const beam = new THREE.Mesh(mainBeamGeo, darkCedarMat);
    beam.position.set(bx, 3.45, 0);
    beam.castShadow = !isSoftwareGl;
    pergolaGroup.add(beam);
  }
  for (let rz = -2.4; rz <= 2.4; rz += 0.8) {
    const rafter = new THREE.Mesh(rafterGeo, cedarMat);
    rafter.position.set(0, 3.63, rz);
    rafter.castShadow = !isSoftwareGl;
    pergolaGroup.add(rafter);
  }

  // Climbing Wisteria Vines & Hanging Blossoms on the Pergola
  const vineLeafMat = new THREE.MeshStandardMaterial({ color: '#47783d', roughness: 0.72 });
  const wisteriaMat = new THREE.MeshStandardMaterial({ color: '#a589db', roughness: 0.48 });
  const vineGeo = new THREE.IcosahedronGeometry(0.55, 1);
  const racemeGeo = new THREE.ConeGeometry(0.14, 0.65, 6);
  racemeGeo.rotateX(Math.PI);
  disposables.push(vineLeafMat, wisteriaMat, vineGeo, racemeGeo);

  for (let i = 0; i < 16; i++) {
    const vx = -2.8 + (i % 4) * 1.85 + Math.sin(i) * 0.3;
    const vz = -2.0 + Math.floor(i / 4) * 1.3;
    const vine = new THREE.Mesh(vineGeo, vineLeafMat);
    vine.position.set(vx, 3.76 + (i % 2) * 0.08, vz);
    vine.scale.set(1.3, 0.48, 1.1);
    pergolaGroup.add(vine);

    const raceme = new THREE.Mesh(racemeGeo, wisteriaMat);
    raceme.position.set(vx + 0.15, 3.22 - (i % 3) * 0.08, vz);
    pergolaGroup.add(raceme);
  }
  root.add(pergolaGroup);

  // 8. East Herb & Flower Terrace — Raised Cedar Planter Boxes
  const planterHitMeshes: THREE.Mesh[] = [];
  const soilMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.soilColor,
    roughness: 0.96,
    metalness: 0.0,
  });
  disposables.push(soilMat);

  for (const bed of PLANTER_BEDS) {
    const bedGroup = new THREE.Group();
    const by = groundHeightAt(bed.x, bed.z);
    bedGroup.position.set(bed.x, by, bed.z);
    const w = bed.halfW * 2;
    const d = bed.halfD * 2;

    // Outer timber walls
    const wallSideGeo = new THREE.BoxGeometry(0.24, 0.56, d + 0.24);
    const wallEndGeo = new THREE.BoxGeometry(w + 0.24, 0.56, 0.24);
    const soilGeo = new THREE.BoxGeometry(w - 0.12, 0.46, d - 0.12);
    const capSideGeo = new THREE.BoxGeometry(0.32, 0.08, d + 0.36);
    const capEndGeo = new THREE.BoxGeometry(w + 0.36, 0.08, 0.32);
    disposables.push(wallSideGeo, wallEndGeo, soilGeo, capSideGeo, capEndGeo);

    const leftW = new THREE.Mesh(wallSideGeo, darkCedarMat);
    leftW.position.set(-bed.halfW, 0.28, 0);
    leftW.castShadow = !isSoftwareGl;
    leftW.receiveShadow = true;

    const rightW = new THREE.Mesh(wallSideGeo, darkCedarMat);
    rightW.position.set(bed.halfW, 0.28, 0);
    rightW.castShadow = !isSoftwareGl;
    rightW.receiveShadow = true;

    const frontW = new THREE.Mesh(wallEndGeo, darkCedarMat);
    frontW.position.set(0, 0.28, bed.halfD);
    frontW.castShadow = !isSoftwareGl;

    const backW = new THREE.Mesh(wallEndGeo, darkCedarMat);
    backW.position.set(0, 0.28, -bed.halfD);
    backW.castShadow = !isSoftwareGl;

    const capL = new THREE.Mesh(capSideGeo, cedarMat);
    capL.position.set(-bed.halfW, 0.58, 0);
    const capR = new THREE.Mesh(capSideGeo, cedarMat);
    capR.position.set(bed.halfW, 0.58, 0);
    const capF = new THREE.Mesh(capEndGeo, cedarMat);
    capF.position.set(0, 0.58, bed.halfD);
    const capB = new THREE.Mesh(capEndGeo, cedarMat);
    capB.position.set(0, 0.58, -bed.halfD);

    const soilMesh = new THREE.Mesh(soilGeo, soilMat);
    soilMesh.position.set(0, 0.26, 0);
    soilMesh.receiveShadow = true;
    planterHitMeshes.push(soilMesh);

    bedGroup.add(leftW, rightW, frontW, backW, capL, capR, capF, capB, soilMesh);
    root.add(bedGroup);
  }

  // 9. Garden Benches (Composite Wood + Cast-Iron Frame)
  const benchPositions: [number, number, number][] = [
    [0, -19.2, 0], // Inside pergola facing pond
    [-6.6, 5.2, 0.65], // Southwest pond overlook
    [8.6, 4.4, -0.75], // Southeast pond overlook
  ];
  const benchSeatGeo = new THREE.BoxGeometry(1.8, 0.08, 0.56);
  const benchBackGeo = new THREE.BoxGeometry(1.8, 0.44, 0.07);
  const benchLegGeo = new THREE.BoxGeometry(0.1, 0.46, 0.5);
  disposables.push(benchSeatGeo, benchBackGeo, benchLegGeo);

  for (const [bx, bz, rot] of benchPositions) {
    const bench = new THREE.Group();
    const by = groundHeightAt(bx, bz);
    bench.position.set(bx, by, bz);
    bench.rotation.y = rot;

    const seat = new THREE.Mesh(benchSeatGeo, cedarMat);
    seat.position.set(0, 0.46, 0);
    seat.castShadow = !isSoftwareGl;
    const back = new THREE.Mesh(benchBackGeo, cedarMat);
    back.position.set(0, 0.78, -0.25);
    back.rotation.x = -0.14;
    back.castShadow = !isSoftwareGl;
    const legL = new THREE.Mesh(benchLegGeo, bronzeMat);
    legL.position.set(-0.76, 0.23, 0);
    const legR = new THREE.Mesh(benchLegGeo, bronzeMat);
    legR.position.set(0.76, 0.23, 0);

    bench.add(seat, back, legL, legR);
    root.add(bench);
  }

  // 10. Stone Garden Lanterns (Tōrō) with Warm Evening Lights
  const lanternCoords: [number, number][] = [
    [-7.2, -1.8],
    [7.2, -2.1],
    [-2.5, 11.5],
    [-4.2, -14.8],
  ];
  const lanternRigs: LanternRig[] = [];
  const lanternBaseGeo = new THREE.CylinderGeometry(0.32, 0.42, 0.24, 6);
  const lanternShaftGeo = new THREE.CylinderGeometry(0.14, 0.17, 0.78, 6);
  const lanternBoxGeo = new THREE.BoxGeometry(0.36, 0.34, 0.36);
  const lanternRoofGeo = new THREE.ConeGeometry(0.56, 0.32, 6);
  const lanternFinialGeo = new THREE.SphereGeometry(0.08, 8, 6);
  disposables.push(lanternBaseGeo, lanternShaftGeo, lanternBoxGeo, lanternRoofGeo, lanternFinialGeo);

  lanternCoords.forEach(([lx, lz]) => {
    const lantern = new THREE.Group();
    const ly = groundHeightAt(lx, lz);
    lantern.position.set(lx, ly, lz);

    const emissiveMat = new THREE.MeshStandardMaterial({
      color: '#ffdf9e',
      emissive: '#ffaa44',
      emissiveIntensity: 0.4,
      roughness: 0.4,
    });
    disposables.push(emissiveMat);

    const base = new THREE.Mesh(lanternBaseGeo, stoneStructMat);
    base.position.y = 0.12;
    const shaft = new THREE.Mesh(lanternShaftGeo, stoneStructMat);
    shaft.position.y = 0.62;
    shaft.castShadow = !isSoftwareGl;
    const firebox = new THREE.Mesh(lanternBoxGeo, emissiveMat);
    firebox.position.y = 1.16;
    const roof = new THREE.Mesh(lanternRoofGeo, stoneStructMat);
    roof.position.y = 1.48;
    roof.castShadow = !isSoftwareGl;
    const finial = new THREE.Mesh(lanternFinialGeo, stoneStructMat);
    finial.position.y = 1.68;

    lantern.add(base, shaft, firebox, roof, finial);

    // Budget: keep active PointLights <= 4
    const light = new THREE.PointLight('#ffb866', 0.8, 12, 1.8);
    light.position.set(0, 1.18, 0);
    lantern.add(light);

    lanternRigs.push({ light, emissiveMat });
    root.add(lantern);
  });

  // 11. Manicured Boxwood Hedges framing South Entrance & Pergola Wings
  const hedgeMat = new THREE.MeshStandardMaterial({
    color: '#3f6c38',
    roughness: 0.88,
    metalness: 0.0,
  });
  const hedgeSegments: [number, number, number, number][] = [
    [-5.4, 17.5, 4.2, 0.15],
    [5.4, 17.5, 4.2, -0.15],
    [-6.2, -18.5, 3.6, 1.2],
    [6.2, -18.5, 3.6, -1.2],
  ];
  const hedgeGeo = new THREE.BoxGeometry(1, 0.9, 0.85);
  disposables.push(hedgeMat, hedgeGeo);

  for (const [hx, hz, len, rot] of hedgeSegments) {
    const hy = groundHeightAt(hx, hz);
    const hedge = new THREE.Mesh(hedgeGeo, hedgeMat);
    hedge.position.set(hx, hy + 0.42, hz);
    hedge.scale.set(len, 1, 1);
    hedge.rotation.y = rot;
    hedge.castShadow = !isSoftwareGl;
    hedge.receiveShadow = true;
    root.add(hedge);
  }

  // 12. Natural Woodland Perimeter Grove (Multi-tier Pine & Oak Trees framing the valley, r = 34..58m)
  const bgTreeCount = 60;
  const bgTrunkGeo = new THREE.CylinderGeometry(0.22, 0.38, 3.2, 6);
  const bgCrownLowerGeo = new THREE.ConeGeometry(2.3, 4.2, 7);
  const bgCrownUpperGeo = new THREE.ConeGeometry(1.75, 3.6, 7);
  const bgTrunkMat = new THREE.MeshStandardMaterial({
    color: '#4c3829',
    map: textures.barkColor,
    roughness: 0.92,
  });
  const bgCrownMat = new THREE.MeshStandardMaterial({
    color: '#2e5430',
    roughness: 0.88,
    metalness: 0.0,
  });
  const bgTrunks = new THREE.InstancedMesh(bgTrunkGeo, bgTrunkMat, bgTreeCount);
  const bgCrownsLower = new THREE.InstancedMesh(bgCrownLowerGeo, bgCrownMat, bgTreeCount);
  const bgCrownsUpper = new THREE.InstancedMesh(bgCrownUpperGeo, bgCrownMat, bgTreeCount);
  const crownCol = new THREE.Color();

  for (let i = 0; i < bgTreeCount; i++) {
    const angle = (i / bgTreeCount) * Math.PI * 2 + (i % 3) * 0.08;
    const rad = 35 + ((i * 73) % 23);
    const x = Math.cos(angle) * rad;
    const z = Math.sin(angle) * rad;
    const y = groundHeightAt(x, z);
    const s = 0.85 + ((i * 29) % 55) / 100;

    dummy.position.set(x, y + 1.4 * s, z);
    dummy.rotation.set(0, angle, 0);
    dummy.scale.set(s, s, s);
    dummy.updateMatrix();
    bgTrunks.setMatrixAt(i, dummy.matrix);

    dummy.position.set(x, y + 3.4 * s, z);
    dummy.scale.set(s, s, s);
    dummy.updateMatrix();
    bgCrownsLower.setMatrixAt(i, dummy.matrix);

    dummy.position.set(x, y + 5.2 * s, z);
    dummy.scale.set(s * 0.95, s * 0.95, s * 0.95);
    dummy.updateMatrix();
    bgCrownsUpper.setMatrixAt(i, dummy.matrix);

    const shade = 0.72 + ((i * 17) % 32) / 100;
    crownCol.setRGB(shade * 0.85, shade, shade * 0.82);
    bgCrownsLower.setColorAt(i, crownCol);
    bgCrownsUpper.setColorAt(i, crownCol);
  }
  bgTrunks.instanceMatrix.needsUpdate = true;
  bgCrownsLower.instanceMatrix.needsUpdate = true;
  bgCrownsUpper.instanceMatrix.needsUpdate = true;
  if (bgCrownsLower.instanceColor) bgCrownsLower.instanceColor.needsUpdate = true;
  if (bgCrownsUpper.instanceColor) bgCrownsUpper.instanceColor.needsUpdate = true;
  bgTrunks.computeBoundingSphere();
  bgCrownsLower.computeBoundingSphere();
  bgCrownsUpper.computeBoundingSphere();
  root.add(bgTrunks, bgCrownsLower, bgCrownsUpper);
  disposables.push(bgTrunkGeo, bgCrownLowerGeo, bgCrownUpperGeo, bgTrunkMat, bgCrownMat);

  // 13. Instanced Lush Botanical Grass Tufts & Pond Reeds across the lawn
  const grassCount = isSoftwareGl ? 320 : 560;
  // Crossed thin angled blade cluster (looks like natural meadow grass rather than upright cones)
  const bladePositions = new Float32Array([
    -0.06, 0, 0,   0.06, 0, 0,   -0.02, 0.34, 0.04,
    0, 0, -0.06,   0, 0, 0.06,   0.05, 0.30, -0.02,
    -0.05, 0, 0.03, 0.04, 0, -0.04, 0.01, 0.28, 0.06,
  ]);
  const bladeGeo = new THREE.BufferGeometry();
  bladeGeo.setAttribute('position', new THREE.BufferAttribute(bladePositions, 3));
  bladeGeo.computeVertexNormals();
  const bladeMat = new THREE.MeshStandardMaterial({
    color: '#4f7a3e',
    roughness: 0.82,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });
  const grassInstances = new THREE.InstancedMesh(bladeGeo, bladeMat, grassCount);
  let placedGrass = 0;
  let attempts = 0;
  const grassCol = new THREE.Color();
  while (placedGrass < grassCount && attempts < grassCount * 6) {
    attempts++;
    const a = ((attempts * 137.508) % 360) * (Math.PI / 180);
    const rad = 4.5 + (((attempts * 7919) % 1000) / 1000) * (SANCTUARY_RADIUS - 5);
    const gx = Math.cos(a) * rad;
    const gz = Math.sin(a) * rad;
    if (isInPond(gx, gz) || distanceToPath(gx, gz) < 1.55) continue;

    const gy = groundHeightAt(gx, gz);
    const s = 0.8 + ((attempts * 31) % 60) / 100;
    dummy.position.set(gx, gy, gz);
    dummy.rotation.set(0, a, 0);
    dummy.scale.set(s, s, s);
    dummy.updateMatrix();
    grassInstances.setMatrixAt(placedGrass, dummy.matrix);
    const tint = 0.78 + ((attempts % 7) * 0.05);
    grassCol.setRGB(tint * 0.88, tint, tint * 0.82);
    grassInstances.setColorAt(placedGrass, grassCol);
    placedGrass++;
  }
  grassInstances.count = placedGrass;
  grassInstances.instanceMatrix.needsUpdate = true;
  if (grassInstances.instanceColor) grassInstances.instanceColor.needsUpdate = true;
  grassInstances.computeBoundingSphere();
  root.add(grassInstances);
  disposables.push(bladeGeo, bladeMat);

  // Subtle Wildflower Meadow Dots
  const wfCount = isSoftwareGl ? 75 : 130;
  const wfGeo = new THREE.IcosahedronGeometry(0.08, 0);
  wfGeo.translate(0, 0.14, 0);
  const wfMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.65 });
  const wildflowerInstances = new THREE.InstancedMesh(wfGeo, wfMat, wfCount);
  let placedWf = 0;
  attempts = 0;
  const wfPalette = ['#f7df79', '#f5adc0', '#c7b5f7', '#ffe89c'];
  const wfCol = new THREE.Color();
  while (placedWf < wfCount && attempts < wfCount * 8) {
    attempts++;
    const a = ((attempts * 211.3) % 360) * (Math.PI / 180);
    const rad = 6 + (((attempts * 3571) % 1000) / 1000) * (SANCTUARY_RADIUS - 7);
    const wx = Math.cos(a) * rad;
    const wz = Math.sin(a) * rad;
    if (isInPond(wx, wz) || distanceToPath(wx, wz) < 1.8) continue;

    const wy = groundHeightAt(wx, wz);
    dummy.position.set(wx, wy, wz);
    dummy.rotation.set(0, a, 0);
    const s = 0.75 + ((attempts % 4) * 0.12);
    dummy.scale.set(s, s * 0.7, s);
    dummy.updateMatrix();
    wildflowerInstances.setMatrixAt(placedWf, dummy.matrix);
    wfCol.set(wfPalette[placedWf % wfPalette.length]);
    wildflowerInstances.setColorAt(placedWf, wfCol);
    placedWf++;
  }
  wildflowerInstances.count = placedWf;
  wildflowerInstances.instanceMatrix.needsUpdate = true;
  if (wildflowerInstances.instanceColor) wildflowerInstances.instanceColor.needsUpdate = true;
  wildflowerInstances.computeBoundingSphere();
  root.add(wildflowerInstances);
  disposables.push(wfGeo, wfMat);

  return {
    root,
    skyMaterial,
    starsPoints,
    waterMesh,
    waterMaterial,
    lanternRigs,
    koiActors,
    grassInstances,
    wildflowerInstances,
    terrainMesh,
    pondHitMesh,
    planterHitMeshes,
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}
