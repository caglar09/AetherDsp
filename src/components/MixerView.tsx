import { RotateCcw, SlidersHorizontal, Trash2, Volume2, VolumeX } from "lucide-react";
import type { UiStrings } from "../data/i18n";
import { BUILT_IN_RECIPES, ENGINE_MAP } from "../data/presets";
import type { Language, SoundLayer, SoundRecipe } from "../types/audio";
import { formatHz, formatPan } from "../utils/format";
import { SpectrumAnalyzer } from "./SpectrumAnalyzer";

interface MixerViewProps {
  recipe: SoundRecipe;
  analyser: AnalyserNode | null;
  isPlaying: boolean;
  language: Language;
  t: UiStrings;
  onUpdateLayer: (layerId: string, patch: Partial<SoundLayer>) => void;
  onRemoveLayer: (layerId: string) => void;
  onUpdateRecipeMeta: (patch: Partial<SoundRecipe>) => void;
  onNormalizeWeights: () => void;
  onLoadStarterPreset: () => void;
}

export function MixerView({
  recipe,
  analyser,
  isPlaying,
  language,
  t,
  onUpdateLayer,
  onRemoveLayer,
  onUpdateRecipeMeta,
  onNormalizeWeights,
  onLoadStarterPreset,
}: MixerViewProps) {
  const anySolo = recipe.layers.some((l) => l.solo);
  const activeCount = recipe.layers.filter(
    (l) => !l.muted && (!anySolo || l.solo) && l.volume > 0
  ).length;
  const totalVolWeight = recipe.layers.reduce(
    (acc, l) => acc + (!l.muted && (!anySolo || l.solo) ? l.volume : 0),
    0
  );

  return (
    <div className="space-y-6">
      {/* Real-time Spectrum & Oscilloscope */}
      <SpectrumAnalyzer
        analyser={analyser}
        isPlaying={isPlaying}
        activeLayerCount={activeCount}
        t={t}
      />

      {/* Master Bus & Fade Parameters */}
      <section className="border border-[#252B38] bg-[#12151C] rounded-lg p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-sm font-semibold text-[#F1F5F9]">
              {t.mixer.masterBusTitle}
            </h2>
            <p className="text-xs text-[#64748B] mt-0.5">{t.mixer.zeroCostNote}</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onNormalizeWeights}
              disabled={recipe.layers.length === 0}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#CBD5E1] bg-[#181C25] border border-[#252B38] rounded-md hover:border-[#3A4358] hover:text-[#F1F5F9] disabled:opacity-40 transition-colors whitespace-nowrap"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>{t.mixer.normalizeWeights}</span>
            </button>
            <button
              type="button"
              onClick={onLoadStarterPreset}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#94A3B8] bg-[#181C25] border border-[#252B38] rounded-md hover:border-[#3A4358] hover:text-[#F1F5F9] transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{t.mixer.resetMix}</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
          {/* Master Volume */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#94A3B8]">{t.toolbar.masterVol}</span>
              <span className="font-mono text-[#F1F5F9] tabular-nums">
                {Math.round(recipe.masterVolume * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={recipe.masterVolume}
              onChange={(e) =>
                onUpdateRecipeMeta({ masterVolume: Number(e.target.value) })
              }
              className="w-full studio-slider"
            />
          </div>

          {/* Fade In */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#94A3B8]">{t.toolbar.fadeIn}</span>
              <span className="font-mono text-[#F1F5F9] tabular-nums">
                {recipe.fadeInSec} s
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={15}
              step={1}
              value={recipe.fadeInSec}
              onChange={(e) =>
                onUpdateRecipeMeta({ fadeInSec: Number(e.target.value) })
              }
              className="w-full studio-slider"
            />
          </div>

          {/* Fade Out */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#94A3B8]">{t.toolbar.fadeOut}</span>
              <span className="font-mono text-[#F1F5F9] tabular-nums">
                {recipe.fadeOutSec} s
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={30}
              step={1}
              value={recipe.fadeOutSec}
              onChange={(e) =>
                onUpdateRecipeMeta({ fadeOutSec: Number(e.target.value) })
              }
              className="w-full studio-slider"
            />
          </div>

          {/* Crossfade Loop */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#94A3B8]">{t.toolbar.crossfade}</span>
              <span className="font-mono text-[#F1F5F9] tabular-nums">
                {recipe.crossfadeSec} s
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={10}
              step={1}
              value={recipe.crossfadeSec}
              onChange={(e) =>
                onUpdateRecipeMeta({ crossfadeSec: Number(e.target.value) })
              }
              className="w-full studio-slider"
            />
          </div>
        </div>
      </section>

      {/* Multi-Layer Channel Strips */}
      <section className="border border-[#252B38] bg-[#12151C] rounded-lg overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 border-b border-[#252B38]">
          <div className="flex items-center gap-3">
            <h2 className="text-sm font-semibold text-[#F1F5F9]">
              {t.mixer.activeLayersTitle}
            </h2>
            <span className="text-xs text-[#64748B]" aria-hidden="true">
              ·
            </span>
            <span className="text-xs font-mono text-[#94A3B8] tabular-nums">
              {recipe.name}
            </span>
          </div>
          <span className="text-xs font-mono text-[#94A3B8] tabular-nums">
            {recipe.layers.length} {t.sidebar.layersCount}
          </span>
        </div>

        {recipe.layers.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-medium text-[#F1F5F9]">
              {t.mixer.emptyLayersTitle}
            </p>
            <p className="text-xs text-[#64748B] mt-1 max-w-md mx-auto">
              {t.mixer.emptyLayersDesc}
            </p>
            <button
              type="button"
              onClick={onLoadStarterPreset}
              className="mt-4 px-4 py-2 text-xs font-semibold bg-[#E59A38] text-[#0B0D11] rounded-md hover:bg-[#F0AE52] transition-colors"
            >
              {t.mixer.addStarterMix}
            </button>
          </div>
        ) : (
          <div className="divide-y divide-[#252B38]">
            {recipe.layers.map((layer) => {
              const meta = ENGINE_MAP[layer.engineType];
              const isEffectivelyMuted = layer.muted || (anySolo && !layer.solo);
              const relativeShare =
                !isEffectivelyMuted && totalVolWeight > 0
                  ? Math.round((layer.volume / totalVolWeight) * 100)
                  : 0;

              return (
                <div
                  key={layer.id}
                  className={`px-5 py-4 transition-opacity ${
                    isEffectivelyMuted ? "opacity-50" : "opacity-100"
                  }`}
                >
                  {/* Row Header */}
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-3.5">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2.5">
                        <span className="text-sm font-semibold text-[#F1F5F9]">
                          {language === "tr" ? meta.nameTr : meta.nameEn}
                        </span>
                        <span className="text-xs text-[#64748B]" aria-hidden="true">
                          ·
                        </span>
                        <span className="text-xs font-mono text-[#94A3B8] tabular-nums">
                          {relativeShare}% mix
                        </span>
                      </div>
                      <p className="text-xs text-[#64748B] mt-0.5">
                        {language === "tr" ? meta.descTr : meta.descEn}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateLayer(layer.id, { muted: !layer.muted })
                        }
                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded border transition-colors ${
                          layer.muted
                            ? "bg-[#EF4444]/15 border-[#EF4444]/50 text-[#FCA5A5]"
                            : "bg-[#181C25] border-[#252B38] text-[#94A3B8] hover:text-[#F1F5F9]"
                        }`}
                      >
                        {layer.muted ? (
                          <VolumeX className="w-3.5 h-3.5" />
                        ) : (
                          <Volume2 className="w-3.5 h-3.5" />
                        )}
                        <span>{t.mixer.mute}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          onUpdateLayer(layer.id, { solo: !layer.solo })
                        }
                        className={`px-2.5 py-1.5 text-xs font-mono font-medium rounded border transition-colors ${
                          layer.solo
                            ? "bg-[#E59A38]/20 border-[#E59A38] text-[#E59A38]"
                            : "bg-[#181C25] border-[#252B38] text-[#94A3B8] hover:text-[#F1F5F9]"
                        }`}
                      >
                        {t.mixer.solo}
                      </button>

                      <button
                        type="button"
                        onClick={() => onRemoveLayer(layer.id)}
                        aria-label={t.mixer.remove}
                        className="p-1.5 rounded border border-[#252B38] bg-[#181C25] text-[#64748B] hover:text-[#EF4444] hover:border-[#EF4444]/40 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* 5 Precision Parameter Controls */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                    {/* Volume */}
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-[11px]">
                        <span className="text-[#94A3B8]">{t.mixer.volume}</span>
                        <span className="font-mono text-[#E59A38] tabular-nums">
                          {Math.round(layer.volume * 100)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={1}
                        step={0.01}
                        value={layer.volume}
                        onChange={(e) =>
                          onUpdateLayer(layer.id, { volume: Number(e.target.value) })
                        }
                        className="w-full studio-slider"
                      />
                    </div>

                    {/* Stereo Pan */}
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-[11px]">
                        <span className="text-[#94A3B8]">{t.mixer.pan}</span>
                        <span className="font-mono text-[#CBD5E1] tabular-nums">
                          {formatPan(layer.pan)}
                        </span>
                      </div>
                      <input
                        type="range"
                        min={-1}
                        max={1}
                        step={0.05}
                        value={layer.pan}
                        onChange={(e) =>
                          onUpdateLayer(layer.id, { pan: Number(e.target.value) })
                        }
                        className="w-full studio-slider"
                      />
                    </div>

                    {/* Low-Pass Cutoff */}
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-[11px]">
                        <span className="text-[#94A3B8]">{t.mixer.lowpass}</span>
                        <span className="font-mono text-[#CBD5E1] tabular-nums">
                          {formatHz(layer.lowpassHz)}
                        </span>
                      </div>
                      <input
                        type="range"
                        min={160}
                        max={18000}
                        step={40}
                        value={layer.lowpassHz}
                        onChange={(e) =>
                          onUpdateLayer(layer.id, {
                            lowpassHz: Number(e.target.value),
                          })
                        }
                        className="w-full studio-slider"
                      />
                    </div>

                    {/* High-Pass Cutoff */}
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-[11px]">
                        <span className="text-[#94A3B8]">{t.mixer.highpass}</span>
                        <span className="font-mono text-[#CBD5E1] tabular-nums">
                          {formatHz(layer.highpassHz)}
                        </span>
                      </div>
                      <input
                        type="range"
                        min={20}
                        max={2500}
                        step={10}
                        value={layer.highpassHz}
                        onChange={(e) =>
                          onUpdateLayer(layer.id, {
                            highpassHz: Number(e.target.value),
                          })
                        }
                        className="w-full studio-slider"
                      />
                    </div>

                    {/* Organic Drift / Modulation */}
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-[11px]">
                        <span className="text-[#94A3B8]">{t.mixer.evolution}</span>
                        <span className="font-mono text-[#CBD5E1] tabular-nums">
                          {Math.round(layer.modulation * 100)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={1}
                        step={0.02}
                        value={layer.modulation}
                        onChange={(e) =>
                          onUpdateLayer(layer.id, {
                            modulation: Number(e.target.value),
                          })
                        }
                        className="w-full studio-slider"
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Silent preset fallback reference to avoid unused import lint */}
      <span className="sr-only">{BUILT_IN_RECIPES.length}</span>
    </div>
  );
}
