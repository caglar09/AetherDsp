import { useCallback, useEffect, useRef, useState } from "react";
import { ProceduralAudioStudioEngine } from "./audio/dspEngine";
import { slugifyFileName } from "./audio/ffmpegBuilder";
import { ExportView } from "./components/ExportView";
import { LibrarySidebar } from "./components/LibrarySidebar";
import { McpStudioView } from "./components/McpStudioView";
import { MixerView } from "./components/MixerView";
import { RevenueView } from "./components/RevenueView";
import { SettingsView } from "./components/SettingsView";
import { WorkspaceToolbar } from "./components/WorkspaceToolbar";
import { YouTubeStudioView } from "./components/YouTubeStudioView";
import { I18N } from "./data/i18n";
import { BUILT_IN_RECIPES, ENGINE_MAP } from "./data/presets";
import type {
  AiSettingsPayload,
  EngineType,
  Language,
  SoundLayer,
  SoundRecipe,
  StudioTab,
} from "./types/audio";
import { clampDuration } from "./utils/format";

const STORAGE_RECIPES_KEY = "aetherdsp_saved_recipes_v1";
const STORAGE_LANG_KEY = "aetherdsp_lang_v1";
const STORAGE_COMPAT_PROFILES_KEY = "aetherdsp_compat_profiles_v1";

