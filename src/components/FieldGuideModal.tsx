import { X } from 'lucide-react';
import { SPECIES_LIST } from '../garden/catalog';
import type { GardenPlant, SpeciesId } from '../garden/types';
import { BotanicalGlyph } from './BotanicalGlyph';

interface FieldGuideModalProps {
  open: boolean;
  plants: GardenPlant[];
  onClose: () => void;
  onSelectSpeciesToPlant: (speciesId: SpeciesId) => void;
}

export function FieldGuideModal({
  open,
  plants,
  onClose,
  onSelectSpeciesToPlant,
}: FieldGuideModalProps) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="field-guide-title"
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#090f0c]/75 p-4 sm:p-6"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-4xl max-h-[84vh] flex flex-col rounded-2xl border border-white/12 bg-[#141f19] text-[#f4f1ea] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-white/10">
          <div>
            <h2 id="field-guide-title" className="font-display text-2xl font-semibold tracking-tight">
              Botanical Field Guide
            </h2>
            <p className="text-xs text-[#a8b8ac] mt-0.5">
              {SPECIES_LIST.length} curated species · Select any specimen to plant in the sanctuary
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Field Guide"
            className="w-9 h-9 rounded-lg border border-white/12 bg-white/5 hover:bg-white/12 flex items-center justify-center text-[#dce6de] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
          {SPECIES_LIST.map((sp) => {
            const count = plants.filter((p) => p.speciesId === sp.id).length;
            return (
              <div
                key={sp.id}
                className="flex flex-col justify-between gap-3 rounded-xl border border-white/10 bg-[#1a2820] p-4"
              >
                <div className="flex items-start gap-3.5">
                  <div className="w-11 h-11 rounded-lg bg-[#111914] border border-white/10 flex items-center justify-center shrink-0">
                    <BotanicalGlyph speciesId={sp.id} className="w-7 h-7" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="font-display text-base font-semibold text-[#f4f1ea] truncate">
                        {sp.name}
                      </h3>
                      <span className="font-mono-tabular text-xs text-[#9cb4a3] shrink-0">
                        {count} planted
                      </span>
                    </div>
                    <p className="text-xs italic text-[#93a899]">{sp.scientificName}</p>
                    <p className="text-xs text-[#cad6cd] mt-1.5 leading-relaxed">
                      {sp.description}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 pt-2 border-t border-white/8">
                  <div className="flex items-center gap-2 text-xs text-[#9cb4a3]">
                    <span className="capitalize">{sp.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{sp.sunlight}</span>
                    {sp.aquaticOnly && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>Pond water</span>
                      </>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onSelectSpeciesToPlant(sp.id);
                      onClose();
                    }}
                    className="px-3 py-1.5 rounded-lg bg-[#69a86b] hover:bg-[#7bbd7d] text-[#0c140f] text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Plant Seed
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
