import {
  BookOpen,
  ChevronDown,
  ChevronUp,
  CloudRain,
  Compass,
  Droplets,
  Eye,
  Footprints,
  Moon,
  RotateCcw,
  Scissors,
  Sprout,
  Sun,
  Sunrise,
  Sunset,
  Volume2,
  VolumeX,
  Wind,
} from 'lucide-react';
import { useState } from 'react';
import { CAMERA_PRESETS, SPECIES_LIST } from '../garden/catalog';
import type {
  CameraPresetId,
  GardenTool,
  SpeciesId,
  TimeOfDay,
  WeatherMode,
} from '../garden/types';
import { BotanicalGlyph } from './BotanicalGlyph';

type DockTab = 'explore' | 'tend' | 'atmosphere';

interface GardenDockProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  activeTool: GardenTool;
  onChangeTool: (tool: GardenTool) => void;
  selectedSpecies: SpeciesId;
  onChangeSpecies: (species: SpeciesId) => void;
  cameraPreset: CameraPresetId;
  onSelectPreset: (preset: CameraPresetId) => void;
  timeOfDay: TimeOfDay;
  onChangeTimeOfDay: (t: TimeOfDay) => void;
  weather: WeatherMode;
  onChangeWeather: (w: WeatherMode) => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onWaterAll: () => void;
  onOpenFieldGuide: () => void;
  onResetGarden: () => void;
}