function loadSavedRecipes(): SoundRecipe[] {
  try {
    const raw = localStorage.getItem(STORAGE_RECIPES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function loadInitialLanguage(): Language {
  try {
    const saved = localStorage.getItem(STORAGE_LANG_KEY);
    if (saved === "en" || saved === "tr") return saved;
  } catch {
    // Ignore storage read errors
  }
  return "tr";
}

export default function App() {
  const [language, setLanguage] = useState<Language>(loadInitialLanguage);
  const [activeTab, setActiveTab] = useState<StudioTab>("mixer");
  const [recipe, setRecipe] = useState<SoundRecipe>(() => ({
    ...BUILT_IN_RECIPES[0],
    layers: BUILT_IN_RECIPES[0].layers.map((l) => ({ ...l })),
  }));
  const [savedRecipes, setSavedRecipes] = useState<SoundRecipe[]>(loadSavedRecipes);

  const [isPlaying, setIsPlaying] = useState(false);
  const [remainingSeconds, setRemainingSeconds] = useState<number>(
    BUILT_IN_RECIPES[0].durationSeconds
  );
  const [aiSettings, setAiSettings] = useState<AiSettingsPayload | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const engineRef = useRef<ProceduralAudioStudioEngine | null>(null);
  const fadeTriggeredRef = useRef(false);
  const toastTimeoutRef = useRef<number | null>(null);

  const t = I18N[language];

  const notify = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimeoutRef.current) {
      window.clearTimeout(toastTimeoutRef.current);
    }
    toastTimeoutRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 3200);
  }, []);

  // Lazily instantiate Web Audio engine once
  const getEngine = () => {
    if (!engineRef.current) {
      engineRef.current = new ProceduralAudioStudioEngine();
    }
    return engineRef.current;
  };

  const handleAiSettingsUpdated = useCallback((next: AiSettingsPayload) => {
    setAiSettings(next);
    try {
      // Persist non-secret provider metadata only (never API keys)
      const nonSecretProfiles = next.profiles.map((p) => ({
        id: p.id,
        name: p.name,
        baseUrl: p.baseUrl,
        defaultModel: p.defaultModel,
        models: p.models,
      }));
      localStorage.setItem(
        STORAGE_COMPAT_PROFILES_KEY,
        JSON.stringify({
          defaultProvider: next.defaultProvider,
          defaultGeminiModel: next.defaultGeminiModel,
          profiles: nonSecretProfiles,
        })
      );
    } catch {
      // Ignore storage write failures
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch("/api/ai/settings");
        if (!res.ok) return;
        let current = (await res.json()) as AiSettingsPayload;

        // Rehydrate locally saved non-secret OpenAI-compatible profiles after local restarts
        if (current.profiles.length === 0) {
          const raw = localStorage.getItem(STORAGE_COMPAT_PROFILES_KEY);
          if (raw) {
            const stored = JSON.parse(raw) as {
              defaultProvider?: "gemini" | "openai_compatible";
              defaultGeminiModel?: string;
              profiles?: Array<{
                name: string;
                baseUrl: string;
                defaultModel: string;
                models?: string[];
              }>;
            };
            if (Array.isArray(stored.profiles)) {
              for (const prof of stored.profiles) {
                if (!prof?.baseUrl || !prof?.defaultModel) continue;
                const upRes = await fetch("/api/ai/profiles", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    name: prof.name,
                    baseUrl: prof.baseUrl,
                    defaultModel: prof.defaultModel,
                    models: prof.models,
                  }),
                });
                if (upRes.ok) {
                  const upJson = await upRes.json();
                  if (upJson.settings) {
                    current = upJson.settings as AiSettingsPayload;
                  }
                }
              }
            }
            if (stored.defaultProvider || stored.defaultGeminiModel) {
              const defRes = await fetch("/api/ai/settings/defaults", {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  defaultProvider: stored.defaultProvider,
                  defaultGeminiModel: stored.defaultGeminiModel,
                }),
              });
              if (defRes.ok) {
                current = (await defRes.json()) as AiSettingsPayload;
              }
            }
          }
        }

        if (active) setAiSettings(current);
      } catch {
        // Ignore startup fetch errors
      }
    })();

    return () => {
      active = false;
      engineRef.current?.dispose();
    };
  }, []);

  // Persist language
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_LANG_KEY, language);
      document.documentElement.lang = language;
    } catch {
      // Ignore storage write errors
    }
  }, [language]);

  // Persist saved local recipes
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_RECIPES_KEY, JSON.stringify(savedRecipes));
    } catch {
      // Ignore storage write errors
    }
  }, [savedRecipes]);

  // Live audio parameter sync whenever layers, master volume, or seed change
  useEffect(() => {
    if (isPlaying && engineRef.current) {
      engineRef.current.syncLayers(recipe.layers, recipe.seed);
      engineRef.current.setMasterVolume(recipe.masterVolume);
    }
  }, [recipe.layers, recipe.seed, recipe.masterVolume, isPlaying]);

  // Live countdown sleep timer with automatic smooth fade-out
  useEffect(() => {
    if (!isPlaying) return;
    fadeTriggeredRef.current = false;

    const timer = window.setInterval(() => {
      setRemainingSeconds((prev) => {
        const next = prev - 1;
        if (
          !fadeTriggeredRef.current &&
          recipe.fadeOutSec > 0 &&
          next <= recipe.fadeOutSec &&
          next > 0
        ) {
          fadeTriggeredRef.current = true;
          engineRef.current?.beginTimerFadeOut(next);
        }
        if (next <= 0) {
          engineRef.current?.stop(0.2);
          setIsPlaying(false);
          notify(t.toast.timerCompleted);
          return recipe.durationSeconds;
        }
        return next;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [isPlaying, recipe.fadeOutSec, recipe.durationSeconds, notify, t.toast.timerCompleted]);

  const handleTogglePlay = async () => {
    const engine = getEngine();
    if (isPlaying) {
      engine.stop(0.45);
      setIsPlaying(false);
      setRemainingSeconds(recipe.durationSeconds);
      return;
    }
    if (recipe.layers.length === 0) return;

    setRemainingSeconds(recipe.durationSeconds);
    await engine.start(
      recipe.layers,
      recipe.masterVolume,
      recipe.seed,
      recipe.fadeInSec
    );
    setIsPlaying(true);
  };

  const handleChangeDuration = (seconds: number) => {
    const clamped = clampDuration(seconds);
    setRecipe((prev) => ({ ...prev, durationSeconds: clamped }));
    setRemainingSeconds(clamped);
  };

  const handleLoadRecipe = (nextRecipe: SoundRecipe) => {
    const cloned: SoundRecipe = {
      ...nextRecipe,
      layers: nextRecipe.layers.map((l) => ({ ...l })),
    };
    setRecipe(cloned);
    setRemainingSeconds(cloned.durationSeconds);
  };

  const handleAddLayer = (engineType: EngineType) => {
    const meta = ENGINE_MAP[engineType];
    const newLayer: SoundLayer = {
      id: `layer-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
      engineType,
      volume: meta.defaultVolume,
      pan: 0,
      lowpassHz: meta.defaultLowpass,
      highpassHz: meta.defaultHighpass,
      modulation: meta.defaultModulation,
      muted: false,
      solo: false,
    };
    setRecipe((prev) => ({
      ...prev,
      layers: [...prev.layers, newLayer],
    }));
    setActiveTab("mixer");
  };

  const handleUpdateLayer = (layerId: string, patch: Partial<SoundLayer>) => {
    setRecipe((prev) => ({
      ...prev,
      layers: prev.layers.map((l) => (l.id === layerId ? { ...l, ...patch } : l)),
    }));
  };

  const handleRemoveLayer = (layerId: string) => {
    setRecipe((prev) => ({
      ...prev,
      layers: prev.layers.filter((l) => l.id !== layerId),
    }));
  };

  const handleUpdateRecipeMeta = (patch: Partial<SoundRecipe>) => {
    setRecipe((prev) => ({ ...prev, ...patch }));
  };

  const handleNormalizeWeights = () => {
    setRecipe((prev) => {
      const total = prev.layers.reduce((acc, l) => acc + (l.muted ? 0 : l.volume), 0);
      if (total <= 0) return prev;
      return {
        ...prev,
        layers: prev.layers.map((l) =>
          l.muted ? l : { ...l, volume: Number(Math.min(1, l.volume / total).toFixed(2)) }
        ),
      };
    });
  };

  const handleRandomizeSeed = () => {
    const nextSeed = Math.floor(10000 + Math.random() * 89999);
    setRecipe((prev) => ({ ...prev, seed: nextSeed }));
  };

  const handleSaveRecipe = (name: string) => {
    const newSaved: SoundRecipe = {
      ...recipe,
      id: `local-${Date.now()}`,
      name,
      nameEn: name,
      isBuiltIn: false,
      createdAt: new Date().toISOString(),
      layers: recipe.layers.map((l) => ({ ...l })),
    };
    setSavedRecipes((prev) => [newSaved, ...prev]);
    setRecipe(newSaved);
    notify(t.toast.recipeSaved);
  };

  const handleDeleteSavedRecipe = (id: string) => {
    setSavedRecipes((prev) => prev.filter((r) => r.id !== id));
    notify(t.toast.recipeDeleted);
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(recipe, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${slugifyFileName(recipe.name)}-recipe.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleImportJson = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!parsed || !Array.isArray(parsed.layers)) {
          throw new Error("Invalid format");
        }
        const validLayers: SoundLayer[] = parsed.layers
          .filter((l: SoundLayer) => l && l.engineType && ENGINE_MAP[l.engineType])
          .map((l: SoundLayer, idx: number) => ({
            id: `imp-${Date.now()}-${idx}`,
            engineType: l.engineType,
            volume: Math.min(1, Math.max(0, Number(l.volume) || 0.4)),
            pan: Math.min(1, Math.max(-1, Number(l.pan) || 0)),
            lowpassHz: Math.min(18000, Math.max(160, Number(l.lowpassHz) || 8000)),
            highpassHz: Math.min(2500, Math.max(20, Number(l.highpassHz) || 40)),
            modulation: Math.min(1, Math.max(0, Number(l.modulation) || 0.2)),
            muted: Boolean(l.muted),
            solo: Boolean(l.solo),
          }));

        const imported: SoundRecipe = {
          id: `imp-${Date.now()}`,
          name: String(parsed.name || "Imported Mix").slice(0, 80),
          category: String(parsed.category || "custom"),
          durationSeconds: clampDuration(Number(parsed.durationSeconds) || 3600),
          fadeInSec: Math.min(15, Math.max(0, Number(parsed.fadeInSec) || 3)),
          fadeOutSec: Math.min(30, Math.max(0, Number(parsed.fadeOutSec) || 6)),
          crossfadeSec: Math.min(10, Math.max(0, Number(parsed.crossfadeSec) || 4)),
          seed: Math.max(1, Math.round(Number(parsed.seed) || 48291)),
          masterVolume: Math.min(1, Math.max(0.1, Number(parsed.masterVolume) || 0.8)),
          layers: validLayers,
          createdAt: new Date().toISOString(),
          isBuiltIn: false,
        };

        setSavedRecipes((prev) => [imported, ...prev]);
        setRecipe(imported);
        setRemainingSeconds(imported.durationSeconds);
        notify(t.toast.recipeImported);
      } catch {
        notify(t.toast.importFailed);
      }
    };
    reader.readAsText(file);
  };

  const navItems: { id: StudioTab; label: string }[] = [
    { id: "mixer", label: t.nav.mixer },
    { id: "export", label: t.nav.export },
    { id: "youtube", label: t.nav.youtube },
    { id: "revenue", label: t.nav.revenue },
    { id: "mcp", label: t.nav.mcp },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#0B0D11] text-[#F1F5F9]">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="flex items-center justify-between gap-8 px-4 lg:px-6 h-14 border-b border-[#252B38] bg-[#0E1117]">
        {/* Zone 1: Single-line brand wordmark */}
        <button
          type="button"
          onClick={() => setActiveTab("mixer")}
          className="text-base font-bold tracking-tight text-[#F1F5F9] whitespace-nowrap shrink-0"
          style={{ fontFamily: "var(--font-display)" }}
        >
          {t.brand}
        </button>

        {/* Zone 2: 4 single-line text navigation links */}
        <nav
          className="flex items-center gap-6 overflow-x-auto"
          aria-label="Studio navigation"
        >
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`relative py-4 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? "text-[#F1F5F9]"
                    : "text-[#94A3B8] hover:text-[#F1F5F9]"
                }`}
              >
                {item.label}
                {active && (
                  <span
                    className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#E59A38]"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action button */}
        <div className="shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab("export")}
            className="px-4 py-2 text-xs font-semibold bg-[#E59A38] text-[#0B0D11] rounded-md hover:bg-[#F0AE52] transition-colors whitespace-nowrap shrink-0"
          >
            {t.topAction}
          </button>
        </div>
      </header>

      {/* Studio Transport & Duration Toolbar */}
      <WorkspaceToolbar
        recipe={recipe}
        isPlaying={isPlaying}
        remainingSeconds={remainingSeconds}
        language={language}
        t={t}
        onTogglePlay={handleTogglePlay}
        onChangeDuration={handleChangeDuration}
        onRandomizeSeed={handleRandomizeSeed}
        onSaveRecipe={handleSaveRecipe}
        onExportJson={handleExportJson}
        onImportJson={handleImportJson}
        onChangeLanguage={setLanguage}
        isSettingsActive={activeTab === "settings"}
        onOpenSettings={() => setActiveTab("settings")}
      />

      {/* Main Studio Workspace */}
      <div className="flex-1 flex flex-col lg:flex-row min-h-0">
        <LibrarySidebar
          activeRecipeId={recipe.id}
          savedRecipes={savedRecipes}
          language={language}
          t={t}
          onLoadRecipe={handleLoadRecipe}
          onDeleteSavedRecipe={handleDeleteSavedRecipe}
          onAddLayer={handleAddLayer}
        />

        <main className="flex-1 min-w-0 p-4 lg:p-6 overflow-y-auto">
          <div className="max-w-[1160px] mx-auto">
            {activeTab === "mixer" && (
              <MixerView
                recipe={recipe}
                analyser={engineRef.current?.getAnalyser() ?? null}
                isPlaying={isPlaying}
                language={language}
                t={t}
                onUpdateLayer={handleUpdateLayer}
                onRemoveLayer={handleRemoveLayer}
                onUpdateRecipeMeta={handleUpdateRecipeMeta}
                onNormalizeWeights={handleNormalizeWeights}
                onLoadStarterPreset={() => handleLoadRecipe(BUILT_IN_RECIPES[0])}
              />
            )}

            {activeTab === "export" && (
              <ExportView
                recipe={recipe}
                language={language}
                t={t}
                onNotify={notify}
              />
            )}

            {activeTab === "youtube" && (
              <YouTubeStudioView
                recipe={recipe}
                language={language}
                t={t}
                aiSettings={aiSettings}
                onOpenSettings={() => setActiveTab("settings")}
                onNotify={notify}
              />
            )}

            {activeTab === "revenue" && (
              <RevenueView language={language} t={t} />
            )}

            {activeTab === "mcp" && (
              <McpStudioView
                recipe={recipe}
                language={language}
                t={t}
                onLoadRecipeToMixer={(next) => {
                  handleLoadRecipe(next);
                  setActiveTab("mixer");
                }}
                onNotify={notify}
              />
            )}

            {activeTab === "settings" && (
              <SettingsView
                settings={aiSettings}
                t={t}
                onSettingsUpdated={handleAiSettingsUpdated}
                onNotify={notify}
              />
            )}
          </div>
        </main>
      </div>

      {/* Transient Notification Toast */}
      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-md bg-[#1E2330] border border-[#E59A38]/60 text-xs font-medium text-[#F1F5F9] shadow-lg"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
