import * as THREE from 'three';
import { groundHeightAt, isInPlanterBed, WATER_LEVEL } from '../garden/terrain';
import type { GardenPlant, SpeciesId } from '../garden/types';
import type { GardenTextureSet } from './proceduralTextures';

export interface FloraAssets {
  shadowDiscGeo: THREE.CircleGeometry;
  shadowDiscMat: THREE.MeshBasicMaterial;
  hitCylinderGeo: THREE.CylinderGeometry;
  hitMat: THREE.MeshBasicMaterial;
  barkMat: THREE.MeshStandardMaterial;
  leafMatDark: THREE.MeshStandardMaterial;
  leafMatMid: THREE.MeshStandardMaterial;
  leafMatLight: THREE.MeshStandardMaterial;
  stemMat: THREE.MeshStandardMaterial;
  sakuraMatA: THREE.MeshStandardMaterial;
  sakuraMatB: THREE.MeshStandardMaterial;
  willowFrondMat: THREE.MeshStandardMaterial;
  cypressMat: THREE.MeshStandardMaterial;
  roseMatA: THREE.MeshStandardMaterial;
  roseMatB: THREE.MeshStandardMaterial;
  lavenderMat: THREE.MeshStandardMaterial;
  sunflowerPetalMat: THREE.MeshStandardMaterial;
  sunflowerCoreMat: THREE.MeshStandardMaterial;
  tulipMatA: THREE.MeshStandardMaterial;
  tulipMatB: THREE.MeshStandardMaterial;
  lotusPadMat: THREE.MeshStandardMaterial;
  lotusPetalMat: THREE.MeshStandardMaterial;
  fernMat: THREE.MeshStandardMaterial;
  mushroomStemMat: THREE.MeshStandardMaterial;
  mushroomCapMat: THREE.MeshStandardMaterial;
  dispose: () => void;
}

export function createFloraAssets(textures: GardenTextureSet): FloraAssets {
  const shadowDiscGeo = new THREE.CircleGeometry(0.95, 16);
  shadowDiscGeo.rotateX(-Math.PI / 2);
  const shadowDiscMat = new THREE.MeshBasicMaterial({
    map: textures.contactShadow,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  });

  const hitCylinderGeo = new THREE.CylinderGeometry(0.7, 0.7, 1.8, 8);
  hitCylinderGeo.translate(0, 0.9, 0);
  const hitMat = new THREE.MeshBasicMaterial({ visible: false });

  const barkMat = new THREE.MeshStandardMaterial({
    color: '#634c3c',
    map: textures.barkColor,
    roughness: 0.92,
    metalness: 0.0,
  });
  const leafMatDark = new THREE.MeshStandardMaterial({ color: '#396332', roughness: 0.78 });
  const leafMatMid = new THREE.MeshStandardMaterial({ color: '#4d7f42', roughness: 0.72 });
  const leafMatLight = new THREE.MeshStandardMaterial({ color: '#78ab5c', roughness: 0.68 });
  const stemMat = new THREE.MeshStandardMaterial({ color: '#48763a', roughness: 0.76 });

  const sakuraMatA = new THREE.MeshStandardMaterial({ color: '#f7bfd0', roughness: 0.56 });
  const sakuraMatB = new THREE.MeshStandardMaterial({ color: '#ffe0ea', roughness: 0.52 });
  const willowFrondMat = new THREE.MeshStandardMaterial({ color: '#78a85c', roughness: 0.72 });
  const cypressMat = new THREE.MeshStandardMaterial({ color: '#2b5938', roughness: 0.84 });
  const roseMatA = new THREE.MeshStandardMaterial({ color: '#d63e5c', roughness: 0.45 });
  const roseMatB = new THREE.MeshStandardMaterial({ color: '#f27993', roughness: 0.42 });
  const lavenderMat = new THREE.MeshStandardMaterial({ color: '#8a68d1', roughness: 0.55 });
  const sunflowerPetalMat = new THREE.MeshStandardMaterial({ color: '#f7bd28', roughness: 0.48 });
  const sunflowerCoreMat = new THREE.MeshStandardMaterial({ color: '#4b2d18', roughness: 0.9 });
  const tulipMatA = new THREE.MeshStandardMaterial({ color: '#eb6544', roughness: 0.42 });
  const tulipMatB = new THREE.MeshStandardMaterial({ color: '#f7a440', roughness: 0.42 });
  const lotusPadMat = new THREE.MeshStandardMaterial({ color: '#49854c', roughness: 0.45 });
  const lotusPetalMat = new THREE.MeshStandardMaterial({ color: '#fce3ec', roughness: 0.35 });
  const fernMat = new THREE.MeshStandardMaterial({ color: '#549147', roughness: 0.68 });
  const mushroomStemMat = new THREE.MeshStandardMaterial({ color: '#efe2cb', roughness: 0.72 });
  const mushroomCapMat = new THREE.MeshStandardMaterial({ color: '#d68236', roughness: 0.46 });

  const all = [
    shadowDiscGeo,
    shadowDiscMat,
    hitCylinderGeo,
    hitMat,
    barkMat,
    leafMatDark,
    leafMatMid,
    leafMatLight,
    stemMat,
    sakuraMatA,
    sakuraMatB,
    willowFrondMat,
    cypressMat,
    roseMatA,
    roseMatB,
    lavenderMat,
    sunflowerPetalMat,
    sunflowerCoreMat,
    tulipMatA,
    tulipMatB,
    lotusPadMat,
    lotusPetalMat,
    fernMat,
    mushroomStemMat,
    mushroomCapMat,
  ];

  return {
    shadowDiscGeo,
    shadowDiscMat,
    hitCylinderGeo,
    hitMat,
    barkMat,
    leafMatDark,
    leafMatMid,
    leafMatLight,
    stemMat,
    sakuraMatA,
    sakuraMatB,
    willowFrondMat,
    cypressMat,
    roseMatA,
    roseMatB,
    lavenderMat,
    sunflowerPetalMat,
    sunflowerCoreMat,
    tulipMatA,
    tulipMatB,
    lotusPadMat,
    lotusPetalMat,
    fernMat,
    mushroomStemMat,
    mushroomCapMat,
    dispose: () => {
      for (const item of all) item.dispose();
    },
  };
}

