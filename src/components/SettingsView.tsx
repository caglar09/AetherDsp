import { useState } from "react";
import { Check, Pencil, Plus, RefreshCw, Trash2, Zap } from "lucide-react";
import type { UiStrings } from "../data/i18n";
import type {
  AiProviderKind,
  AiSettingsPayload,
  ClientOpenAiProfile,
  OpenAiCompatPreset,
} from "../types/audio";

interface SettingsViewProps {
  settings: AiSettingsPayload;
  t: UiStrings;
  onSettingsUpdated: (next: AiSettingsPayload) => void;
  onNotify: (msg: string) => void;
}

function maskKey(key: string): string {
  const trimmed = key.trim();
  if (!trimmed) return "";
  if (trimmed.length <= 8) return "••••";
  return `${trimmed.slice(0, 3)}••••${trimmed.slice(-4)}`;
}

function validateClientBaseUrl(rawUrl: string): string {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    throw new Error("Invalid Base URL format. Please provide a valid http:// or https:// URL.");
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error("Only http:// and https:// URLs are supported.");
  }
  if (parsed.username || parsed.password) {
    throw new Error("URLs must not embed credentials.");
  }
  const host = parsed.hostname.toLowerCase();
  if (
    host === "metadata.google.internal" ||
    host === "metadata" ||
    host.startsWith("169.254.") ||
    host.startsWith("fe80:")
  ) {
    throw new Error("Cloud metadata addresses are not permitted.");
  }
  return parsed.toString().replace(/\/+$/, "");
}

