import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import type { UiStrings } from "../data/i18n";
import { BUILT_IN_RECIPES, SOUND_ENGINES } from "../data/presets";
import type { EngineCategory, EngineType, Language, SoundRecipe } from "../types/audio";
import { formatDurationHuman } from "../utils/format";

interface LibrarySidebarProps {
  activeRecipeId: string;
  savedRecipes: SoundRecipe[];
  language: Language;
  t: UiStrings;
  onLoadRecipe: (recipe: SoundRecipe) => void;
  onDeleteSavedRecipe: (id: string) => void;
  onAddLayer: (engineType: EngineType) => void;
}

export function LibrarySidebar({
  activeRecipeId,
  savedRecipes,
  language,
  t,
  onLoadRecipe,
  onDeleteSavedRecipe,
  onAddLayer,
}: LibrarySidebarProps) {
  const [category, setCategory] = useState<EngineCategory>("frequency");

  const filteredEngines = SOUND_ENGINES.filter((e) => e.category === category);

  return (
    <aside className="w-full lg:w-[296px] lg:shrink-0 border-b lg:border-b-0 lg:border-r border-[#252B38] bg-[#12151C] flex flex-col">
      {/* Section 1: Add Procedural Sound Layer */}
      <div className="p-4 border-b border-[#252B38]">
        <h2 className="text-xs font-semibold text-[#94A3B8] tracking-wide mb-3">
          {t.sidebar.addLayerTitle}
        </h2>

        <div className="grid grid-cols-3 gap-1 p-0.5 bg-[#0B0D11] border border-[#252B38] rounded-md mb-3">
          {(["frequency", "nature", "mechanical"] as EngineCategory[]).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-2 py-1.5 text-[11px] font-medium rounded transition-colors truncate ${
                category === cat
                  ? "bg-[#1E2330] text-[#F1F5F9]"
                  : "text-[#64748B] hover:text-[#CBD5E1]"
              }`}
            >
              {cat === "frequency"
                ? language === "tr"
                  ? "Frekans"
                  : "Noise"
                : cat === "nature"
                  ? language === "tr"
                    ? "Doğa"
                    : "Nature"
                  : language === "tr"
                    ? "Mekanik"
                    : "Mech"}
            </button>
          ))}
        </div>

        <div className="space-y-1 max-h-[260px] overflow-y-auto pr-1">
          {filteredEngines.map((engine) => (
            <button
              key={engine.type}
              type="button"
              onClick={() => onAddLayer(engine.type)}
              className="w-full flex items-start justify-between gap-2 px-2.5 py-2 rounded-md text-left hover:bg-[#181C25] border border-transparent hover:border-[#252B38] transition-colors group"
            >
              <div className="min-w-0">
                <div className="text-xs font-medium text-[#F1F5F9] group-hover:text-[#E59A38] transition-colors truncate">
                  {language === "tr" ? engine.nameTr : engine.nameEn}
                </div>
                <div className="text-[11px] text-[#64748B] line-clamp-1 mt-0.5">
                  {language === "tr" ? engine.descTr : engine.descEn}
                </div>
              </div>
              <span className="mt-0.5 p-1 rounded text-[#64748B] group-hover:text-[#E59A38] shrink-0">
                <Plus className="w-3.5 h-3.5" />
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Section 2: Built-In Studio Presets */}
      <div className="p-4 border-b border-[#252B38]">
        <h2 className="text-xs font-semibold text-[#94A3B8] tracking-wide mb-2.5">
          {t.sidebar.presetsTitle}
        </h2>
        <div className="space-y-1">
          {BUILT_IN_RECIPES.map((preset) => {
            const isSelected = activeRecipeId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onLoadRecipe(preset)}
                className={`w-full text-left px-3 py-2 rounded-md border transition-colors ${
                  isSelected
                    ? "bg-[#1A1F2B] border-[#E59A38]/50 text-[#F1F5F9]"
                    : "bg-transparent border-transparent hover:bg-[#181C25] text-[#CBD5E1]"
                }`}
              >
                <div className="text-xs font-medium truncate">
                  {language === "tr" ? preset.name : preset.nameEn || preset.name}
                </div>
                <div className="text-[11px] text-[#64748B] font-mono tabular-nums mt-0.5">
                  {formatDurationHuman(preset.durationSeconds, language)} ·{" "}
                  {preset.layers.length} {t.sidebar.layersCount}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Section 3: Saved Local Recipes */}
      <div className="p-4 flex-1">
        <div className="flex items-center justify-between mb-2.5">
          <h2 className="text-xs font-semibold text-[#94A3B8] tracking-wide">
            {t.sidebar.savedTitle}
          </h2>
          <span className="text-[11px] font-mono text-[#64748B] tabular-nums">
            {savedRecipes.length}
          </span>
        </div>

        {savedRecipes.length === 0 ? (
          <p className="text-xs text-[#64748B] leading-relaxed">{t.sidebar.noSaved}</p>
        ) : (
          <div className="space-y-1.5">
            {savedRecipes.map((item) => {
              const isSelected = activeRecipeId === item.id;
              return (
                <div
                  key={item.id}
                  className={`flex items-center justify-between gap-2 px-3 py-2 rounded-md border transition-colors ${
                    isSelected
                      ? "bg-[#1A1F2B] border-[#E59A38]/50"
                      : "bg-[#161922] border-[#252B38] hover:border-[#323A4C]"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onLoadRecipe(item)}
                    className="min-w-0 flex-1 text-left"
                  >
                    <div className="text-xs font-medium text-[#F1F5F9] truncate">
                      {item.name}
                    </div>
                    <div className="text-[11px] text-[#64748B] font-mono tabular-nums mt-0.5">
                      {formatDurationHuman(item.durationSeconds, language)} ·{" "}
                      {item.layers.length} {t.sidebar.layersCount}
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteSavedRecipe(item.id)}
                    aria-label={t.sidebar.deleteRecipe}
                    className="p-1.5 text-[#64748B] hover:text-[#EF4444] transition-colors shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </aside>
  );
}