// Shared primitive geometries for procedural botanical parts
const geoTrunk = new THREE.CylinderGeometry(0.18, 0.34, 2.2, 8);
geoTrunk.translate(0, 1.1, 0);
const geoBranch = new THREE.CylinderGeometry(0.08, 0.14, 1.6, 6);
geoBranch.translate(0, 0.8, 0);
const geoCanopyPuff = new THREE.IcosahedronGeometry(1.05, 1);
const geoCone = new THREE.ConeGeometry(0.85, 2.2, 8);
const geoBush = new THREE.DodecahedronGeometry(0.55, 1);
const geoBloomSphere = new THREE.IcosahedronGeometry(0.14, 1);
const geoThinStem = new THREE.CylinderGeometry(0.025, 0.035, 0.85, 5);
geoThinStem.translate(0, 0.425, 0);
const geoSpike = new THREE.ConeGeometry(0.065, 0.32, 6);
const geoDisc = new THREE.CylinderGeometry(0.32, 0.32, 0.08, 12);
const geoPetal = new THREE.BoxGeometry(0.12, 0.02, 0.24);
const geoLeafBlade = new THREE.ConeGeometry(0.14, 0.65, 4);
const geoPad = new THREE.CylinderGeometry(0.45, 0.45, 0.03, 14, 1, false, 0.2, Math.PI * 1.84);
const geoCupPetal = new THREE.SphereGeometry(0.12, 7, 6, 0, Math.PI * 2, 0, Math.PI * 0.65);
const geoMushCap = new THREE.ConeGeometry(0.16, 0.13, 8);
const geoMushStem = new THREE.CylinderGeometry(0.035, 0.055, 0.22, 6);
geoMushStem.translate(0, 0.11, 0);

