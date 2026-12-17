import test from 'node:test';
import assert from 'node:assert/strict';
import {
  advanceGardenTick,
  computeGardenStats,
  createInitialGardenState,
  deserializeGardenState,
  getAtmosphereConfig,
  plantSpecimen,
  pruneOrRemovePlant,
  serializeGardenState,
  waterPlant,
} from './simulation';
import { groundHeightAt, isInPond, isOnBridge, isOnPath } from './terrain';

test('initial curated garden contains diverse flora across all categories', () => {
  const state = createInitialGardenState();
  const stats = computeGardenStats(state.plants);
  assert.ok(stats.totalPlants >= 45, 'Original garden should have rich flora count');
  assert.equal(stats.speciesCount, 10, 'Original garden should showcase all 10 botanical species');
  assert.ok(stats.bloomingCount >= 40);
  assert.ok(stats.biodiversityScore >= 90);
});

test('terrain heightfield puts pond underwater and outer hills elevated', () => {
  assert.equal(isInPond(0, -2), true);
  assert.ok(groundHeightAt(0, -2) < -0.5, 'Pond bed should dip below water level');
  assert.equal(isOnBridge(0, -2), true);
  assert.equal(isOnPath(0, 14), true);
  assert.ok(groundHeightAt(48, 48) > 3.0, 'Outer perimeter hills should rise cleanly');
});

test('planting enforces aquatic vs terrestrial and spacing constraints', () => {
  let state = createInitialGardenState();

  // Attempting to plant a terrestrial rose inside the pond fails
  const badRose = plantSpecimen(state, 'english_rose', 0, -2);
  assert.equal(badRose.validation.valid, false);

  // Attempting to plant a lotus on dry lawn fails
  const badLotus = plantSpecimen(state, 'sacred_lotus', 6, 12);
  assert.equal(badLotus.validation.valid, false);

  // Planting a lotus in an open calm spot of the pond succeeds
  const goodLotus = plantSpecimen(state, 'sacred_lotus', -0.2, -4.2);
  assert.equal(goodLotus.validation.valid, true);
  assert.ok(goodLotus.plant);
  state = goodLotus.state;

  // Planting a sunflower on open lawn succeeds
  const goodSunflower = plantSpecimen(state, 'sunflower', 6.5, 11.5);
  assert.equal(goodSunflower.validation.valid, true);
  assert.ok(goodSunflower.plant);
  state = goodSunflower.state;

  // Planting right on top of the new sunflower fails spacing check
  const tooClose = plantSpecimen(state, 'tulip', 6.6, 11.5);
  assert.equal(tooClose.validation.valid, false);
});

test('watering and time ticks advance plant moisture and growth', () => {
  let state = createInitialGardenState();
  const planted = plantSpecimen(state, 'tulip', 6.8, 12.0, 42);
  assert.equal(planted.validation.valid, true);
  const newId = planted.plant!.id;
  state = planted.state;

  // Drain moisture with a long dry tick
  state = advanceGardenTick({ ...state, weather: 'clear', autoGrow: false }, 600);
  const dried = state.plants.find((p) => p.id === newId)!;
  assert.ok(dried.moisture < 1.0);

  // Watering restores moisture and boosts growth
  const prevGrowth = dried.growth;
  state = waterPlant(state, newId);
  const watered = state.plants.find((p) => p.id === newId)!;
  assert.ok(watered.moisture > dried.moisture);
  assert.ok(watered.growth > prevGrowth);

  // Rain weather replenishes moisture
  state = advanceGardenTick({ ...state, weather: 'rain', autoGrow: true }, 120);
  const rainFed = state.plants.find((p) => p.id === newId)!;
  assert.ok(rainFed.moisture >= watered.moisture);
  assert.ok(rainFed.growth > watered.growth);
});

test('pruning trims original mature plants and removes newly planted specimens', () => {
  let state = createInitialGardenState();
  const planted = plantSpecimen(state, 'lavender', 6.8, 12.0, 77);
  state = planted.state;
  const newId = planted.plant!.id;

  const removed = pruneOrRemovePlant(state, newId);
  assert.equal(removed.action, 'removed');
  assert.equal(removed.state.plants.some((p) => p.id === newId), false);

  const origId = state.plants[0].id;
  const pruned = pruneOrRemovePlant(state, origId);
  assert.equal(pruned.action, 'pruned');
  assert.ok(pruned.state.plants.find((p) => p.id === origId)!.growth < 0.8);
});

test('atmosphere config dims sun and activates lanterns and fireflies at night', () => {
  const noon = getAtmosphereConfig('noon', 'clear');
  const night = getAtmosphereConfig('night', 'clear');
  const rainy = getAtmosphereConfig('noon', 'rain');

  assert.ok(noon.sunIntensity > night.sunIntensity);
  assert.equal(noon.lanternIntensity, 0);
  assert.ok(night.lanternIntensity > 2);
  assert.equal(night.fireflyOpacity, 1);
  assert.ok(rainy.fogDensity > noon.fogDensity);
});

test('state serialization round-trips safely', () => {
  let state = createInitialGardenState();
  state = plantSpecimen(state, 'sunflower', 6.5, 11.5, 123).state;
  state.timeOfDay = 'night';
  state.weather = 'rain';

  const raw = serializeGardenState(state);
  const restored = deserializeGardenState(raw);
  assert.ok(restored);
  assert.equal(restored.plants.length, state.plants.length);
  assert.equal(restored.timeOfDay, 'night');
  assert.equal(restored.weather, 'rain');
  assert.equal(deserializeGardenState('not-json'), null);
});
