import { createOriginalGardenPlants, SPECIES_CATALOG } from './catalog';
import { validatePlantPlacement } from './terrain';
import type {
  AtmosphereConfig,
  GardenPlant,
  GardenState,
  GardenStats,
  PlacementValidation,
  SpeciesId,
  TimeOfDay,
  WeatherMode,
} from './types';

export const GARDEN_STORAGE_KEY = 'verdant_sanctuary_garden_v1';

export function createInitialGardenState(): GardenState {
  return {
    plants: createOriginalGardenPlants(),
    timeOfDay: 'golden',
    weather: 'breeze',
    autoGrow: true,
    nextIdCounter: 1,
  };
}

export function plantSpecimen(
  state: GardenState,
  speciesId: SpeciesId,
  x: number,
  z: number,
  seed?: number,
): { state: GardenState; plant?: GardenPlant; validation: PlacementValidation } {
  const def = SPECIES_CATALOG[speciesId];
  const validation = validatePlantPlacement(
    speciesId,
    x,
    z,
    def.minSpacing,
    state.plants,
    Boolean(def.aquaticOnly),
  );

  if (!validation.valid) {
    return { state, validation };
  }

  const resolvedSeed = seed ?? Math.floor(Math.abs(Math.sin(x * 12.9898 + z * 78.233 + state.nextIdCounter) * 43758.5453));
  const newPlant: GardenPlant = {
    id: `plant-${state.nextIdCounter}`,
    speciesId,
    x: Number(x.toFixed(2)),
    z: Number(z.toFixed(2)),
    rotation: (resolvedSeed % 628) / 100,
    growth: 0.25,
    moisture: 1.0,
    seed: resolvedSeed,
    plantedAt: Date.now(),
    isOriginal: false,
  };

  return {
    state: {
      ...state,
      plants: [...state.plants, newPlant],
      nextIdCounter: state.nextIdCounter + 1,
    },
    plant: newPlant,
    validation,
  };
}

export function waterPlant(state: GardenState, plantId: string): GardenState {
  let changed = false;
  const plants = state.plants.map((p) => {
    if (p.id !== plantId) return p;
    changed = true;
    const boostedMoisture = Math.min(1, p.moisture + 0.45);
    const boostedGrowth = Math.min(1, p.growth + (p.growth < 1 ? 0.22 : 0));
    return {
      ...p,
      moisture: Number(boostedMoisture.toFixed(3)),
      growth: Number(boostedGrowth.toFixed(3)),
    };
  });
  return changed ? { ...state, plants } : state;
}

export function waterAllPlants(state: GardenState): GardenState {
  return {
    ...state,
    plants: state.plants.map((p) => ({
      ...p,
      moisture: 1.0,
      growth: Math.min(1, Number((p.growth + 0.12).toFixed(3))),
    })),
  };
}

export function pruneOrRemovePlant(
  state: GardenState,
  plantId: string,
): { state: GardenState; action: 'pruned' | 'removed' | 'none' } {
  const target = state.plants.find((p) => p.id === plantId);
  if (!target) {
    return { state, action: 'none' };
  }
  // If user-planted or grown fully, allow trimming back or removing
  if (target.growth >= 0.95 && target.isOriginal) {
    return {
      state: {
        ...state,
        plants: state.plants.map((p) => (p.id === plantId ? { ...p, growth: 0.68 } : p)),
      },
      action: 'pruned',
    };
  }
  return {
    state: {
      ...state,
      plants: state.plants.filter((p) => p.id !== plantId),
    },
    action: 'removed',
  };
}

export function advanceGardenTick(state: GardenState, dtSeconds: number): GardenState {
  if (dtSeconds <= 0) return state;
  const dtMinutes = dtSeconds / 60;
  const isRaining = state.weather === 'rain';

  let anyChanged = false;
  const nextPlants = state.plants.map((plant) => {
    const def = SPECIES_CATALOG[plant.speciesId];
    let nextMoisture = plant.moisture;
    if (def.aquaticOnly) {
      nextMoisture = 1.0;
    } else if (isRaining) {
      nextMoisture = Math.min(1, plant.moisture + 0.18 * dtMinutes);
    } else {
      nextMoisture = Math.max(0.2, plant.moisture - def.waterDemand * 0.25 * dtMinutes);
    }

    let nextGrowth = plant.growth;
    if (state.autoGrow && plant.growth < 1.0) {
      const hydrationFactor = 0.4 + 0.8 * nextMoisture;
      nextGrowth = Math.min(1.0, plant.growth + 0.14 * hydrationFactor * dtMinutes);
    }

    if (
      Math.abs(nextMoisture - plant.moisture) > 1e-4 ||
      Math.abs(nextGrowth - plant.growth) > 1e-4
    ) {
      anyChanged = true;
      return {
        ...plant,
        moisture: Number(nextMoisture.toFixed(4)),
        growth: Number(nextGrowth.toFixed(4)),
      };
    }
    return plant;
  });

  return anyChanged ? { ...state, plants: nextPlants } : state;
}

export function computeGardenStats(plants: GardenPlant[]): GardenStats {
  if (plants.length === 0) {
    return {
      totalPlants: 0,
      speciesCount: 0,
      bloomingCount: 0,
      averageMoisturePct: 0,
      biodiversityScore: 0,
    };
  }

  const distinct = new Set<SpeciesId>();
  let bloomingCount = 0;
  let moistureSum = 0;

  for (const p of plants) {
    distinct.add(p.speciesId);
    if (p.growth >= 0.8) bloomingCount++;
    moistureSum += p.moisture;
  }

  const speciesCount = distinct.size;
  const averageMoisturePct = Math.round((moistureSum / plants.length) * 100);
  const biodiversityScore = Math.min(
    100,
    Math.round((speciesCount / 10) * 60 + Math.min(1, plants.length / 50) * 40),
  );

  return {
    totalPlants: plants.length,
    speciesCount,
    bloomingCount,
    averageMoisturePct,
    biodiversityScore,
  };
}

