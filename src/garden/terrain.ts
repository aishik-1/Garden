import type { GardenPlant, PlacementValidation, SpeciesId } from './types';

export const WATER_LEVEL = -0.14;
export const SANCTUARY_RADIUS = 32;
export const WORLD_RADIUS = 95;

// Pond center and organic kidney-shaped basin math
export const POND_CENTER_X = 0;
export const POND_CENTER_Z = -2;

/**
 * Signed distance-like normalized radius inside the pond.
 * Values < 1.0 are inside the pond water basin.
 */
export function pondNormalizedRadius(x: number, z: number): number {
  const dx = x - POND_CENTER_X;
  const dz = z - POND_CENTER_Z;
  // Subtle kidney lobe warping so the pond feels organic rather than a stiff circle
  const angle = Math.atan2(dz, dx);
  const lobeWarp = 1 + 0.14 * Math.cos(angle * 2 - 0.5) + 0.08 * Math.sin(angle * 3 + 0.4);
  const rx = 7.4 * lobeWarp;
  const rz = 5.1 * lobeWarp;
  return Math.sqrt((dx * dx) / (rx * rx) + (dz * dz) / (rz * rz));
}

export function isInPond(x: number, z: number): boolean {
  return pondNormalizedRadius(x, z) < 0.96;
}

/**
 * Returns true when (x, z) lies on the arched wooden footbridge over the pond.
 */
export function isOnBridge(x: number, z: number): boolean {
  return Math.abs(x) <= 5.8 && Math.abs(z - POND_CENTER_Z) <= 1.25;
}

/**
 * Bridge deck height at x along z = POND_CENTER_Z.
 */
export function bridgeHeightAt(x: number): number {
  const t = Math.max(-1, Math.min(1, x / 5.6));
  return 0.12 + 0.85 * (1 - t * t);
}

// Raised cedar planter boxes in the East Herb & Flower Terrace
export const PLANTER_BEDS = [
  { x: 14.5, z: 3.5, halfW: 2.3, halfD: 3.6 },
  { x: 14.5, z: -5.5, halfW: 2.3, halfD: 3.6 },
] as const;

export function isInPlanterBed(x: number, z: number): boolean {
  for (const bed of PLANTER_BEDS) {
    if (Math.abs(x - bed.x) <= bed.halfW && Math.abs(z - bed.z) <= bed.halfD) {
      return true;
    }
  }
  return false;
}

/**
 * Distance to the main winding garden flagstone pathways.
 */
export function distanceToPath(x: number, z: number): number {
  // 1. South-to-North central axis from entrance (0, 24) to pergola (0, -18),
  //    curving smoothly around the east/west side of the pond
  let minD = Infinity;

  // South approach path (z from 7 to 25)
  if (z >= 5.5 && z <= 26) {
    const cx = Math.sin((z - 6) * 0.18) * 1.1;
    minD = Math.min(minD, Math.abs(x - cx));
  }

  // Ring path encircling the pond
  const pNorm = pondNormalizedRadius(x, z);
  const approxRingDist = Math.abs(pNorm - 1.22) * 6.2;
  minD = Math.min(minD, approxRingDist);

  // North spur from pond ring to pergola (z from -9 to -17)
  if (z <= -8 && z >= -18.5) {
    const cx = Math.sin((z + 9) * 0.2) * 0.6;
    minD = Math.min(minD, Math.abs(x - cx));
  }

  // West spur toward Blossom Grove (x from -6 to -16, z around -4..-7)
  if (x <= -5.5 && x >= -16.5) {
    const cz = -3.5 + (x + 6) * 0.22;
    minD = Math.min(minD, Math.abs(z - cz));
  }

  // East spur toward Herb & Flower Terrace (x from 6 to 15, z around -1)
  if (x >= 5.5 && x <= 14.5) {
    const cz = -1.0 + Math.sin((x - 6) * 0.25) * 0.5;
    minD = Math.min(minD, Math.abs(z - cz));
  }

  return minD;
}

export function isOnPath(x: number, z: number): boolean {
  return distanceToPath(x, z) < 1.32;
}

/**
 * Pergola stone terrace pad centered at (0, -18.5)
 */
export function isOnPergolaDeck(x: number, z: number): boolean {
  const dx = x;
  const dz = z + 18.5;
  return dx * dx + dz * dz <= 4.3 * 4.3;
}

/**
 * Continuous heightfield for the entire botanical garden and surrounding valley hills.
 * Everything placed on land sits flush on groundHeightAt(x, z).
 */
