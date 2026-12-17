import type { CameraPreset, GardenPlant, SpeciesDef, SpeciesId } from './types';

export const SPECIES_CATALOG: Record<SpeciesId, SpeciesDef> = {
  cherry_blossom: {
    id: 'cherry_blossom',
    name: 'Cherry Blossom',
    scientificName: 'Prunus serrulata',
    category: 'tree',
    description: 'Sculpted dark bark canopy crowned with soft blush-pink sakura clusters that drift in the breeze.',
    sunlight: 'Full Sun',
    waterDemand: 0.03,
    minSpacing: 2.6,
    baseScale: 1.0,
    primaryHex: '#f6b8c9',
    accentHex: '#ffe3ec',
  },
  weeping_willow: {
    id: 'weeping_willow',
    name: 'Weeping Willow',
    scientificName: 'Salix babylonica',
    category: 'tree',
    description: 'Graceful arching branches draped in cascading sage-green fronds beside calm water.',
    sunlight: 'Partial Sun',
    waterDemand: 0.04,
    minSpacing: 2.8,
    baseScale: 1.0,
    primaryHex: '#6ea35a',
    accentHex: '#9ac97b',
  },
  cypress: {
    id: 'cypress',
    name: 'Mediterranean Cypress',
    scientificName: 'Cupressus sempervirens',
    category: 'tree',
    description: 'Slender evergreen spire framing garden vistas with deep emerald foliage.',
    sunlight: 'Full Sun',
    waterDemand: 0.02,
    minSpacing: 1.8,
    baseScale: 1.0,
    primaryHex: '#2e5d3b',
    accentHex: '#4b7d53',
  },
  english_rose: {
    id: 'english_rose',
    name: 'English Rose Bush',
    scientificName: 'Rosa gallica',
    category: 'shrub',
    description: 'Lush thorny foliage studded with layered crimson and blush rose blooms.',
    sunlight: 'Full Sun',
    waterDemand: 0.05,
    minSpacing: 1.15,
    baseScale: 1.0,
    primaryHex: '#d94862',
    accentHex: '#f78da7',
  },
  lavender: {
    id: 'lavender',
    name: 'French Lavender',
    scientificName: 'Lavandula angustifolia',
    category: 'flower',
    description: 'Aromatic violet-indigo flower spikes rising above silvery-sage foliage.',
    sunlight: 'Full Sun',
    waterDemand: 0.03,
    minSpacing: 0.85,
    baseScale: 1.0,
    primaryHex: '#8465c9',
    accentHex: '#b299eb',
  },
  sunflower: {
    id: 'sunflower',
    name: 'Giant Sunflower',
    scientificName: 'Helianthus annuus',
    category: 'flower',
    description: 'Tall sturdy stalks crowned with golden ray petals and warm umber seed discs.',
    sunlight: 'Full Sun',
    waterDemand: 0.06,
    minSpacing: 0.95,
    baseScale: 1.0,
    primaryHex: '#f2b729',
    accentHex: '#ffe066',
  },
  tulip: {
    id: 'tulip',
    name: 'Garden Tulip',
    scientificName: 'Tulipa gesneriana',
    category: 'flower',
    description: 'Cupped coral-amber and scarlet blossoms swaying cleanly over broad emerald leaves.',
    sunlight: 'Full Sun',
    waterDemand: 0.045,
    minSpacing: 0.75,
    baseScale: 1.0,
    primaryHex: '#ea6c48',
    accentHex: '#ffb076',
  },
  sacred_lotus: {
    id: 'sacred_lotus',
    name: 'Sacred Lotus',
    scientificName: 'Nelumbo nucifera',
    category: 'aquatic',
    description: 'Floating jade lily pads supporting luminous ivory-rose lotus blossoms on the pond.',
    sunlight: 'Full Sun',
    waterDemand: 0.0,
    minSpacing: 1.05,
    baseScale: 1.0,
    primaryHex: '#f7a8c4',
    accentHex: '#fff3f7',
    aquaticOnly: true,
  },
  woodland_fern: {
    id: 'woodland_fern',
    name: 'Woodland Fern',
    scientificName: 'Dryopteris filix-mas',
    category: 'woodland',
    description: 'Feathery arching chartreuse fronds thriving in dappled shade beneath trees.',
    sunlight: 'Shade',
    waterDemand: 0.04,
    minSpacing: 0.9,
    baseScale: 1.0,
    primaryHex: '#4f8f47',
    accentHex: '#84c269',
  },
  forest_mushroom: {
    id: 'forest_mushroom',
    name: 'Chanterelle Cluster',
    scientificName: 'Cantharellus cibarius',
    category: 'woodland',
    description: 'Warm amber-ochre woodland caps nestled in mossy soil beside stones and roots.',
    sunlight: 'Shade',
    waterDemand: 0.03,
    minSpacing: 0.75,
    baseScale: 1.0,
    primaryHex: '#d98c3f',
    accentHex: '#f4c57b',
  },
};