const ATMOSPHERE_PRESETS: Record<TimeOfDay, AtmosphereConfig> = {
  dawn: {
    timeOfDay: 'dawn',
    label: 'Morning Dawn',
    skyTop: '#4e779c',
    skyHorizon: '#f2c1a4',
    fogColor: '#e7c6b3',
    fogDensity: 0.0085,
    sunPosition: [42, 16, -24],
    sunColor: '#ffd1a6',
    sunIntensity: 2.1,
    hemiSkyColor: '#a7c5e8',
    hemiGroundColor: '#566448',
    hemiIntensity: 0.85,
    ambientIntensity: 0.35,
    lanternIntensity: 0.8,
    fireflyOpacity: 0.25,
    starsOpacity: 0.12,
    exposure: 1.08,
  },
  noon: {
    timeOfDay: 'noon',
    label: 'Midday Sun',
    skyTop: '#4688c6',
    skyHorizon: '#c5e2ef',
    fogColor: '#c3dfeb',
    fogDensity: 0.006,
    sunPosition: [22, 48, 18],
    sunColor: '#fff6e0',
    sunIntensity: 2.75,
    hemiSkyColor: '#b3dcff',
    hemiGroundColor: '#5a6e43',
    hemiIntensity: 0.95,
    ambientIntensity: 0.4,
    lanternIntensity: 0.0,
    fireflyOpacity: 0.0,
    starsOpacity: 0.0,
    exposure: 1.05,
  },
  golden: {
    timeOfDay: 'golden',
    label: 'Golden Hour',
    skyTop: '#3c6799',
    skyHorizon: '#f2c185',
    fogColor: '#cfbe9f',
    fogDensity: 0.0058,
    sunPosition: [-36, 18, 22],
    sunColor: '#ffc985',
    sunIntensity: 2.35,
    hemiSkyColor: '#a6c6eb',
    hemiGroundColor: '#485936',
    hemiIntensity: 0.72,
    ambientIntensity: 0.28,
    lanternIntensity: 1.0,
    fireflyOpacity: 0.35,
    starsOpacity: 0.06,
    exposure: 1.06,
  },
  night: {
    timeOfDay: 'night',
    label: 'Moonlit Night',
    skyTop: '#071124',
    skyHorizon: '#162b47',
    fogColor: '#102036',
    fogDensity: 0.0095,
    sunPosition: [-24, 34, -22],
    sunColor: '#8eb8f5',
    sunIntensity: 0.65,
    hemiSkyColor: '#213d63',
    hemiGroundColor: '#101c15',
    hemiIntensity: 0.38,
    ambientIntensity: 0.14,
    lanternIntensity: 3.2,
    fireflyOpacity: 1.0,
    starsOpacity: 1.0,
    exposure: 1.0,
  },
};

export function getAtmosphereConfig(
  timeOfDay: TimeOfDay,
  weather: WeatherMode,
): AtmosphereConfig {
  const base = ATMOSPHERE_PRESETS[timeOfDay];
  if (weather !== 'rain') {
    return base;
  }
  return {
    ...base,
    skyTop: timeOfDay === 'night' ? '#080e1a' : '#536778',
    skyHorizon: timeOfDay === 'night' ? '#172334' : '#96a9b6',
    fogColor: timeOfDay === 'night' ? '#152030' : '#8ea1ae',
    fogDensity: base.fogDensity + 0.0055,
    sunIntensity: base.sunIntensity * 0.55,
    hemiIntensity: base.hemiIntensity * 0.9,
  };
}

export function serializeGardenState(state: GardenState): string {
  return JSON.stringify(state);
}

export function deserializeGardenState(raw: string | null): GardenState | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<GardenState>;
    if (!Array.isArray(parsed.plants)) return null;
    const validPlants = parsed.plants.filter(
      (p): p is GardenPlant =>
        Boolean(p) &&
        typeof p.id === 'string' &&
        typeof p.speciesId === 'string' &&
        p.speciesId in SPECIES_CATALOG &&
        typeof p.x === 'number' &&
        typeof p.z === 'number' &&
        typeof p.growth === 'number' &&
        typeof p.moisture === 'number',
    );
    if (validPlants.length === 0 && parsed.plants.length > 0) {
      return null;
    }
    const timeOfDay: TimeOfDay =
      parsed.timeOfDay === 'dawn' ||
      parsed.timeOfDay === 'noon' ||
      parsed.timeOfDay === 'golden' ||
      parsed.timeOfDay === 'night'
        ? parsed.timeOfDay
        : 'golden';
    const weather: WeatherMode =
      parsed.weather === 'clear' || parsed.weather === 'breeze' || parsed.weather === 'rain'
        ? parsed.weather
        : 'breeze';
    return {
      plants: validPlants,
      timeOfDay,
      weather,
      autoGrow: typeof parsed.autoGrow === 'boolean' ? parsed.autoGrow : true,
      nextIdCounter:
        typeof parsed.nextIdCounter === 'number' && parsed.nextIdCounter > 0
          ? parsed.nextIdCounter
          : validPlants.length + 1,
    };
  } catch {
    return null;
  }
}