export function groundHeightAt(x: number, z: number): number {
  const r = Math.sqrt(x * x + z * z);

  // Pond basin depression
  const pNorm = pondNormalizedRadius(x, z);
  let pondDip = 0;
  if (pNorm < 1.15) {
    const t = Math.max(0, 1 - pNorm / 1.15);
    pondDip = -1.15 * t * t * (3 - 2 * t);
  }

  // Gentle micro-undulation across the lawn (0 outside paths/pond)
  const gentleLawn =
    Math.sin(x * 0.14) * Math.cos(z * 0.13) * 0.12 +
    Math.sin(x * 0.06 + z * 0.08) * 0.08;

  // Pergola raised stone terrace plateau
  const dPergola = Math.sqrt(x * x + (z + 18.5) * (z + 18.5));
  let pergolaRise = 0;
  if (dPergola < 6.5) {
    const t = Math.max(0, 1 - Math.max(0, dPergola - 3.8) / 2.7);
    pergolaRise = 0.24 * t * t * (3 - 2 * t);
  }

  // Surrounding valley hills beyond the sanctuary perimeter (r > 29m)
  let outerHills = 0;
  if (r > 29) {
    const t = Math.min(1, (r - 29) / 42);
    const hillNoise =
      1.0 +
      0.38 * Math.sin(x * 0.09 + 0.5) * Math.cos(z * 0.08 - 0.3) +
      0.22 * Math.cos(x * 0.15 - z * 0.11);
    outerHills = t * t * 9.5 * hillNoise;
  }

  // Flatten paths & planter areas smoothly
  const pathFlatness = isOnPath(x, z) || isOnPergolaDeck(x, z) ? 0.15 : 1.0;

  return gentleLawn * pathFlatness * (pNorm < 1.25 ? 0.2 : 1) + pondDip + pergolaRise + outerHills;
}

export type SurfaceType =
  | 'water'
  | 'bridge'
  | 'path'
  | 'pergola'
  | 'planter'
  | 'lawn'
  | 'perimeter';

export function getSurfaceType(x: number, z: number): SurfaceType {
  if (isOnBridge(x, z)) return 'bridge';
  if (isInPond(x, z)) return 'water';
  if (isOnPergolaDeck(x, z)) return 'pergola';
  if (isInPlanterBed(x, z)) return 'planter';
  if (isOnPath(x, z)) return 'path';
  const r = Math.sqrt(x * x + z * z);
  if (r > SANCTUARY_RADIUS) return 'perimeter';
  return 'lawn';
}

export function validatePlantPlacement(
  speciesId: SpeciesId,
  x: number,
  z: number,
  minSpacing: number,
  existingPlants: GardenPlant[],
  aquaticOnly = false,
): PlacementValidation {
  const r = Math.sqrt(x * x + z * z);
  if (r > SANCTUARY_RADIUS - 1.2) {
    return { valid: false, reason: 'Outside the tended garden sanctuary boundary.' };
  }

  const surface = getSurfaceType(x, z);

  if (aquaticOnly) {
    if (surface !== 'water') {
      return { valid: false, reason: 'Sacred Lotus must be planted in the lily pond.' };
    }
    const pNorm = pondNormalizedRadius(x, z);
    if (pNorm < 0.22 || pNorm > 0.88) {
      return { valid: false, reason: 'Choose a calm shallow spot near the lily pads.' };
    }
  } else {
    if (surface === 'water') {
      return { valid: false, reason: 'Only aquatic plants grow in the pond.' };
    }
    if (surface === 'bridge') {
      return { valid: false, reason: 'Cannot plant on the wooden footbridge.' };
    }
    if (surface === 'path' || surface === 'pergola') {
      return { valid: false, reason: 'Keep stone walkways and the pergola deck clear.' };
    }
  }

  // Prevent giant trees inside raised cedar herb planters
  if (
    surface === 'planter' &&
    (speciesId === 'cherry_blossom' || speciesId === 'weeping_willow' || speciesId === 'cypress')
  ) {
    return { valid: false, reason: 'Trees need open lawn soil rather than raised herb boxes.' };
  }

  for (const existing of existingPlants) {
    const dx = existing.x - x;
    const dz = existing.z - z;
    const dist = Math.sqrt(dx * dx + dz * dz);
    if (dist < minSpacing) {
      return { valid: false, reason: 'Too close to an existing plant.' };
    }
  }

  return { valid: true };
}