export function GardenDock({
  collapsed,
  onToggleCollapse,
  activeTool,
  onChangeTool,
  selectedSpecies,
  onChangeSpecies,
  cameraPreset,
  onSelectPreset,
  timeOfDay,
  onChangeTimeOfDay,
  weather,
  onChangeWeather,
  soundEnabled,
  onToggleSound,
  onWaterAll,
  onOpenFieldGuide,
  onResetGarden,
}: GardenDockProps) {
  const [activeTab, setActiveTab] = useState<DockTab>('explore');

  const handleSelectTool = (tool: GardenTool) => {
    onChangeTool(tool);
    if (tool === 'plant') {
      setActiveTab('tend');
    }
  };

  return (
    <div
      className="fixed bottom-4 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center pointer-events-none"
      style={{ maxWidth: 'min(940px, 95vw)', width: 'max-content' }}
    >
      {/* Collapse / Expand Handle */}
      <button
        type="button"
        onClick={onToggleCollapse}
        aria-expanded={!collapsed}
        aria-label={collapsed ? 'Show Controls' : 'Hide Controls'}
        className="pointer-events-auto mb-1.5 px-3 py-1 rounded-t-lg rounded-b-md border border-white/14 bg-[#121c16]/94 hover:bg-[#1a2820] text-[#d5e0d7] text-xs font-medium flex items-center gap-1.5 shadow-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
      >
        {collapsed ? (
          <>
            <ChevronUp className="w-3.5 h-3.5" />
            <span>Show Controls</span>
          </>
        ) : (
          <>
            <ChevronDown className="w-3.5 h-3.5" />
            <span>Hide Controls</span>
          </>
        )}
      </button>

      {!collapsed && (
        <div className="pointer-events-auto w-full rounded-2xl border border-white/12 bg-[#121c16]/94 shadow-2xl px-2.5 sm:px-3.5 py-2 sm:py-2.5 flex flex-col gap-2">
          {/* Top Row: Mode Tabs + Primary Tools + Utility Actions */}
          <div className="flex flex-wrap items-center justify-between gap-1.5 sm:gap-2">
            {/* Section Tabs */}
            <div
              role="tablist"
              aria-label="Garden controls"
              className="flex items-center gap-0.5 sm:gap-1 p-0.5 sm:p-1 rounded-lg bg-[#0b120e] border border-white/8"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'explore'}
                onClick={() => setActiveTab('explore')}
                className={`px-2.5 sm:px-3 py-1.5 rounded-md text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === 'explore'
                    ? 'bg-[#263a2e] text-[#f4f1ea]'
                    : 'text-[#9eb0a3] hover:text-[#f4f1ea]'
                }`}
              >
                <Compass className="w-3.5 h-3.5" />
                <span>Explore</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'tend'}
                onClick={() => setActiveTab('tend')}
                className={`px-2.5 sm:px-3 py-1.5 rounded-md text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === 'tend'
                    ? 'bg-[#263a2e] text-[#f4f1ea]'
                    : 'text-[#9eb0a3] hover:text-[#f4f1ea]'
                }`}
              >
                <Sprout className="w-3.5 h-3.5" />
                <span>Garden Tools</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'atmosphere'}
                onClick={() => setActiveTab('atmosphere')}
                className={`px-2.5 sm:px-3 py-1.5 rounded-md text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === 'atmosphere'
                    ? 'bg-[#263a2e] text-[#f4f1ea]'
                    : 'text-[#9eb0a3] hover:text-[#f4f1ea]'
                }`}
              >
                <Sun className="w-3.5 h-3.5" />
                <span>Atmosphere</span>
              </button>
            </div>

            {/* Quick Interactive Tool Strip (Always 1 click away) */}
            <div className="flex items-center gap-0.5 sm:gap-1 p-0.5 sm:p-1 rounded-lg bg-[#0b120e] border border-white/8">
              <button
                type="button"
                onClick={() => handleSelectTool('inspect')}
                aria-pressed={activeTool === 'inspect'}
                className={`px-2 sm:px-2.5 py-1.5 rounded-md text-xs font-medium flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTool === 'inspect'
                    ? 'bg-[#69a86b] text-[#0c140f] font-semibold'
                    : 'text-[#b7c7bb] hover:bg-white/6'
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Inspect</span>
              </button>
              <button
                type="button"
                onClick={() => handleSelectTool('plant')}
                aria-pressed={activeTool === 'plant'}
                className={`px-2 sm:px-2.5 py-1.5 rounded-md text-xs font-medium flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTool === 'plant'
                    ? 'bg-[#69a86b] text-[#0c140f] font-semibold'
                    : 'text-[#b7c7bb] hover:bg-white/6'
                }`}
              >
                <Sprout className="w-3.5 h-3.5" />
                <span>Plant</span>
              </button>
              <button
                type="button"
                onClick={() => handleSelectTool('water')}
                aria-pressed={activeTool === 'water'}
                className={`px-2 sm:px-2.5 py-1.5 rounded-md text-xs font-medium flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTool === 'water'
                    ? 'bg-[#69a86b] text-[#0c140f] font-semibold'
                    : 'text-[#b7c7bb] hover:bg-white/6'
                }`}
              >
                <Droplets className="w-3.5 h-3.5" />
                <span>Water</span>
              </button>
              <button
                type="button"
                onClick={() => handleSelectTool('prune')}
                aria-pressed={activeTool === 'prune'}
                className={`px-2 sm:px-2.5 py-1.5 rounded-md text-xs font-medium flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTool === 'prune'
                    ? 'bg-[#69a86b] text-[#0c140f] font-semibold'
                    : 'text-[#b7c7bb] hover:bg-white/6'
                }`}
              >
                <Scissors className="w-3.5 h-3.5" />
                <span>Prune</span>
              </button>
            </div>

            {/* Utility Controls */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onOpenFieldGuide}
                className="px-2.5 py-1.5 rounded-lg border border-white/12 bg-white/5 hover:bg-white/12 text-xs font-medium text-[#e7eee9] flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Field Guide</span>
              </button>
              <button
                type="button"
                onClick={onToggleSound}
                aria-label={soundEnabled ? 'Mute garden audio' : 'Enable garden audio'}
                title={soundEnabled ? 'Mute garden audio' : 'Enable garden audio'}
                className="w-8 h-8 rounded-lg border border-white/12 bg-white/5 hover:bg-white/12 flex items-center justify-center text-[#d5e0d7] transition-colors shrink-0 cursor-pointer"
              >
                {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
              </button>
              <button
                type="button"
                onClick={onResetGarden}
                aria-label="Reset Garden"
                title="Restore Original Garden"
                className="w-8 h-8 rounded-lg border border-white/12 bg-white/5 hover:bg-white/12 flex items-center justify-center text-[#d5e0d7] transition-colors shrink-0 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Contextual Sub-Bar per Selected Tab */}
          <div className="pt-2 border-t border-white/8 flex flex-wrap items-center justify-between gap-2">
            {activeTab === 'explore' && (
              <div className="flex items-center gap-1.5 overflow-x-auto max-w-full pb-0.5">
                {CAMERA_PRESETS.map((preset) => {
                  const active = cameraPreset === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => onSelectPreset(preset.id)}
                      aria-pressed={active}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'bg-[#f4f1ea] text-[#121c16] font-semibold'
                          : 'bg-white/5 text-[#cad6cd] hover:bg-white/10'
                      }`}
                    >
                      {preset.id === 'stroll' && <Footprints className="w-3.5 h-3.5" />}
                      <span>{preset.label}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {activeTab === 'tend' && (
              <div className="w-full flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 max-w-full min-w-0">
                  {SPECIES_LIST.map((sp) => {
                    const selected = selectedSpecies === sp.id;
                    return (
                      <button
                        key={sp.id}
                        type="button"
                        onClick={() => {
                          onChangeSpecies(sp.id);
                          onChangeTool('plant');
                        }}
                        aria-pressed={selected && activeTool === 'plant'}
                        className={`px-2.5 py-1 rounded-lg border text-xs flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          selected
                            ? 'border-[#7bbd7d] bg-[#223828] text-[#f4f1ea] font-medium'
                            : 'border-white/10 bg-white/4 text-[#b7c7bb] hover:bg-white/10'
                        }`}
                      >
                        <BotanicalGlyph speciesId={sp.id} className="w-4 h-4 shrink-0" />
                        <span>{sp.name}</span>
                      </button>
                    );
                  })}
                </div>
                <button
                  type="button"
                  onClick={onWaterAll}
                  className="px-3 py-1.5 rounded-lg bg-[#284d59] hover:bg-[#326170] text-[#e6f5f9] text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Droplets className="w-3.5 h-3.5" />
                  <span>Water All</span>
                </button>
              </div>
            )}

            {activeTab === 'atmosphere' && (
              <div className="w-full flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs text-[#93a899] mr-1 whitespace-nowrap">Time:</span>
                  {(
                    [
                      { id: 'dawn', label: 'Dawn', Icon: Sunrise },
                      { id: 'noon', label: 'Noon', Icon: Sun },
                      { id: 'golden', label: 'Golden Hour', Icon: Sunset },
                      { id: 'night', label: 'Night', Icon: Moon },
                    ] as const
                  ).map(({ id, label, Icon }) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => onChangeTimeOfDay(id)}
                      aria-pressed={timeOfDay === id}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        timeOfDay === id
                          ? 'bg-[#f4f1ea] text-[#121c16] font-semibold'
                          : 'bg-white/5 text-[#cad6cd] hover:bg-white/10'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{label}</span>
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-1.5">
                  <span className="text-xs text-[#93a899] mr-1 whitespace-nowrap">Weather:</span>
                  {(
                    [
                      { id: 'clear', label: 'Clear', Icon: Sun },
                      { id: 'breeze', label: 'Petal Breeze', Icon: Wind },
                      { id: 'rain', label: 'Gentle Rain', Icon: CloudRain },
                    ] as const
                  ).map(({ id, label, Icon }) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => onChangeWeather(id)}
                      aria-pressed={weather === id}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        weather === id
                          ? 'bg-[#69a86b] text-[#0c140f] font-semibold'
                          : 'bg-white/5 text-[#cad6cd] hover:bg-white/10'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{label}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
