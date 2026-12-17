export type SpeciesId =
  | 'cherry_blossom'
  | 'weeping_willow'
  | 'cypress'
  | 'english_rose'
  | 'lavender'
  | 'sunflower'
  | 'tulip'
  | 'sacred_lotus'
  | 'woodland_fern'
  | 'forest_mushroom';

export type PlantCategory = 'tree' | 'shrub' | 'flower' | 'aquatic' | 'woodland';

export type GardenTool = 'inspect' | 'plant' | 'water' | 'prune';

export type TimeOfDay = 'dawn' | 'noon' | 'golden' | 'night';

export type WeatherMode = 'clear' | 'breeze' | 'rain';

export type CameraPresetId =
  | 'overview'
  | 'pond'
  | 'grove'
  | 'terrace'
  | 'pergola'
  | 'stroll';

export interface SpeciesDef {
  id: SpeciesId;
  name: string;
  scientificName: string;
  category: PlantCategory;
  description: string;
  sunlight: string;
  waterDemand: number; // moisture drain per minute
  minSpacing: number;
  baseScale: number;
  primaryHex: string;
  accentHex: string;
  aquaticOnly?: boolean;
}

export interface GardenPlant {
  id: string;
  speciesId: SpeciesId;
  x: number;
  z: number;
  rotation: number;
  growth: number; // 0.15 (seedling) -> 1.0 (full bloom)
  moisture: number; // 0.0 -> 1.0
  seed: number;
  plantedAt: number;
  isOriginal?: boolean;
}

export interface GardenStats {
  totalPlants: number;
  speciesCount: number;
  bloomingCount: number;
  averageMoisturePct: number;
  biodiversityScore: number;
}

export interface GardenState {
  plants: GardenPlant[];
  timeOfDay: TimeOfDay;
  weather: WeatherMode;
  autoGrow: boolean;
  nextIdCounter: number;
}

export interface AtmosphereConfig {
  timeOfDay: TimeOfDay;
  label: string;
  skyTop: string;
  skyHorizon: string;
  fogColor: string;
  fogDensity: number;
  sunPosition: [number, number, number];
  sunColor: string;
  sunIntensity: number;
  hemiSkyColor: string;
  hemiGroundColor: string;
  hemiIntensity: number;
  ambientIntensity: number;
  lanternIntensity: number;
  fireflyOpacity: number;
  starsOpacity: number;
  exposure: number;
}

export interface CameraPreset {
  id: CameraPresetId;
  label: string;
  description: string;
  position: [number, number, number];
  target: [number, number, number];
}

export interface PlacementValidation {
  valid: boolean;
  reason?: string;
}