export const SPECIES_LIST: SpeciesDef[] = Object.values(SPECIES_CATALOG);

export const CAMERA_PRESETS: CameraPreset[] = [
  {
    id: 'overview',
    label: 'Overview',
    description: 'Sweeping sanctuary panorama',
    position: [19, 14, 24],
    target: [0, 1.2, -2],
  },
  {
    id: 'pond',
    label: 'Lily Pond',
    description: 'Arched bridge & sacred lotus',
    position: [8.5, 4.4, 7.8],
    target: [0, 0.4, -2],
  },
  {
    id: 'grove',
    label: 'Blossom Grove',
    description: 'Sakura trees & stone lanterns',
    position: [-8.2, 4.2, 6.2],
    target: [-14.5, 2.5, -5.5],
  },
  {
    id: 'terrace',
    label: 'Herb Terrace',
    description: 'Raised cedar planter beds',
    position: [22.5, 5.4, 6.5],
    target: [14.5, 0.8, -1.0],
  },
  {
    id: 'pergola',
    label: 'Pergola',
    description: 'Wisteria arbor & rose court',
    position: [6.8, 3.6, -10.5],
    target: [0, 1.8, -18.5],
  },
  {
    id: 'stroll',
    label: 'Walk Garden',
    description: 'WASD / Arrows eye-level stroll',
    position: [0, 1.75, 16.5],
    target: [0, 1.5, 6],
  },
];

interface RawPlantSeed {
  speciesId: SpeciesId;
  x: number;
  z: number;
  rotation?: number;
  growth?: number;
  moisture?: number;
}