function buildSpeciesVisual(
  speciesId: SpeciesId,
  assets: FloraAssets,
  isSoftwareGl: boolean,
  seed: number,
): { visual: THREE.Group; hitScale: [number, number] } {
  const g = new THREE.Group();
  const cast = !isSoftwareGl;

  switch (speciesId) {
    case 'cherry_blossom': {
      const trunk = new THREE.Mesh(geoTrunk, assets.barkMat);
      trunk.scale.set(1.15, 1.15, 1.15);
      trunk.castShadow = cast;
      g.add(trunk);

      const branchOffsets: [number, number, number, number, number][] = [
        [0, 1.8, 0, 0.55, 0.4],
        [0, 1.9, 0, -0.5, 2.3],
        [0, 2.0, 0, 0.48, 4.2],
      ];
      const puffCoords: [number, number, number, number][] = [
        [0, 3.6, 0, 1.45],
        [-1.15, 3.1, 0.7, 1.15],
        [1.1, 3.2, -0.6, 1.2],
        [0.45, 3.3, 1.05, 1.05],
        [-0.55, 3.2, -1.0, 1.1],
      ];
      for (const [bx, by, bz, tilt, yaw] of branchOffsets) {
        const br = new THREE.Mesh(geoBranch, assets.barkMat);
        br.position.set(bx, by, bz);
        br.rotation.set(tilt, yaw, 0);
        br.castShadow = cast;
        g.add(br);
      }
      puffCoords.forEach(([px, py, pz, ps], i) => {
        const puff = new THREE.Mesh(
          geoCanopyPuff,
          i % 2 === 0 ? assets.sakuraMatA : assets.sakuraMatB,
        );
        puff.position.set(px, py, pz);
        puff.scale.set(ps * 1.15, ps * 0.78, ps * 1.15);
        puff.castShadow = cast;
        puff.receiveShadow = true;
        g.add(puff);
      });
      return { visual: g, hitScale: [1.5, 2.2] };
    }

    case 'weeping_willow': {
      const trunk = new THREE.Mesh(geoTrunk, assets.barkMat);
      trunk.scale.set(1.25, 1.28, 1.25);
      trunk.castShadow = cast;
      g.add(trunk);

      const crownOffsets: [number, number, number, number][] = [
        [0, 3.65, 0, 1.35],
        [-0.85, 3.35, 0.45, 0.95],
        [0.85, 3.4, -0.45, 1.0],
        [0.2, 3.45, 0.85, 0.9],
      ];
      for (const [cx, cy, cz, cs] of crownOffsets) {
        const crown = new THREE.Mesh(geoCanopyPuff, assets.willowFrondMat);
        crown.position.set(cx, cy, cz);
        crown.scale.set(cs * 1.15, cs * 0.72, cs * 1.15);
        crown.castShadow = cast;
        g.add(crown);
      }

      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2;
        const rad = 1.05 + (i % 2) * 0.38;
        const frond = new THREE.Mesh(geoLeafBlade, assets.willowFrondMat);
        frond.position.set(Math.cos(a) * rad, 2.25 + (i % 3) * 0.16, Math.sin(a) * rad);
        frond.scale.set(1.4, 2.7 + (i % 3) * 0.4, 0.65);
        frond.rotation.x = Math.PI;
        frond.rotation.y = -a;
        frond.rotation.z = 0.08;
        frond.castShadow = cast;
        g.add(frond);
      }
      return { visual: g, hitScale: [1.6, 2.2] };
    }

    case 'cypress': {
      const stem = new THREE.Mesh(geoTrunk, assets.barkMat);
      stem.scale.set(0.6, 0.7, 0.6);
      g.add(stem);

      for (let i = 0; i < 5; i++) {
        const tier = new THREE.Mesh(geoCone, assets.cypressMat);
        const s = 0.92 - i * 0.14;
        tier.position.y = 1.4 + i * 0.85;
        tier.scale.set(s, 0.85, s);
        tier.castShadow = cast;
        tier.receiveShadow = true;
        g.add(tier);
      }
      return { visual: g, hitScale: [0.9, 2.4] };
    }

    case 'english_rose': {
      const bushCoords: [number, number, number, number][] = [
        [0, 0.42, 0, 1.0],
        [-0.28, 0.36, 0.2, 0.75],
        [0.28, 0.38, -0.18, 0.78],
      ];
      for (const [x, y, z, s] of bushCoords) {
        const m = new THREE.Mesh(geoBush, assets.leafMatDark);
        m.position.set(x, y, z);
        m.scale.setScalar(s);
        m.castShadow = cast;
        m.receiveShadow = true;
        g.add(m);
      }
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2 + seed * 0.1;
        const r = i === 0 ? 0.08 : 0.34 + (i % 2) * 0.14;
        const rose = new THREE.Mesh(
          geoBloomSphere,
          i % 2 === 0 ? assets.roseMatA : assets.roseMatB,
        );
        rose.position.set(Math.cos(a) * r, 0.56 + (i % 3) * 0.14, Math.sin(a) * r);
        rose.scale.setScalar(0.75 + (i % 2) * 0.25);
        g.add(rose);
      }
      return { visual: g, hitScale: [0.85, 0.75] };
    }

    case 'lavender': {
      const tuft = new THREE.Mesh(geoBush, assets.leafMatLight);
      tuft.position.set(0, 0.2, 0);
      tuft.scale.set(0.65, 0.42, 0.65);
      g.add(tuft);

      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const r = 0.08 + (i % 3) * 0.08;
        const stalk = new THREE.Mesh(geoThinStem, assets.leafMatLight);
        stalk.position.set(Math.cos(a) * r, 0.1, Math.sin(a) * r);
        stalk.scale.set(0.7, 0.65, 0.7);
        stalk.rotation.set(Math.sin(a) * 0.18, 0, -Math.cos(a) * 0.18);

        const spike = new THREE.Mesh(geoSpike, assets.lavenderMat);
        spike.position.set(
          Math.cos(a) * (r + 0.08),
          0.65 + (i % 2) * 0.06,
          Math.sin(a) * (r + 0.08),
        );
        spike.rotation.copy(stalk.rotation);
        g.add(stalk, spike);
      }
      return { visual: g, hitScale: [0.6, 0.65] };
    }

    case 'sunflower': {
      const stalk = new THREE.Mesh(geoThinStem, assets.stemMat);
      stalk.scale.set(1.5, 1.55, 1.5);
      stalk.castShadow = cast;
      g.add(stalk);

      for (const side of [-1, 1]) {
        const leaf = new THREE.Mesh(geoLeafBlade, assets.leafMatMid);
        leaf.position.set(side * 0.16, 0.55 + side * 0.12, 0);
        leaf.rotation.z = side * -1.05;
        leaf.scale.set(0.8, 0.75, 0.4);
        g.add(leaf);
      }

      const head = new THREE.Group();
      head.position.set(0, 1.32, 0.06);
      head.rotation.x = 0.35;
      const core = new THREE.Mesh(geoDisc, assets.sunflowerCoreMat);
      core.rotation.x = Math.PI / 2;
      core.scale.set(0.75, 1, 0.75);
      head.add(core);

      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        const petal = new THREE.Mesh(geoPetal, assets.sunflowerPetalMat);
        petal.position.set(Math.cos(a) * 0.28, Math.sin(a) * 0.28, 0);
        petal.rotation.z = a + Math.PI / 2;
        petal.rotation.x = Math.PI / 2;
        head.add(petal);
      }
      g.add(head);
      return { visual: g, hitScale: [0.65, 1.0] };
    }

    case 'tulip': {
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2 + 0.4;
        const ox = Math.cos(a) * 0.12;
        const oz = Math.sin(a) * 0.12;

        const leaf = new THREE.Mesh(geoLeafBlade, assets.leafMatMid);
        leaf.position.set(ox * 1.3, 0.22, oz * 1.3);
        leaf.rotation.z = -ox * 1.4;
        leaf.scale.set(0.75, 0.7, 0.35);

        const stem = new THREE.Mesh(geoThinStem, assets.stemMat);
        stem.position.set(ox, 0, oz);
        stem.scale.set(0.85, 0.68 + (i % 2) * 0.1, 0.85);

        const cup = new THREE.Mesh(
          geoCupPetal,
          i % 2 === 0 ? assets.tulipMatA : assets.tulipMatB,
        );
        cup.position.set(ox, 0.62 + (i % 2) * 0.08, oz);
        cup.rotation.x = Math.PI;
        g.add(leaf, stem, cup);
      }
      return { visual: g, hitScale: [0.55, 0.6] };
    }

    case 'sacred_lotus': {
      const padOffsets: [number, number, number, number][] = [
        [0, 0.02, 0, 1.0],
        [-0.45, 0.025, 0.28, 0.72],
        [0.42, 0.022, -0.22, 0.65],
      ];
      padOffsets.forEach(([px, py, pz, ps], i) => {
        const pad = new THREE.Mesh(geoPad, assets.lotusPadMat);
        pad.position.set(px, py, pz);
        pad.rotation.y = i * 2.1;
        pad.scale.setScalar(ps);
        pad.receiveShadow = true;
        g.add(pad);
      });

      const flower = new THREE.Group();
      flower.position.set(0.05, 0.12, 0.05);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const p = new THREE.Mesh(geoCupPetal, assets.lotusPetalMat);
        p.position.set(Math.cos(a) * 0.08, 0.04, Math.sin(a) * 0.08);
        p.rotation.set(Math.sin(a) * 0.5, a, -Math.cos(a) * 0.5);
        p.scale.set(0.85, 1.15, 0.65);
        flower.add(p);
      }
      const center = new THREE.Mesh(geoBloomSphere, assets.sunflowerPetalMat);
      center.scale.setScalar(0.5);
      center.position.y = 0.08;
      flower.add(center);
      g.add(flower);
      return { visual: g, hitScale: [0.85, 0.45] };
    }

    case 'woodland_fern': {
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const frond = new THREE.Mesh(geoLeafBlade, assets.fernMat);
        frond.position.set(Math.cos(a) * 0.24, 0.22, Math.sin(a) * 0.24);
        frond.rotation.y = -a;
        frond.rotation.z = -1.05;
        frond.scale.set(0.9, 1.05, 0.32);
        frond.castShadow = cast;
        g.add(frond);
      }
      return { visual: g, hitScale: [0.75, 0.5] };
    }

    case 'forest_mushroom': {
      const tuft = new THREE.Mesh(geoBush, assets.leafMatDark);
      tuft.position.set(0, 0.08, 0);
      tuft.scale.set(0.55, 0.22, 0.55);
      g.add(tuft);

      const mushOffsets: [number, number, number][] = [
        [0, 0, 1.0],
        [-0.18, 0.14, 0.78],
        [0.19, 0.11, 0.85],
        [0.06, -0.18, 0.66],
      ];
      for (const [mx, mz, ms] of mushOffsets) {
        const stem = new THREE.Mesh(geoMushStem, assets.mushroomStemMat);
        stem.position.set(mx, 0, mz);
        stem.scale.setScalar(ms);
        const cap = new THREE.Mesh(geoMushCap, assets.mushroomCapMat);
        cap.position.set(mx, 0.22 * ms, mz);
        cap.scale.set(ms, ms, ms);
        g.add(stem, cap);
      }
      return { visual: g, hitScale: [0.55, 0.4] };
    }
  }
}