export function SettingsView({
  settings,
  t,
  onSettingsUpdated,
  onNotify,
}: SettingsViewProps) {
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [name, setName] = useState("Ollama (Local)");
  const [baseUrl, setBaseUrl] = useState("http://localhost:11434/v1");
  const [apiKey, setApiKey] = useState("");
  const [clearExistingKey, setClearExistingKey] = useState(false);
  const [defaultModel, setDefaultModel] = useState("llama3.2");
  const [discoveredModels, setDiscoveredModels] = useState<string[]>([
    "llama3.2",
    "qwen2.5:7b",
    "gemma3:4b",
    "mistral",
  ]);

  const [isFetchingModels, setIsFetchingModels] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    type: "ok" | "error";
    text: string;
  } | null>(null);

  const presets = settings.presets ?? [];
  const profiles = settings.profiles ?? [];
  const geminiModels = settings.geminiModels ?? [
    { id: "gemini-helium", label: "Gemini Helium (Recommended)" },
    { id: "gemini-3.5-flash-lite", label: "Gemini 3.5 Flash Lite" },
  ];

  const editingProfile = editingId
    ? profiles.find((p) => p.id === editingId)
    : undefined;

  const resolveEffectiveApiKey = (): string => {
    if (apiKey.trim().length > 0) return apiKey.trim();
    if (clearExistingKey) return "";
    return editingProfile?.apiKey ?? "";
  };

  const applyPreset = (preset: OpenAiCompatPreset) => {
    setEditingId(undefined);
    setName(preset.label);
    setBaseUrl(preset.baseUrl);
    setDefaultModel(preset.suggestedModels[0] || "");
    setDiscoveredModels(preset.suggestedModels);
    setApiKey("");
    setClearExistingKey(false);
    setStatusMessage(null);
  };

  const startEditProfile = (profile: ClientOpenAiProfile) => {
    setEditingId(profile.id);
    setName(profile.name);
    setBaseUrl(profile.baseUrl);
    setDefaultModel(profile.defaultModel);
    setDiscoveredModels(profile.models);
    setApiKey("");
    setClearExistingKey(false);
    setStatusMessage(null);
  };

  const resetForm = () => {
    setEditingId(undefined);
    setName("");
    setBaseUrl("http://localhost:11434/v1");
    setDefaultModel("");
    setDiscoveredModels([]);
    setApiKey("");
    setClearExistingKey(false);
    setStatusMessage(null);
  };

  const updateDefaults = (patch: {
    defaultProvider?: AiProviderKind;
    defaultGeminiModel?: string;
    defaultOpenAiProfileId?: string | null;
  }) => {
    const next: AiSettingsPayload = {
      ...settings,
      defaultProvider: patch.defaultProvider ?? settings.defaultProvider,
      defaultGeminiModel: patch.defaultGeminiModel ?? settings.defaultGeminiModel,
      defaultOpenAiProfileId:
        patch.defaultOpenAiProfileId !== undefined
          ? patch.defaultOpenAiProfileId
          : settings.defaultOpenAiProfileId,
    };
    onSettingsUpdated(next);
    onNotify(t.toast.defaultsUpdated);
  };

  const handleFetchModels = async () => {
    setIsFetchingModels(true);
    setStatusMessage(null);
    try {
      const cleanUrl = validateClientBaseUrl(baseUrl);
      const effectiveKey = resolveEffectiveApiKey();
      const res = await fetch("/api/ai/profiles/fetch-models", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          baseUrl: cleanUrl,
          apiKey: effectiveKey,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || `HTTP ${res.status}`);
      const list = Array.isArray(data.models) ? (data.models as string[]) : [];
      setDiscoveredModels(list);
      if (list.length > 0 && !defaultModel) {
        setDefaultModel(list[0]);
      }
      if (editingProfile && list.length > 0) {
        const merged = Array.from(new Set([editingProfile.defaultModel, ...list])).slice(0, 150);
        onSettingsUpdated({
          ...settings,
          profiles: profiles.map((p) =>
            p.id === editingProfile.id
              ? { ...p, models: merged, updatedAt: new Date().toISOString() }
              : p
          ),
        });
      }
      setStatusMessage({
        type: "ok",
        text: `${list.length} ${t.settingsView.modelsCount} /models`,
      });
    } catch (err) {
      setStatusMessage({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to fetch models.",
      });
    } finally {
      setIsFetchingModels(false);
    }
  };

  const handleTestConnection = async () => {
    setIsTesting(true);
    setStatusMessage(null);
    try {
      const cleanUrl = validateClientBaseUrl(baseUrl);
      const effectiveKey = resolveEffectiveApiKey();
      const res = await fetch("/api/ai/profiles/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          baseUrl: cleanUrl,
          apiKey: effectiveKey,
          model: defaultModel.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data?.error || `HTTP ${res.status}`);
      }
      setStatusMessage({
        type: "ok",
        text: `${data.model} · ${data.latencyMs} ms`,
      });
    } catch (err) {
      setStatusMessage({
        type: "error",
        text: err instanceof Error ? err.message : "Connection test failed.",
      });
    } finally {
      setIsTesting(false);
    }
  };

  const handleSaveProfile = () => {
    setStatusMessage(null);
    try {
      const cleanUrl = validateClientBaseUrl(baseUrl);
      const cleanModel = defaultModel.trim();
      if (!cleanModel) {
        throw new Error("Default Model ID is required.");
      }

      const id =
        editingProfile?.id ||
        `compat-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

      const mergedModels = Array.from(
        new Set([
          cleanModel,
          ...discoveredModels.map((m) => m.trim()).filter(Boolean),
          ...(editingProfile?.models ?? []),
        ])
      ).slice(0, 150);

      const nextProfile: ClientOpenAiProfile = {
        id,
        name: name.trim().slice(0, 60) || "OpenAI Compatible",
        baseUrl: cleanUrl,
        defaultModel: cleanModel,
        models: mergedModels,
        apiKey: resolveEffectiveApiKey(),
        updatedAt: new Date().toISOString(),
      };

      const exists = profiles.some((p) => p.id === id);
      const nextProfiles = exists
        ? profiles.map((p) => (p.id === id ? nextProfile : p))
        : [nextProfile, ...profiles];

      onSettingsUpdated({
        ...settings,
        profiles: nextProfiles,
        defaultOpenAiProfileId: settings.defaultOpenAiProfileId || id,
      });

      setEditingId(id);
      setApiKey("");
      setClearExistingKey(false);
      onNotify(t.toast.providerSaved);
    } catch (err) {
      setStatusMessage({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to save provider.",
      });
    }
  };

  const handleDeleteProfile = (id: string) => {
    const nextProfiles = profiles.filter((p) => p.id !== id);
    const nextDefaultOpenAiId =
      settings.defaultOpenAiProfileId === id
        ? nextProfiles[0]?.id ?? null
        : settings.defaultOpenAiProfileId;
    const nextDefaultProvider: AiProviderKind =
      nextProfiles.length === 0 && settings.defaultProvider === "openai_compatible"
        ? "gemini"
        : settings.defaultProvider;

    onSettingsUpdated({
      ...settings,
      profiles: nextProfiles,
      defaultOpenAiProfileId: nextDefaultOpenAiId,
      defaultProvider: nextDefaultProvider,
    });
    if (editingId === id) resetForm();
    onNotify(t.toast.providerDeleted);
  };

  const handleClearAllProfiles = () => {
    onSettingsUpdated({
      ...settings,
      profiles: [],
      defaultOpenAiProfileId: null,
      defaultProvider: "gemini",
    });
    resetForm();
    onNotify(t.toast.providerDeleted);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-[#F1F5F9]">
          {t.settingsView.title}
        </h1>
        <p className="text-sm text-[#94A3B8] mt-1 max-w-3xl">
          {t.settingsView.subtitle}
        </p>
      </div>

      {/* Section 1: Default Provider & Built-In Gemini Model */}
      <section className="border border-[#252B38] bg-[#12151C] rounded-lg p-5 space-y-4">
        <div>
          <h2 className="text-sm font-semibold text-[#F1F5F9]">
            {t.settingsView.defaultsTitle}
          </h2>
          <p className="text-xs text-[#94A3B8] mt-0.5">
            {t.settingsView.defaultsDesc}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="space-y-1.5">
            <span className="block text-xs font-medium text-[#CBD5E1]">
              {t.settingsView.activeProviderLabel}
            </span>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => updateDefaults({ defaultProvider: "gemini" })}
                className={`px-3 py-2 text-xs font-medium rounded border transition-colors ${
                  settings.defaultProvider === "gemini"
                    ? "bg-[#1E2330] border-[#E59A38] text-[#F1F5F9]"
                    : "bg-[#181C25] border-[#252B38] text-[#94A3B8] hover:text-[#F1F5F9]"
                }`}
              >
                {t.settingsView.providerGemini}
              </button>
              <button
                type="button"
                disabled={profiles.length === 0}
                onClick={() =>
                  updateDefaults({ defaultProvider: "openai_compatible" })
                }
                className={`px-3 py-2 text-xs font-medium rounded border transition-colors disabled:opacity-40 ${
                  settings.defaultProvider === "openai_compatible"
                    ? "bg-[#1E2330] border-[#E59A38] text-[#F1F5F9]"
                    : "bg-[#181C25] border-[#252B38] text-[#94A3B8] hover:text-[#F1F5F9]"
                }`}
              >
                {t.settingsView.providerOpenAiCompat}
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-[#CBD5E1]">
              {t.settingsView.geminiModelLabel}
            </label>
            <select
              value={settings.defaultGeminiModel || "gemini-helium"}
              onChange={(e) =>
                updateDefaults({ defaultGeminiModel: e.target.value })
              }
              className="w-full px-3 py-2 text-xs font-mono bg-[#0B0D11] border border-[#252B38] rounded-md text-[#F1F5F9] focus:outline-none focus:border-[#E59A38]"
            >
              {geminiModels.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label} ({m.id})
                </option>
              ))}
            </select>
            <p className="text-[11px] text-[#64748B]">
              {t.settingsView.geminiAutoNote}
            </p>
          </div>
        </div>
      </section>

      {/* Section 2: OpenAI-Compatible Provider Editor + Saved Profiles */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Form */}
        <section className="xl:col-span-7 border border-[#252B38] bg-[#12151C] rounded-lg p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-[#F1F5F9]">
                {t.settingsView.addEditTitle}
              </h2>
              <p className="text-xs text-[#94A3B8] mt-0.5">
                {t.settingsView.addEditDesc}
              </p>
            </div>
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs text-[#94A3B8] bg-[#181C25] border border-[#252B38] rounded hover:text-[#F1F5F9]"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{t.settingsView.resetFormBtn}</span>
            </button>
          </div>

          {/* Quick Provider Presets */}
          <div className="space-y-1.5">
            <span className="block text-xs text-[#94A3B8]">
              {t.settingsView.quickPresetLabel}
            </span>
            <div className="flex flex-wrap gap-1.5">
              {presets.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyPreset(preset)}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded border transition-colors ${
                    baseUrl === preset.baseUrl
                      ? "bg-[#1E2330] border-[#E59A38] text-[#F1F5F9]"
                      : "bg-[#181C25] border-[#252B38] text-[#CBD5E1] hover:border-[#3A4358]"
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#CBD5E1]">
                {t.settingsView.profileNameLabel}
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={t.settingsView.profileNamePlaceholder}
                className="w-full px-3 py-2 text-sm bg-[#0B0D11] border border-[#252B38] rounded-md text-[#F1F5F9] placeholder-[#64748B] focus:outline-none focus:border-[#E59A38]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#CBD5E1]">
                {t.settingsView.baseUrlLabel}
              </label>
              <input
                type="url"
                value={baseUrl}
                onChange={(e) => setBaseUrl(e.target.value)}
                placeholder="http://localhost:11434/v1"
                className="w-full px-3 py-2 text-sm font-mono bg-[#0B0D11] border border-[#252B38] rounded-md text-[#F1F5F9] placeholder-[#64748B] focus:outline-none focus:border-[#E59A38]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#CBD5E1]">
                {t.settingsView.apiKeyLabel}
              </label>
              <input
                type="password"
                value={apiKey}
                onChange={(e) => {
                  setApiKey(e.target.value);
                  if (e.target.value.trim()) setClearExistingKey(false);
                }}
                placeholder={t.settingsView.apiKeyPlaceholder}
                autoComplete="off"
                className="w-full px-3 py-2 text-sm font-mono bg-[#0B0D11] border border-[#252B38] rounded-md text-[#F1F5F9] placeholder-[#64748B] focus:outline-none focus:border-[#E59A38]"
              />
              {editingProfile?.apiKey && (
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="text-[#64748B]">
                    {clearExistingKey
                      ? t.settingsView.noKey
                      : t.settingsView.apiKeyKeepHint}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setClearExistingKey((prev) => !prev);
                      setApiKey("");
                    }}
                    className="text-[#FCA5A5] hover:text-[#EF4444] whitespace-nowrap"
                  >
                    {clearExistingKey ? t.settingsView.edit : t.settingsView.clearKeyBtn}
                  </button>
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#CBD5E1]">
                {t.settingsView.defaultModelLabel}
              </label>
              <input
                type="text"
                list="openai-compat-models-datalist"
                value={defaultModel}
                onChange={(e) => setDefaultModel(e.target.value)}
                placeholder={t.settingsView.defaultModelPlaceholder}
                className="w-full px-3 py-2 text-sm font-mono bg-[#0B0D11] border border-[#252B38] rounded-md text-[#F1F5F9] placeholder-[#64748B] focus:outline-none focus:border-[#E59A38]"
              />
              <datalist id="openai-compat-models-datalist">
                {discoveredModels.map((m) => (
                  <option key={m} value={m} />
                ))}
              </datalist>
            </div>
          </div>

          {statusMessage && (
            <div
              className={`p-3 rounded-md text-xs border ${
                statusMessage.type === "ok"
                  ? "bg-[#22C55E]/10 border-[#22C55E]/40 text-[#86EFAC]"
                  : "bg-[#EF4444]/10 border-[#EF4444]/40 text-[#FCA5A5]"
              }`}
            >
              {statusMessage.text}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={handleSaveProfile}
              disabled={!baseUrl.trim() || !defaultModel.trim()}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-[#E59A38] text-[#0B0D11] rounded-md hover:bg-[#F0AE52] disabled:opacity-45 transition-colors whitespace-nowrap"
            >
              <Check className="w-3.5 h-3.5" />
              <span>{t.settingsView.saveProfileBtn}</span>
            </button>

            <button
              type="button"
              onClick={handleFetchModels}
              disabled={isFetchingModels || !baseUrl.trim()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#F1F5F9] bg-[#181C25] border border-[#252B38] rounded-md hover:border-[#3A4358] disabled:opacity-45 transition-colors whitespace-nowrap"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${isFetchingModels ? "animate-spin" : ""}`}
              />
              <span>
                {isFetchingModels
                  ? t.settingsView.fetchingModels
                  : t.settingsView.fetchModelsBtn}
              </span>
            </button>

            <button
              type="button"
              onClick={handleTestConnection}
              disabled={isTesting || !baseUrl.trim() || !defaultModel.trim()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#CBD5E1] bg-[#181C25] border border-[#252B38] rounded-md hover:border-[#E59A38] disabled:opacity-45 transition-colors whitespace-nowrap"
            >
              <Zap className="w-3.5 h-3.5 text-[#E59A38]" />
              <span>
                {isTesting ? t.settingsView.testingBtn : t.settingsView.testBtn}
              </span>
            </button>
          </div>

          <p className="text-[11px] text-[#64748B] leading-relaxed pt-2 border-t border-[#252B38]">
            {t.settingsView.securityNote}
          </p>
        </section>

        {/* Saved Profiles List */}
        <section className="xl:col-span-5 border border-[#252B38] bg-[#12151C] rounded-lg overflow-hidden">
          <div className="flex items-center justify-between gap-2 px-5 py-3.5 border-b border-[#252B38]">
            <h2 className="text-sm font-semibold text-[#F1F5F9]">
              {t.settingsView.savedProfilesTitle}
            </h2>
            <div className="flex items-center gap-3">
              {profiles.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearAllProfiles}
                  className="text-[11px] text-[#94A3B8] hover:text-[#EF4444] transition-colors whitespace-nowrap"
                >
                  {t.settingsView.clearAllBtn}
                </button>
              )}
              <span className="text-xs font-mono text-[#64748B] tabular-nums">
                {profiles.length}
              </span>
            </div>
          </div>

          {profiles.length === 0 ? (
            <div className="px-5 py-10 text-center text-xs text-[#64748B] leading-relaxed">
              {t.settingsView.noProfiles}
            </div>
          ) : (
            <div className="divide-y divide-[#252B38]">
              {profiles.map((profile) => {
                const isDefault =
                  settings.defaultProvider === "openai_compatible" &&
                  settings.defaultOpenAiProfileId === profile.id;
                const hasKey = profile.apiKey.trim().length > 0;

                return (
                  <div key={profile.id} className="px-5 py-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-[#F1F5F9] truncate">
                            {profile.name}
                          </span>
                          {isDefault && (
                            <span className="text-[11px] font-mono text-[#E59A38]">
                              · {t.settingsView.defaultActive}
                            </span>
                          )}
                        </div>
                        <div className="text-xs font-mono text-[#64748B] truncate mt-0.5">
                          {profile.baseUrl}
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => startEditProfile(profile)}
                          aria-label={t.settingsView.edit}
                          className="p-1.5 text-[#94A3B8] hover:text-[#F1F5F9] transition-colors"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteProfile(profile.id)}
                          aria-label={t.settingsView.delete}
                          className="p-1.5 text-[#64748B] hover:text-[#EF4444] transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-mono text-[#94A3B8] tabular-nums">
                        {profile.defaultModel} · {profile.models.length}{" "}
                        {t.settingsView.modelsCount} ·{" "}
                        {hasKey
                          ? `${t.settingsView.keySaved} (${maskKey(profile.apiKey)})`
                          : t.settingsView.noKey}
                      </span>

                      {!isDefault && (
                        <button
                          type="button"
                          onClick={() =>
                            updateDefaults({
                              defaultProvider: "openai_compatible",
                              defaultOpenAiProfileId: profile.id,
                            })
                          }
                          className="text-xs text-[#E59A38] hover:text-[#F0AE52] font-medium whitespace-nowrap"
                        >
                          {t.settingsView.setDefault}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