const ORIGINAL_PLANT_LAYOUT: RawPlantSeed[] = [
  // Blossom Grove (West)
  { speciesId: 'cherry_blossom', x: -15.5, z: -5.5, rotation: 0.4, growth: 1.0, moisture: 0.88 },
  { speciesId: 'cherry_blossom', x: -18.5, z: 3.5, rotation: 1.8, growth: 0.96, moisture: 0.85 },
  { speciesId: 'cherry_blossom', x: -12.0, z: -13.5, rotation: 2.9, growth: 0.94, moisture: 0.86 },
  { speciesId: 'cherry_blossom', x: 11.5, z: -15.0, rotation: 0.9, growth: 0.95, moisture: 0.84 },
  // Pondside Weeping Willows
  { speciesId: 'weeping_willow', x: -9.8, z: 4.5, rotation: 0.7, growth: 1.0, moisture: 0.95 },
  { speciesId: 'weeping_willow', x: 9.6, z: -9.2, rotation: 2.4, growth: 0.98, moisture: 0.94 },
  // Framing Cypress Spires (North & Perimeter accents)
  { speciesId: 'cypress', x: -7.5, z: -22.5, rotation: 0.2, growth: 1.0, moisture: 0.82 },
  { speciesId: 'cypress', x: 7.5, z: -22.5, rotation: 1.1, growth: 1.0, moisture: 0.82 },
  { speciesId: 'cypress', x: -21.5, z: -13.0, rotation: 2.1, growth: 0.95, moisture: 0.8 },
  { speciesId: 'cypress', x: 21.5, z: -13.0, rotation: 0.5, growth: 0.97, moisture: 0.8 },
  { speciesId: 'cypress', x: -17.5, z: 16.0, rotation: 1.4, growth: 0.92, moisture: 0.8 },
  { speciesId: 'cypress', x: 18.0, z: 15.5, rotation: 2.6, growth: 0.93, moisture: 0.8 },

  // Sacred Lotus & Lily Pads inside the Pond
  { speciesId: 'sacred_lotus', x: -3.2, z: -3.6, rotation: 0.3, growth: 1.0, moisture: 1.0 },
  { speciesId: 'sacred_lotus', x: -4.4, z: -0.4, rotation: 1.7, growth: 0.95, moisture: 1.0 },
  { speciesId: 'sacred_lotus', x: 2.8, z: -3.9, rotation: 2.5, growth: 1.0, moisture: 1.0 },
  { speciesId: 'sacred_lotus', x: 3.8, z: 0.1, rotation: 0.8, growth: 0.92, moisture: 1.0 },
  { speciesId: 'sacred_lotus', x: -1.4, z: 1.2, rotation: 4.1, growth: 0.98, moisture: 1.0 },
  { speciesId: 'sacred_lotus', x: 1.6, z: 1.4, rotation: 5.2, growth: 0.9, moisture: 1.0 },

  // English Rose Bushes framing Pergola & South Entrance
  { speciesId: 'english_rose', x: -4.8, z: -16.5, rotation: 0.6, growth: 1.0, moisture: 0.86 },
  { speciesId: 'english_rose', x: 4.8, z: -16.5, rotation: 2.2, growth: 1.0, moisture: 0.86 },
  { speciesId: 'english_rose', x: -5.2, z: -20.5, rotation: 1.1, growth: 0.95, moisture: 0.84 },
  { speciesId: 'english_rose', x: 5.2, z: -20.5, rotation: 3.0, growth: 0.97, moisture: 0.84 },
  { speciesId: 'english_rose', x: -4.0, z: 14.2, rotation: 0.4, growth: 0.98, moisture: 0.85 },
  { speciesId: 'english_rose', x: 4.2, z: 14.5, rotation: 1.9, growth: 0.96, moisture: 0.85 },

  // French Lavender rows inside Raised Cedar Planter Bed 1 (South-East: x=14.5, z=3.5)
  { speciesId: 'lavender', x: 13.4, z: 1.4, rotation: 0.2, growth: 1.0, moisture: 0.84 },
  { speciesId: 'lavender', x: 13.4, z: 3.0, rotation: 1.1, growth: 0.98, moisture: 0.82 },
  { speciesId: 'lavender', x: 13.4, z: 4.6, rotation: 2.4, growth: 1.0, moisture: 0.85 },
  { speciesId: 'lavender', x: 13.4, z: 6.0, rotation: 0.8, growth: 0.92, moisture: 0.83 },
  { speciesId: 'lavender', x: 15.6, z: 1.5, rotation: 1.5, growth: 0.96, moisture: 0.84 },
  { speciesId: 'lavender', x: 15.6, z: 3.1, rotation: 2.8, growth: 1.0, moisture: 0.86 },

  // Tulips & Sunflowers in Raised Cedar Planter Bed 2 (North-East: x=14.5, z=-5.5)
  { speciesId: 'tulip', x: 13.3, z: -7.6, rotation: 0.4, growth: 1.0, moisture: 0.88 },
  { speciesId: 'tulip', x: 13.3, z: -6.2, rotation: 1.7, growth: 0.96, moisture: 0.86 },
  { speciesId: 'tulip', x: 13.3, z: -4.8, rotation: 2.9, growth: 1.0, moisture: 0.87 },
  { speciesId: 'tulip', x: 13.3, z: -3.4, rotation: 0.9, growth: 0.94, moisture: 0.85 },
  { speciesId: 'sunflower', x: 15.5, z: -7.3, rotation: 0.3, growth: 1.0, moisture: 0.85 },
  { speciesId: 'sunflower', x: 15.5, z: -5.5, rotation: 1.2, growth: 0.98, moisture: 0.86 },
  { speciesId: 'sunflower', x: 15.5, z: -3.7, rotation: 2.5, growth: 0.94, moisture: 0.83 },

  // Sunlit Sunflower Meadow Cluster (South-East Lawn)
  { speciesId: 'sunflower', x: 9.2, z: 11.0, rotation: 0.6, growth: 1.0, moisture: 0.82 },
  { speciesId: 'sunflower', x: 10.8, z: 12.2, rotation: 1.4, growth: 0.97, moisture: 0.8 },
  { speciesId: 'sunflower', x: 11.8, z: 10.2, rotation: 2.1, growth: 0.92, moisture: 0.83 },
  { speciesId: 'sunflower', x: 8.6, z: 13.2, rotation: 0.1, growth: 0.95, moisture: 0.81 },

  // South-West Tulip & Lavender Border
  { speciesId: 'tulip', x: -7.5, z: 11.2, rotation: 0.8, growth: 1.0, moisture: 0.85 },
  { speciesId: 'tulip', x: -9.0, z: 12.0, rotation: 1.9, growth: 0.95, moisture: 0.84 },
  { speciesId: 'tulip', x: -10.5, z: 10.8, rotation: 2.7, growth: 0.98, moisture: 0.86 },
  { speciesId: 'lavender', x: -8.2, z: 9.2, rotation: 0.5, growth: 1.0, moisture: 0.83 },
  { speciesId: 'lavender', x: -10.2, z: 8.6, rotation: 1.6, growth: 0.96, moisture: 0.82 },

  // Woodland Ferns & Mushrooms in the Shade of the Blossom Grove & Willows
  { speciesId: 'woodland_fern', x: -13.2, z: -4.2, rotation: 0.3, growth: 1.0, moisture: 0.9 },
  { speciesId: 'woodland_fern', x: -16.8, z: -7.5, rotation: 1.5, growth: 0.96, moisture: 0.88 },
  { speciesId: 'woodland_fern', x: -11.4, z: 3.4, rotation: 2.6, growth: 1.0, moisture: 0.92 },
  { speciesId: 'woodland_fern', x: 11.2, z: -10.5, rotation: 0.9, growth: 0.95, moisture: 0.9 },
  { speciesId: 'woodland_fern', x: -6.2, z: -13.5, rotation: 2.1, growth: 0.94, moisture: 0.89 },
  { speciesId: 'woodland_fern', x: 6.4, z: -13.8, rotation: 1.2, growth: 0.98, moisture: 0.88 },

  { speciesId: 'forest_mushroom', x: -14.8, z: -6.8, rotation: 0.4, growth: 1.0, moisture: 0.92 },
  { speciesId: 'forest_mushroom', x: -10.5, z: 5.8, rotation: 1.8, growth: 0.95, moisture: 0.91 },
  { speciesId: 'forest_mushroom', x: 10.6, z: -8.0, rotation: 2.7, growth: 1.0, moisture: 0.9 },
  { speciesId: 'forest_mushroom', x: -17.2, z: 2.2, rotation: 1.0, growth: 0.92, moisture: 0.89 },
];

export function createOriginalGardenPlants(): GardenPlant[] {
  return ORIGINAL_PLANT_LAYOUT.map((item, idx) => ({
    id: `orig-${idx + 1}`,
    speciesId: item.speciesId,
    x: item.x,
    z: item.z,
    rotation: item.rotation ?? ((idx * 1.618) % (Math.PI * 2)),
    growth: item.growth ?? 1.0,
    moisture: item.moisture ?? 0.85,
    seed: (idx + 1) * 9301 + 49297,
    plantedAt: 0,
    isOriginal: true,
  }));
}