export function getPlantAnchorY(plant: GardenPlant): number {
  if (plant.speciesId === 'sacred_lotus') {
    return WATER_LEVEL;
  }
  const baseH = groundHeightAt(plant.x, plant.z);
  if (isInPlanterBed(plant.x, plant.z)) {
    return baseH + 0.49;
  }
  return baseH;
}

export function createPlantGroup(
  plant: GardenPlant,
  assets: FloraAssets,
  isSoftwareGl: boolean,
): { group: THREE.Group; hitMesh: THREE.Mesh; visualGroup: THREE.Group } {
  const root = new THREE.Group();
  const y = getPlantAnchorY(plant);
  root.position.set(plant.x, y, plant.z);
  root.rotation.y = plant.rotation;

  const { visual, hitScale } = buildSpeciesVisual(
    plant.speciesId,
    assets,
    isSoftwareGl,
    plant.seed,
  );
  const scaleFactor = 0.35 + 0.65 * plant.growth;
  visual.scale.setScalar(scaleFactor);
  root.add(visual);

  // Contact shadow grounding (for land plants)
  if (plant.speciesId !== 'sacred_lotus') {
    const shadow = new THREE.Mesh(assets.shadowDiscGeo, assets.shadowDiscMat);
    shadow.position.y = 0.025;
    shadow.scale.setScalar(hitScale[0] * (0.55 + 0.45 * plant.growth));
    root.add(shadow);
  }

  // Dedicated invisible hit proxy for fast, accurate raycasting
  const hitMesh = new THREE.Mesh(assets.hitCylinderGeo, assets.hitMat);
  hitMesh.scale.set(hitScale[0], hitScale[1], hitScale[0]);
  hitMesh.userData.plantId = plant.id;
  root.add(hitMesh);

  root.userData = {
    plantId: plant.id,
    speciesId: plant.speciesId,
    swayPhase: (plant.seed % 1000) / 150,
    targetGrowth: plant.growth,
    currentGrowth: plant.growth,
  };

  return { group: root, hitMesh, visualGroup: visual };
}
