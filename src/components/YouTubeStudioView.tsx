import { useEffect, useRef, useState } from "react";
import {
  Check,
  Copy,
  Download,
  Image as ImageIcon,
  RefreshCw,
  Settings,
  Upload,
  X,
} from "lucide-react";
import type { UiStrings } from "../data/i18n";
import { BACKDROP_PRESETS, ENGINE_MAP } from "../data/presets";
import type {
  AiSettingsPayload,
  CoverConfig,
  Language,
  SeoPackage,
  SoundRecipe,
} from "../types/audio";
import { formatDurationHuman } from "../utils/format";

interface YouTubeStudioViewProps {
  recipe: SoundRecipe;
  language: Language;
  t: UiStrings;
  aiSettings: AiSettingsPayload | null;
  onOpenSettings: () => void;
  onNotify: (msg: string) => void;
}

export function YouTubeStudioView({
  recipe,
  language,
  t,
  aiSettings,
  onOpenSettings,
  onNotify,
}: YouTubeStudioViewProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const uploadInputRef = useRef<HTMLInputElement | null>(null);

  const [cover, setCover] = useState<CoverConfig>({
    backdropId: recipe.defaultBackdropId || "rain_cabin",
    customImageUrl: null,
    title: recipe.name,
    subtitle:
      language === "tr"
        ? "Derin Uyku · Odaklanma · Kesintisiz Prosedürel Ses"
        : "Deep Sleep · Focus · Seamless Procedural Ambience",
    showDuration: true,
    showWaveform: true,
    scrimOpacity: 0.48,
    textAlign: "left",
  });

  const [audience, setAudience] = useState("");
  const [selectedTargetKey, setSelectedTargetKey] = useState<string>("gemini");
  const [selectedModel, setSelectedModel] = useState<string>("gemini-helium");
  const [seoData, setSeoData] = useState<SeoPackage | null>(null);
  const [seoLoading, setSeoLoading] = useState(false);
  const [seoError, setSeoError] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Sync default provider & model when settings load or update
  useEffect(() => {
    if (!aiSettings) return;
    if (
      aiSettings.defaultProvider === "openai_compatible" &&
      aiSettings.defaultOpenAiProfileId
    ) {
      const prof = aiSettings.profiles.find(
        (p) => p.id === aiSettings.defaultOpenAiProfileId
      );
      if (prof) {
        setSelectedTargetKey(`profile:${prof.id}`);
        setSelectedModel(prof.defaultModel);
        return;
      }
    }
    setSelectedTargetKey("gemini");
    setSelectedModel(aiSettings.defaultGeminiModel || "gemini-helium");
  }, [aiSettings]);

  const activeCompatProfile = selectedTargetKey.startsWith("profile:")
    ? aiSettings?.profiles.find((p) => p.id === selectedTargetKey.slice(8))
    : undefined;

  const availableModels = activeCompatProfile
    ? activeCompatProfile.models
    : (aiSettings?.geminiModels ?? [
        { id: "gemini-helium", label: "Gemini Helium (Recommended)" },
        { id: "gemini-3.5-flash-lite", label: "Gemini 3.5 Flash Lite" },
      ]).map((m) => m.id);

  const handleSelectTargetKey = (nextKey: string) => {
    setSelectedTargetKey(nextKey);
    if (nextKey === "gemini") {
      setSelectedModel(aiSettings?.defaultGeminiModel || "gemini-helium");
    } else if (nextKey.startsWith("profile:")) {
      const prof = aiSettings?.profiles.find((p) => p.id === nextKey.slice(8));
      if (prof) setSelectedModel(prof.defaultModel);
    }
  };

  // Sync default headline & backdrop when user switches presets
  useEffect(() => {
    setCover((prev) => ({
      ...prev,
      title: language === "tr" ? recipe.name : recipe.nameEn || recipe.name,
      backdropId: recipe.defaultBackdropId || prev.backdropId,
    }));
  }, [recipe.id, recipe.name, recipe.nameEn, recipe.defaultBackdropId, language]);

  const activeBackdrop =
    BACKDROP_PRESETS.find((b) => b.id === cover.backdropId) || BACKDROP_PRESETS[0];

  // Draw 1280x720 cover live onto HTML5 Canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const W = 1280;
    const H = 720;
    canvas.width = W;
    canvas.height = H;

    let cancelled = false;

    const drawOverlay = () => {
      // Measured contrast scrim
      const grad = ctx.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, `rgba(7, 9, 13, ${Math.min(0.9, cover.scrimOpacity * 0.55)})`);
      grad.addColorStop(0.5, `rgba(7, 9, 13, ${cover.scrimOpacity})`);
      grad.addColorStop(1, `rgba(7, 9, 13, ${Math.min(0.95, cover.scrimOpacity + 0.32)})`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      // Subtle studio vignette
      const rad = ctx.createRadialGradient(W / 2, H / 2, W * 0.25, W / 2, H / 2, W * 0.72);
      rad.addColorStop(0, "rgba(0,0,0,0)");
      rad.addColorStop(1, "rgba(0,0,0,0.48)");
      ctx.fillStyle = rad;
      ctx.fillRect(0, 0, W, H);

      const durationText = formatDurationHuman(recipe.durationSeconds, language).toUpperCase();
      const alignX = cover.textAlign === "center" ? W / 2 : 84;
      ctx.textAlign = cover.textAlign;

      // Optional duration metadata line (clean unboxed studio text, no pill)
      if (cover.showDuration) {
        ctx.font = '600 22px "JetBrains Mono", monospace';
        ctx.fillStyle = "#E59A38";
        ctx.fillText(
          `${durationText}  ·  48KHZ STEREO AMBIENCE`,
          alignX,
          cover.textAlign === "center" ? 275 : 465
        );
      }

      // Main Title (word-wrapped cleanly across max width)
      ctx.font = '700 66px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = "#F8FAFC";
      const maxWidth = cover.textAlign === "center" ? 960 : 880;
      const words = (cover.title || "Ambient Soundscape").split(/\s+/);
      const lines: string[] = [];
      let line = "";
      for (const word of words) {
        const test = line ? `${line} ${word}` : word;
        if (ctx.measureText(test).width > maxWidth && line) {
          lines.push(line);
          line = word;
        } else {
          line = test;
        }
      }
      if (line) lines.push(line);

      const startY = cover.textAlign === "center" ? 355 : 538;
      lines.slice(0, 2).forEach((ln, idx) => {
        ctx.fillText(ln, alignX, startY + idx * 78);
      });

      // Subtitle
      const subY = startY + Math.min(2, lines.length) * 78 - 10;
      ctx.font = '400 26px "DM Sans", sans-serif';
      ctx.fillStyle = "rgba(226, 232, 240, 0.84)";
      ctx.fillText(cover.subtitle.slice(0, 84), alignX, subY);

      // Minimal acoustic waveform line at bottom
      if (cover.showWaveform) {
        const barCount = 72;
        const barW = 4;
        const gap = 8;
        const totalW = barCount * (barW + gap);
        const startX = cover.textAlign === "center" ? (W - totalW) / 2 : 84;
        const baseY = H - 56;

        for (let i = 0; i < barCount; i++) {
          const norm = i / barCount;
          const h =
            6 +
            Math.abs(Math.sin(norm * Math.PI * 5 + recipe.seed)) * 18 +
            Math.abs(Math.cos(norm * Math.PI * 13)) * 10;
          ctx.fillStyle =
            i % 9 === 0 ? "rgba(229, 154, 56, 0.85)" : "rgba(241, 245, 249, 0.35)";
          ctx.fillRect(startX + i * (barW + gap), baseY - h / 2, barW, h);
        }
      }
    };

    const drawGradientFallback = () => {
      const bgGrad = ctx.createLinearGradient(0, 0, W, H);
      if (cover.backdropId === "warm_amber_focus") {
        bgGrad.addColorStop(0, "#24170c");
        bgGrad.addColorStop(0.55, "#110d0b");
        bgGrad.addColorStop(1, "#07080b");
      } else {
        bgGrad.addColorStop(0, "#141822");
        bgGrad.addColorStop(0.6, "#0b0d11");
        bgGrad.addColorStop(1, "#060709");
      }
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, W, H);
      drawOverlay();
    };

    const imgSrc = cover.customImageUrl || activeBackdrop.imageUrl;
    if (imgSrc) {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => {
        if (cancelled) return;
        // Center-crop cover fill
        const scale = Math.max(W / img.width, H / img.height);
        const dw = img.width * scale;
        const dh = img.height * scale;
        ctx.drawImage(img, (W - dw) / 2, (H - dh) / 2, dw, dh);
        drawOverlay();
      };
      img.onerror = () => {
        if (!cancelled) drawGradientFallback();
      };
      img.src = imgSrc;
    } else {
      drawGradientFallback();
    }

    return () => {
      cancelled = true;
    };
  }, [cover, activeBackdrop, recipe.durationSeconds, recipe.seed, language]);

  const handleDownloadCover = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "cover.png";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      onNotify(t.toast.coverDownloaded);
    }, "image/png");
  };

  const handleUploadBackdrop = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setCover((prev) => ({ ...prev, customImageUrl: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleGenerateSeo = async () => {
    setSeoLoading(true);
    setSeoError(null);
    try {
      const anySolo = recipe.layers.some((l) => l.solo);
      const activeLayers = recipe.layers
        .filter((l) => !l.muted && (!anySolo || l.solo) && l.volume > 0)
        .map((l) => ({
          engineType: l.engineType,
          label:
            language === "tr"
              ? ENGINE_MAP[l.engineType].nameTr
              : ENGINE_MAP[l.engineType].nameEn,
          volumePercent: Math.round(l.volume * 100),
          lowpassHz: l.lowpassHz,
          highpassHz: l.highpassHz,
        }));

      const isCompat = Boolean(activeCompatProfile);
      const res = await fetch("/api/seo/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          recipeName: language === "tr" ? recipe.name : recipe.nameEn || recipe.name,
          durationSeconds: recipe.durationSeconds,
          language,
          targetAudience: audience,
          layers: activeLayers,
          provider: isCompat ? "openai_compatible" : "gemini",
          providerLabel: activeCompatProfile?.name,
          baseUrl: activeCompatProfile?.baseUrl,
          apiKey: activeCompatProfile?.apiKey,
          model: selectedModel.trim() || activeCompatProfile?.defaultModel || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || `HTTP ${res.status}`);
      }
      setSeoData(data as SeoPackage);
    } catch (err) {
      setSeoError(
        err instanceof Error ? err.message : "Failed to generate YouTube SEO metadata."
      );
    } finally {
      setSeoLoading(false);
    }
  };

  const copyText = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      onNotify(t.toast.copiedClipboard);
      window.setTimeout(() => setCopiedKey(null), 1600);
    } catch {
      // Ignore clipboard permission failure
    }
  };

  return (
    <div className="space-y-8">
      {/* Section 1: 16:9 YouTube Cover Studio */}
      <section className="border border-[#252B38] bg-[#12151C] rounded-lg p-5 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-lg font-semibold text-[#F1F5F9]">
              {t.youtubeView.coverTitle}
            </h1>
            <p className="text-xs text-[#94A3B8] mt-1">{t.youtubeView.coverSubtitle}</p>
          </div>
          <button
            type="button"
            onClick={handleDownloadCover}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-[#E59A38] text-[#0B0D11] rounded-md hover:bg-[#F0AE52] transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{t.youtubeView.downloadCoverPng}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Canvas 16:9 Live Preview */}
          <div className="xl:col-span-7 space-y-3">
            <div className="aspect-video w-full rounded-md overflow-hidden border border-[#252B38] bg-[#0B0D11]">
              <canvas
                ref={canvasRef}
                className="w-full h-full block object-cover"
                aria-label="16:9 YouTube Cover Preview"
              />
            </div>

            {/* Backdrop Selector Strip */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#94A3B8]">
                  {t.youtubeView.backdropLabel}
                </span>
                <div className="flex items-center gap-2">
                  {cover.customImageUrl && (
                    <button
                      type="button"
                      onClick={() =>
                        setCover((prev) => ({ ...prev, customImageUrl: null }))
                      }
                      className="inline-flex items-center gap-1 text-xs text-[#FCA5A5] hover:text-[#EF4444]"
                    >
                      <X className="w-3 h-3" />
                      <span>{t.youtubeView.clearUpload}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => uploadInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 text-xs text-[#E59A38] hover:text-[#F0AE52]"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>{t.youtubeView.uploadImage}</span>
                  </button>
                  <input
                    ref={uploadInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) {
                        handleUploadBackdrop(f);
                        e.target.value = "";
                      }
                    }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                {BACKDROP_PRESETS.map((preset) => {
                  const selected =
                    !cover.customImageUrl && cover.backdropId === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() =>
                        setCover((prev) => ({
                          ...prev,
                          backdropId: preset.id,
                          customImageUrl: null,
                        }))
                      }
                      className={`group relative aspect-video rounded overflow-hidden border transition-all ${
                        selected
                          ? "border-[#E59A38] ring-1 ring-[#E59A38]"
                          : "border-[#252B38] hover:border-[#475569]"
                      }`}
                      title={language === "tr" ? preset.nameTr : preset.nameEn}
                    >
                      {preset.imageUrl ? (
                        <img
                          src={preset.imageUrl}
                          alt={language === "tr" ? preset.nameTr : preset.nameEn}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div
                          className="w-full h-full flex items-center justify-center"
                          style={{ background: preset.gradientCss }}
                        >
                          <ImageIcon className="w-4 h-4 text-[#64748B]" />
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Cover Text & Overlay Controls */}
          <div className="xl:col-span-5 space-y-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#CBD5E1]">
                {t.youtubeView.headlineLabel}
              </label>
              <input
                type="text"
                value={cover.title}
                onChange={(e) =>
                  setCover((prev) => ({ ...prev, title: e.target.value }))
                }
                className="w-full px-3 py-2 text-sm bg-[#0B0D11] border border-[#252B38] rounded-md text-[#F1F5F9] focus:outline-none focus:border-[#E59A38]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#CBD5E1]">
                {t.youtubeView.sublineLabel}
              </label>
              <input
                type="text"
                value={cover.subtitle}
                onChange={(e) =>
                  setCover((prev) => ({ ...prev, subtitle: e.target.value }))
                }
                className="w-full px-3 py-2 text-sm bg-[#0B0D11] border border-[#252B38] rounded-md text-[#F1F5F9] focus:outline-none focus:border-[#E59A38]"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="text-[#94A3B8]">{t.youtubeView.darknessLabel}</span>
                <span className="font-mono text-[#CBD5E1] tabular-nums">
                  {Math.round(cover.scrimOpacity * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0.15}
                max={0.85}
                step={0.05}
                value={cover.scrimOpacity}
                onChange={(e) =>
                  setCover((prev) => ({
                    ...prev,
                    scrimOpacity: Number(e.target.value),
                  }))
                }
                className="w-full studio-slider"
              />
            </div>

            <div className="space-y-1.5">
              <span className="block text-xs text-[#94A3B8]">
                {t.youtubeView.alignLabel}
              </span>
              <div className="grid grid-cols-2 gap-1.5">
                {(["left", "center"] as const).map((align) => (
                  <button
                    key={align}
                    type="button"
                    onClick={() =>
                      setCover((prev) => ({ ...prev, textAlign: align }))
                    }
                    className={`py-1.5 text-xs font-medium rounded border transition-colors ${
                      cover.textAlign === align
                        ? "bg-[#1E2330] border-[#E59A38] text-[#F1F5F9]"
                        : "bg-[#181C25] border-[#252B38] text-[#94A3B8]"
                    }`}
                  >
                    {align === "left"
                      ? t.youtubeView.alignLeft
                      : t.youtubeView.alignCenter}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2.5 pt-2 border-t border-[#252B38] text-xs">
              <label className="flex items-center gap-2.5 text-[#CBD5E1] cursor-pointer">
                <input
                  type="checkbox"
                  checked={cover.showDuration}
                  onChange={(e) =>
                    setCover((prev) => ({ ...prev, showDuration: e.target.checked }))
                  }
                  className="accent-[#E59A38]"
                />
                <span>{t.youtubeView.showDurationToggle}</span>
              </label>

              <label className="flex items-center gap-2.5 text-[#CBD5E1] cursor-pointer">
                <input
                  type="checkbox"
                  checked={cover.showWaveform}
                  onChange={(e) =>
                    setCover((prev) => ({ ...prev, showWaveform: e.target.checked }))
                  }
                  className="accent-[#E59A38]"
                />
                <span>{t.youtubeView.showWaveformToggle}</span>
              </label>
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Multi-Provider AI YouTube SEO & Prompt Studio */}
      <section className="border border-[#252B38] bg-[#12151C] rounded-lg p-5 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-[#F1F5F9]">
              {t.youtubeView.seoTitle}
            </h2>
            <p className="text-xs text-[#94A3B8] mt-1">{t.youtubeView.seoSubtitle}</p>
          </div>

          <button
            type="button"
            onClick={onOpenSettings}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#CBD5E1] bg-[#181C25] border border-[#252B38] rounded-md hover:border-[#E59A38] hover:text-[#F1F5F9] transition-colors whitespace-nowrap shrink-0"
          >
            <Settings className="w-3.5 h-3.5 text-[#E59A38]" />
            <span>{t.youtubeView.manageProviders}</span>
          </button>
        </div>

        {/* Provider & Model Selector Row */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-4 space-y-1.5">
            <label className="block text-xs font-medium text-[#CBD5E1]">
              {t.youtubeView.providerLabel}
            </label>
            <select
              value={selectedTargetKey}
              onChange={(e) => handleSelectTargetKey(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-[#0B0D11] border border-[#252B38] rounded-md text-[#F1F5F9] focus:outline-none focus:border-[#E59A38]"
            >
              <option value="gemini">Google Gemini</option>
              {(aiSettings?.profiles ?? []).map((p) => (
                <option key={p.id} value={`profile:${p.id}`}>
                  {p.name} (OpenAI-Compatible)
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-4 space-y-1.5">
            <label className="block text-xs font-medium text-[#CBD5E1]">
              {t.youtubeView.modelLabel}
            </label>
            {activeCompatProfile ? (
              <>
                <input
                  type="text"
                  list="seo-compat-model-options"
                  value={selectedModel}
                  onChange={(e) => setSelectedModel(e.target.value)}
                  placeholder={t.youtubeView.customModelPlaceholder}
                  className="w-full px-3 py-2 text-xs font-mono bg-[#0B0D11] border border-[#252B38] rounded-md text-[#F1F5F9] placeholder-[#64748B] focus:outline-none focus:border-[#E59A38]"
                />
                <datalist id="seo-compat-model-options">
                  {availableModels.map((m) => (
                    <option key={m} value={m} />
                  ))}
                </datalist>
              </>
            ) : (
              <select
                value={selectedModel}
                onChange={(e) => setSelectedModel(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono bg-[#0B0D11] border border-[#252B38] rounded-md text-[#F1F5F9] focus:outline-none focus:border-[#E59A38]"
              >
                {(aiSettings?.geminiModels ?? [
                  { id: "gemini-helium", label: "Gemini Helium (Recommended)" },
                  { id: "gemini-3.5-flash-lite", label: "Gemini 3.5 Flash Lite" },
                ]).map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="md:col-span-4 space-y-1.5">
            <label className="block text-xs font-medium text-[#CBD5E1]">
              {t.youtubeView.audienceLabel}
            </label>
            <input
              type="text"
              value={audience}
              onChange={(e) => setAudience(e.target.value)}
              placeholder={t.youtubeView.audiencePlaceholder}
              className="w-full px-3 py-2 text-xs bg-[#0B0D11] border border-[#252B38] rounded-md text-[#F1F5F9] placeholder-[#64748B] focus:outline-none focus:border-[#E59A38]"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleGenerateSeo}
            disabled={seoLoading || recipe.layers.length === 0}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold bg-[#E59A38] text-[#0B0D11] rounded-md hover:bg-[#F0AE52] disabled:opacity-45 transition-colors whitespace-nowrap shrink-0"
          >
            <RefreshCw className={`w-4 h-4 ${seoLoading ? "animate-spin" : ""}`} />
            <span>
              {seoLoading ? t.youtubeView.generatingSeo : t.youtubeView.generateSeoBtn}
            </span>
          </button>

          {seoData?._meta && (
            <span className="text-xs font-mono text-[#94A3B8]">
              {t.youtubeView.generatedBy}:{" "}
              <span className="text-[#F1F5F9]">
                {seoData._meta.providerLabel} · {seoData._meta.model}
              </span>
            </span>
          )}
        </div>

        {seoError && (
          <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-md bg-[#EF4444]/10 border border-[#EF4444]/40 text-xs text-[#FCA5A5]">
            <span>{seoError}</span>
            <button
              type="button"
              onClick={handleGenerateSeo}
              className="px-3 py-1 rounded bg-[#181C25] text-[#F1F5F9] border border-[#252B38] hover:border-[#E59A38]"
            >
              {t.youtubeView.retry}
            </button>
          </div>
        )}

        {seoLoading && !seoData && (
          <div className="space-y-3 py-4">
            <div className="h-4 w-2/3 bg-[#181C25] rounded" />
            <div className="h-20 w-full bg-[#181C25] rounded" />
            <div className="h-14 w-5/6 bg-[#181C25] rounded" />
          </div>
        )}

        {!seoLoading && !seoData && !seoError && (
          <p className="text-xs text-[#64748B] py-4 border-t border-[#252B38]">
            {t.youtubeView.emptySeoHint}
          </p>
        )}

        {seoData && (
          <div className="space-y-6 pt-4 border-t border-[#252B38]">
            {/* Titles */}
            <div className="space-y-2.5">
              <h3 className="text-xs font-semibold text-[#94A3B8]">
                {t.youtubeView.titlesHeading}
              </h3>
              <div className="divide-y divide-[#252B38] border border-[#252B38] rounded-md bg-[#0E1117]">
                {seoData.titles.map((title, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-sm text-[#F1F5F9]"
                  >
                    <span>{title}</span>
                    <button
                      type="button"
                      onClick={() => copyText(`title-${idx}`, title)}
                      className="inline-flex items-center gap-1 text-xs text-[#94A3B8] hover:text-[#E59A38] shrink-0"
                    >
                      {copiedKey === `title-${idx}` ? (
                        <Check className="w-3.5 h-3.5 text-[#22C55E]" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {copiedKey === `title-${idx}`
                          ? t.youtubeView.copied
                          : t.youtubeView.copy}
                      </span>
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Description & Chapters */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold text-[#94A3B8]">
                    {t.youtubeView.descriptionHeading}
                  </h3>
                  <button
                    type="button"
                    onClick={() => copyText("desc", seoData.description)}
                    className="inline-flex items-center gap-1 text-xs text-[#E59A38] hover:text-[#F0AE52]"
                  >
                    {copiedKey === "desc" ? (
                      <Check className="w-3.5 h-3.5" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {copiedKey === "desc" ? t.youtubeView.copied : t.youtubeView.copy}
                    </span>
                  </button>
                </div>
                <div className="p-3.5 rounded-md bg-[#0E1117] border border-[#252B38] text-xs text-[#CBD5E1] whitespace-pre-wrap leading-relaxed">
                  {seoData.description}
                </div>
              </div>

              <div className="lg:col-span-5 space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold text-[#94A3B8]">
                    {t.youtubeView.chaptersHeading}
                  </h3>
                  <button
                    type="button"
                    onClick={() =>
                      copyText(
                        "chapters",
                        seoData.chapters
                          .map((c) => `${c.timestamp} ${c.label}`)
                          .join("\n")
                      )
                    }
                    className="inline-flex items-center gap-1 text-xs text-[#E59A38] hover:text-[#F0AE52]"
                  >
                    {copiedKey === "chapters" ? (
                      <Check className="w-3.5 h-3.5" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {copiedKey === "chapters"
                        ? t.youtubeView.copied
                        : t.youtubeView.copy}
                    </span>
                  </button>
                </div>
                <div className="p-3.5 rounded-md bg-[#0E1117] border border-[#252B38] space-y-2">
                  {seoData.chapters.map((ch, idx) => (
                    <div
                      key={idx}
                      className="flex items-baseline gap-3 text-xs font-mono tabular-nums"
                    >
                      <span className="text-[#E59A38] shrink-0">{ch.timestamp}</span>
                      <span className="font-sans text-[#CBD5E1]">{ch.label}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Tags (Unboxed clean comma-separated text per Zero-Pill rule) */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold text-[#94A3B8]">
                  {t.youtubeView.tagsHeading}
                </h3>
                <button
                  type="button"
                  onClick={() => copyText("tags", seoData.tags.join(", "))}
                  className="inline-flex items-center gap-1 text-xs text-[#E59A38] hover:text-[#F0AE52]"
                >
                  {copiedKey === "tags" ? (
                    <Check className="w-3.5 h-3.5" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {copiedKey === "tags" ? t.youtubeView.copied : t.youtubeView.copy}
                  </span>
                </button>
              </div>
              <p className="p-3.5 rounded-md bg-[#0E1117] border border-[#252B38] text-xs font-mono text-[#CBD5E1] leading-relaxed">
                {seoData.tags.join(" · ")}
              </p>
            </div>

            {/* Monetization Tips & AI Prompts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="space-y-2">
                <h3 className="text-xs font-semibold text-[#94A3B8]">
                  {t.youtubeView.tipsHeading}
                </h3>
                <ul className="space-y-2 text-xs text-[#CBD5E1] leading-relaxed list-disc list-inside p-3.5 rounded-md bg-[#0E1117] border border-[#252B38]">
                  {seoData.differentiationTips.map((tip, idx) => (
                    <li key={idx}>{tip}</li>
                  ))}
                </ul>
              </div>

              <div className="space-y-3">
                <div className="space-y-2">
                  <h3 className="text-xs font-semibold text-[#94A3B8]">
                    {t.youtubeView.audioPromptsHeading}
                  </h3>
                  <div className="space-y-2 p-3.5 rounded-md bg-[#0E1117] border border-[#252B38]">
                    {seoData.audioPrompts.map((p, idx) => (
                      <div
                        key={idx}
                        className="flex items-start justify-between gap-2 text-xs text-[#CBD5E1]"
                      >
                        <span className="leading-relaxed">{p}</span>
                        <button
                          type="button"
                          onClick={() => copyText(`ap-${idx}`, p)}
                          className="text-[#94A3B8] hover:text-[#E59A38] shrink-0 pt-0.5"
                          aria-label={t.youtubeView.copy}
                        >
                          {copiedKey === `ap-${idx}` ? (
                            <Check className="w-3.5 h-3.5 text-[#22C55E]" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-semibold text-[#94A3B8]">
                      {t.youtubeView.visualPromptHeading}
                    </h3>
                    <button
                      type="button"
                      onClick={() => copyText("vis", seoData.thumbnailPrompt)}
                      className="text-xs text-[#E59A38] hover:text-[#F0AE52]"
                    >
                      {copiedKey === "vis" ? t.youtubeView.copied : t.youtubeView.copy}
                    </button>
                  </div>
                  <p className="p-3 rounded-md bg-[#0E1117] border border-[#252B38] text-xs text-[#CBD5E1] leading-relaxed">
                    {seoData.thumbnailPrompt}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
