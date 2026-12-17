import { Droplets, Scissors, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { BotanicalGlyph } from './components/BotanicalGlyph';
import { FieldGuideModal } from './components/FieldGuideModal';
import { GardenDock } from './components/GardenDock';
import { SPECIES_CATALOG } from './garden/catalog';
import {
  advanceGardenTick,
  computeGardenStats,
  createInitialGardenState,
  deserializeGardenState,
  GARDEN_STORAGE_KEY,
  plantSpecimen,
  pruneOrRemovePlant,
  serializeGardenState,
  waterAllPlants,
  waterPlant,
} from './garden/simulation';
import type { CameraPresetId, GardenState, GardenTool, SpeciesId, TimeOfDay, WeatherMode } from './garden/types';
import { GardenViewport } from './three/GardenViewport';
import { playPlantChime, playPruneSnip, playWaterSplash } from './utils/gardenAudio';

export default function App() {
  const [gardenState, setGardenState] = useState<GardenState>(() => {
    try {
      const saved = localStorage.getItem(GARDEN_STORAGE_KEY);
      return deserializeGardenState(saved) ?? createInitialGardenState();
    } catch {
      return createInitialGardenState();
    }
  });

  const [activeTool, setActiveTool] = useState<GardenTool>('inspect');
  const [selectedSpecies, setSelectedSpecies] = useState<SpeciesId>('sunflower');
  const [cameraPreset, setCameraPreset] = useState<CameraPresetId>('overview');
  const [presetTrigger, setPresetTrigger] = useState(0);
  const [selectedPlantId, setSelectedPlantId] = useState<string | null>(null);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [fieldGuideOpen, setFieldGuideOpen] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [placementHint, setPlacementHint] = useState<{ valid: boolean; reason?: string } | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Persist garden state to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(GARDEN_STORAGE_KEY, serializeGardenState(gardenState));
    } catch {
      // Ignore storage quota errors cleanly
    }
  }, [gardenState]);

  // Living garden simulation tick (every 2 seconds)
  useEffect(() => {
    const timer = window.setInterval(() => {
      setGardenState((prev) => advanceGardenTick(prev, 2));
    }, 2000);
    return () => window.clearInterval(timer);
  }, []);

  // Keyboard shortcut 'H' to toggle HUD visibility
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'h' || e.key === 'H') {
        setDockCollapsed((c) => !c);
      } else if (e.key === 'Escape') {
        setFieldGuideOpen(false);
        setSelectedPlantId(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Auto-dismiss transient feedback toast
  useEffect(() => {
    if (!toastMessage) return;
    const t = window.setTimeout(() => setToastMessage(null), 2800);
    return () => window.clearTimeout(t);
  }, [toastMessage]);

  const stats = useMemo(() => computeGardenStats(gardenState.plants), [gardenState.plants]);

  const selectedPlant = useMemo(
    () => gardenState.plants.find((p) => p.id === selectedPlantId) ?? null,
    [gardenState.plants, selectedPlantId],
  );

  const handlePlantAt = useCallback(
    (x: number, z: number) => {
      setGardenState((prev) => {
        const result = plantSpecimen(prev, selectedSpecies, x, z);
        if (!result.validation.valid) {
          setToastMessage(result.validation.reason ?? 'Cannot plant here.');
          return prev;
        }
        playPlantChime(soundEnabled);
        const def = SPECIES_CATALOG[selectedSpecies];
        setToastMessage(`Planted ${def.name}`);
        if (result.plant) {
          setSelectedPlantId(result.plant.id);
        }
        return result.state;
      });
    },
    [selectedSpecies, soundEnabled],
  );

  const handleWaterPlant = useCallback(
    (plantId: string) => {
      playWaterSplash(soundEnabled);
      setGardenState((prev) => waterPlant(prev, plantId));
      setToastMessage('Watered specimen');
    },
    [soundEnabled],
  );

  const handleWaterAll = useCallback(() => {
    playWaterSplash(soundEnabled);
    setGardenState((prev) => waterAllPlants(prev));
    setToastMessage('Watered the entire garden');
  }, [soundEnabled]);

  const handlePrunePlant = useCallback(
    (plantId: string) => {
      setGardenState((prev) => {
        const res = pruneOrRemovePlant(prev, plantId);
        if (res.action !== 'none') {
          playPruneSnip(soundEnabled);
          setToastMessage(res.action === 'pruned' ? 'Trimmed specimen foliage' : 'Removed specimen');
          if (res.action === 'removed' && selectedPlantId === plantId) {
            setSelectedPlantId(null);
          }
        }
        return res.state;
      });
    },
    [selectedPlantId, soundEnabled],
  );

  const handleSelectPreset = useCallback((preset: CameraPresetId) => {
    setCameraPreset(preset);
    setPresetTrigger((n) => n + 1);
  }, []);

  const handleResetGarden = useCallback(() => {
    setGardenState(createInitialGardenState());
    setSelectedPlantId(null);
    setToastMessage('Restored original sanctuary layout');
  }, []);

  return (
    <main
      data-view={cameraPreset}
      data-tool={activeTool}
      data-time={gardenState.timeOfDay}
      data-weather={gardenState.weather}
      className="relative w-screen h-screen overflow-hidden bg-[#0f1713]"
    >
      {/* 1. Full-Viewport 3D Garden Canvas */}
      <GardenViewport
        plants={gardenState.plants}
        activeTool={activeTool}
        selectedSpecies={selectedSpecies}
        timeOfDay={gardenState.timeOfDay}
        weather={gardenState.weather}
        cameraPreset={cameraPreset}
        presetTrigger={presetTrigger}
        selectedPlantId={selectedPlantId}
        onSelectPlant={setSelectedPlantId}
        onPlantAt={handlePlantAt}
        onWaterPlant={handleWaterPlant}
        onPrunePlant={handlePrunePlant}
        onPlacementHint={setPlacementHint}
      />

      {/* 2. Minimal Top-Left Sanctuary Title & Live Botanical Readout (Unboxed Typography) */}
      <div className="fixed top-4 left-5 z-20 pointer-events-none max-w-md">
        <div className="rounded-xl border border-white/12 bg-[#121c16]/88 px-4 py-2.5 shadow-lg">
          <h1 className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-[#f4f1ea] leading-tight">
            Verdant Sanctuary
          </h1>
          <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-[#b5c5b8] tabular-nums">
            <span data-testid="stat-total-plants">{stats.totalPlants} flora</span>
            <span aria-hidden="true">·</span>
            <span data-testid="stat-species-count">{stats.speciesCount}/10 species</span>
            <span aria-hidden="true">·</span>
            <span data-testid="stat-moisture">{stats.averageMoisturePct}% moisture</span>
          </div>
        </div>
      </div>

      {/* 3. Subtle Active Tool / Stroll / Placement Hint Strip (non-blocking, mobile-safe) */}
      {(activeTool === 'plant' || cameraPreset === 'stroll' || toastMessage) && (
        <div className="fixed top-20 sm:top-4 left-1/2 -translate-x-1/2 z-20 pointer-events-none max-w-[92vw]">
          <div className="rounded-lg border border-white/12 bg-[#121c16]/92 px-3.5 py-1.5 text-xs text-[#e7eee9] shadow-md text-center">
            {toastMessage ? (
              <span>{toastMessage}</span>
            ) : activeTool === 'plant' ? (
              <span>
                Tap soil to plant <strong>{SPECIES_CATALOG[selectedSpecies].name}</strong>
                {placementHint && !placementHint.valid && placementHint.reason
                  ? ` · ${placementHint.reason}`
                  : ''}
              </span>
            ) : (
              <span>Walk mode: WASD or Arrow keys to stroll · Drag to look</span>
            )}
          </div>
        </div>
      )}

      {/* 4. Compact Specimen Inspector Card (only when a plant is selected) */}
      {selectedPlant && !dockCollapsed && (
        <aside
          aria-label="Selected specimen details"
          className="fixed bottom-32 left-1/2 -translate-x-1/2 z-20 w-[min(420px,92vw)] rounded-xl border border-white/14 bg-[#121c16]/94 p-3.5 shadow-2xl pointer-events-auto"
        >
          {(() => {
            const def = SPECIES_CATALOG[selectedPlant.speciesId];
            const stageLabel =
              selectedPlant.growth >= 0.85
                ? 'Full Bloom'
                : selectedPlant.growth >= 0.5
                  ? 'Budding'
                  : 'Sprout';
            return (
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-lg bg-[#0b120e] border border-white/10 flex items-center justify-center shrink-0">
                    <BotanicalGlyph speciesId={def.id} className="w-6 h-6" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="font-display text-base font-semibold text-[#f4f1ea] truncate">
                      {def.name}
                    </h2>
                    <p className="text-xs text-[#9eb0a3] tabular-nums">
                      {stageLabel} · {Math.round(selectedPlant.moisture * 100)}% moisture ·{' '}
                      {def.sunlight}
                    </p>
                    <div className="mt-2.5 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleWaterPlant(selectedPlant.id)}
                        className="px-2.5 py-1 rounded-md bg-[#284d59] hover:bg-[#326170] text-[#e6f5f9] text-xs font-medium flex items-center gap-1 transition-colors cursor-pointer"
                      >
                        <Droplets className="w-3 h-3" />
                        <span>Water</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handlePrunePlant(selectedPlant.id)}
                        className="px-2.5 py-1 rounded-md bg-white/8 hover:bg-white/15 text-[#dce6de] text-xs font-medium flex items-center gap-1 transition-colors cursor-pointer"
                      >
                        <Scissors className="w-3 h-3" />
                        <span>{selectedPlant.isOriginal ? 'Trim' : 'Remove'}</span>
                      </button>
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedPlantId(null)}
                  aria-label="Close specimen card"
                  className="w-7 h-7 rounded-md hover:bg-white/10 flex items-center justify-center text-[#9eb0a3] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            );
          })()}
        </aside>
      )}

      {/* 5. Collapsible Bottom Control Dock */}
      <GardenDock
        collapsed={dockCollapsed}
        onToggleCollapse={() => setDockCollapsed((c) => !c)}
        activeTool={activeTool}
        onChangeTool={setActiveTool}
        selectedSpecies={selectedSpecies}
        onChangeSpecies={setSelectedSpecies}
        cameraPreset={cameraPreset}
        onSelectPreset={handleSelectPreset}
        timeOfDay={gardenState.timeOfDay}
        onChangeTimeOfDay={(t: TimeOfDay) =>
          setGardenState((prev) => ({ ...prev, timeOfDay: t }))
        }
        weather={gardenState.weather}
        onChangeWeather={(w: WeatherMode) =>
          setGardenState((prev) => ({ ...prev, weather: w }))
        }
        soundEnabled={soundEnabled}
        onToggleSound={() => setSoundEnabled((s) => !s)}
        onWaterAll={handleWaterAll}
        onOpenFieldGuide={() => setFieldGuideOpen(true)}
        onResetGarden={handleResetGarden}
      />

      {/* 6. Botanical Field Guide Modal */}
      <FieldGuideModal
        open={fieldGuideOpen}
        plants={gardenState.plants}
        onClose={() => setFieldGuideOpen(false)}
        onSelectSpeciesToPlant={(sp) => {
          setSelectedSpecies(sp);
          setActiveTool('plant');
          setToastMessage(`Selected ${SPECIES_CATALOG[sp].name} — click soil or pond to plant`);
        }}
      />
    </main>
  );
}
