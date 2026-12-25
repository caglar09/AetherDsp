import { useMemo, useState } from "react";
import { Check, Copy, Download, FileCode2, FileAudio, Terminal } from "lucide-react";
import {
  buildFfmpegCommand,
  buildShellScript,
  slugifyFileName,
  type FfmpegOutputFormat,
  type FfmpegPipelineMode,
} from "../audio/ffmpegBuilder";
import { renderRecipeToWav } from "../audio/wavExporter";
import type { UiStrings } from "../data/i18n";
import { ENGINE_MAP } from "../data/presets";
import type { Language, SoundRecipe } from "../types/audio";
import { formatBytes, formatClock, formatDurationHuman } from "../utils/format";

interface ExportViewProps {
  recipe: SoundRecipe;
  language: Language;
  t: UiStrings;
  onNotify: (msg: string) => void;
}

const LOOP_LENGTH_OPTIONS = [30, 60, 120, 180, 300];

export function ExportView({ recipe, language, t, onNotify }: ExportViewProps) {
  const [wavLengthSec, setWavLengthSec] = useState<number>(60);
  const [isRendering, setIsRendering] = useState(false);
  const [renderProgress, setRenderProgress] = useState(0);
  const [renderError, setRenderError] = useState<string | null>(null);

  const [pipelineMode, setPipelineMode] = useState<FfmpegPipelineMode>("master_loop");
  const [outputFormat, setOutputFormat] = useState<FfmpegOutputFormat>("mp4");
  const [bitrateKbps, setBitrateKbps] = useState<192 | 256 | 320>(192);
  const [includeCoverImage, setIncludeCoverImage] = useState(true);
  const [copiedCmd, setCopiedCmd] = useState(false);

  const slug = useMemo(() => slugifyFileName(recipe.name), [recipe.name]);
  const masterFileName = `${slug}-master-${wavLengthSec}s.wav`;
  const coverFileName = "cover.png";

  const effectiveWavLength =
    recipe.durationSeconds <= 300 ? recipe.durationSeconds : wavLengthSec;
  const isDirectFullDuration = recipe.durationSeconds <= 300;
  // 48000 Hz * 2 channels * 2 bytes + 44 header
  const estimatedWavBytes = effectiveWavLength * 48000 * 4 + 44;

  const hasAnyPureNoiseLayer = useMemo(
    () =>
      recipe.layers.some(
        (l) => !l.muted && l.volume > 0 && Boolean(ENGINE_MAP[l.engineType].ffmpegNoiseColor)
      ),
    [recipe.layers]
  );

  const ffmpegBuild = useMemo(
    () =>
      buildFfmpegCommand(recipe, {
        mode: pipelineMode,
        format: outputFormat,
        bitrateKbps,
        includeCoverImage,
        masterFileName,
        coverFileName,
      }),
    [recipe, pipelineMode, outputFormat, bitrateKbps, includeCoverImage, masterFileName]
  );

  const handleRenderWav = async () => {
    if (recipe.layers.length === 0 || isRendering) return;
    setRenderError(null);
    setIsRendering(true);
    setRenderProgress(5);

    try {
      const result = await renderRecipeToWav(
        recipe,
        effectiveWavLength,
        isDirectFullDuration,
        (pct) => setRenderProgress(pct)
      );

      const url = URL.createObjectURL(result.blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = isDirectFullDuration
        ? `${slug}-${effectiveWavLength}s.wav`
        : masterFileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      onNotify(t.toast.wavExported);
    } catch (err) {
      setRenderError(
        err instanceof Error ? err.message : "Audio rendering failed in this browser."
      );
    } finally {
      setIsRendering(false);
    }
  };

  const handleCopyCommand = async () => {
    try {
      await navigator.clipboard.writeText(ffmpegBuild.command);
      setCopiedCmd(true);
      onNotify(t.toast.copiedClipboard);
      window.setTimeout(() => setCopiedCmd(false), 1800);
    } catch {
      // Clipboard fallback ignored cleanly
    }
  };

  const handleDownloadScript = (platform: "sh" | "bat") => {
    const content = buildShellScript(ffmpegBuild.command, platform);
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `render-${slug}.${platform}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    onNotify(t.toast.scriptDownloaded);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-[#F1F5F9]">{t.exportView.title}</h1>
        <p className="text-sm text-[#94A3B8] mt-1 max-w-3xl">{t.exportView.subtitle}</p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left Column: Browser WAV Renderer */}
        <section className="xl:col-span-5 border border-[#252B38] bg-[#12151C] rounded-lg p-5 space-y-5">
          <div>
            <div className="flex items-center gap-2 text-[#F1F5F9]">
              <FileAudio className="w-4 h-4 text-[#E59A38]" />
              <h2 className="text-sm font-semibold">{t.exportView.wavCardTitle}</h2>
            </div>
            <p className="text-xs text-[#94A3B8] mt-1.5 leading-relaxed">
              {t.exportView.wavCardDesc}
            </p>
          </div>

          {!isDirectFullDuration && (
            <div className="space-y-2">
              <label className="block text-xs font-medium text-[#CBD5E1]">
                {t.exportView.loopLengthLabel}
              </label>
              <div className="grid grid-cols-5 gap-1.5">
                {LOOP_LENGTH_OPTIONS.map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => setWavLengthSec(sec)}
                    className={`py-2 text-xs font-mono tabular-nums rounded border transition-colors ${
                      wavLengthSec === sec
                        ? "bg-[#E59A38] text-[#0B0D11] border-[#E59A38] font-semibold"
                        : "bg-[#181C25] text-[#CBD5E1] border-[#252B38] hover:border-[#3A4358]"
                    }`}
                  >
                    {sec}s
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Clean Spec Grid (No nested cards) */}
          <dl className="grid grid-cols-2 gap-x-4 gap-y-3 py-3 border-y border-[#252B38] text-xs">
            <div>
              <dt className="text-[#64748B]">{t.exportView.sampleRateLabel}</dt>
              <dd className="font-mono text-[#F1F5F9] tabular-nums mt-0.5">48,000 Hz</dd>
            </div>
            <div>
              <dt className="text-[#64748B]">{t.exportView.channelsLabel}</dt>
              <dd className="font-mono text-[#F1F5F9] tabular-nums mt-0.5">Stereo · 16-bit PCM</dd>
            </div>
            <div>
              <dt className="text-[#64748B]">{t.exportView.estimatedSize}</dt>
              <dd className="font-mono text-[#F1F5F9] tabular-nums mt-0.5">
                {formatBytes(estimatedWavBytes)}
              </dd>
            </div>
            <div>
              <dt className="text-[#64748B]">{t.toolbar.seed}</dt>
              <dd className="font-mono text-[#E59A38] tabular-nums mt-0.5">
                #{recipe.seed}
              </dd>
            </div>
          </dl>

          <p className="text-xs text-[#64748B] leading-relaxed">
            {t.exportView.seamlessHint}
          </p>

          {renderError && (
            <div className="p-3 rounded-md bg-[#EF4444]/10 border border-[#EF4444]/40 text-xs text-[#FCA5A5]">
              {renderError}
            </div>
          )}

          <div className="space-y-2.5">
            <button
              type="button"
              onClick={handleRenderWav}
              disabled={isRendering || recipe.layers.length === 0}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold bg-[#E59A38] text-[#0B0D11] rounded-md hover:bg-[#F0AE52] disabled:opacity-45 transition-colors"
            >
              <Download className="w-4 h-4" />
              <span>
                {isRendering
                  ? `${t.exportView.rendering} (${renderProgress}%)`
                  : t.exportView.renderButton}
              </span>
            </button>

            {isRendering && (
              <div className="w-full h-1.5 bg-[#0B0D11] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#E59A38] transition-all duration-150"
                  style={{ width: `${renderProgress}%` }}
                />
              </div>
            )}
          </div>
        </section>

        {/* Right Column: FFmpeg 1-12h Command & Script Pipeline */}
        <section className="xl:col-span-7 border border-[#252B38] bg-[#12151C] rounded-lg p-5 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-[#F1F5F9]">
                <Terminal className="w-4 h-4 text-[#E59A38]" />
                <h2 className="text-sm font-semibold">{t.exportView.ffmpegCardTitle}</h2>
              </div>
              <p className="text-xs text-[#94A3B8] mt-1.5 leading-relaxed">
                {t.exportView.ffmpegCardDesc}
              </p>
            </div>
            <div className="text-right font-mono tabular-nums">
              <div className="text-[11px] text-[#64748B]">
                {t.exportView.targetDuration}
              </div>
              <div className="text-sm font-semibold text-[#E59A38]">
                {formatClock(recipe.durationSeconds)} ({formatDurationHuman(recipe.durationSeconds, language)})
              </div>
            </div>
          </div>

          {/* Pipeline Controls */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-1.5 md:col-span-2">
              <span className="block text-xs text-[#94A3B8]">
                {t.exportView.pipelineMode}
              </span>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => setPipelineMode("master_loop")}
                  className={`px-3 py-2 text-xs font-medium rounded border text-left transition-colors ${
                    pipelineMode === "master_loop"
                      ? "bg-[#1E2330] border-[#E59A38] text-[#F1F5F9]"
                      : "bg-[#181C25] border-[#252B38] text-[#94A3B8] hover:text-[#F1F5F9]"
                  }`}
                >
                  {t.exportView.modeMasterLoop}
                </button>
                <button
                  type="button"
                  onClick={() => setPipelineMode("pure_noise")}
                  disabled={!hasAnyPureNoiseLayer}
                  className={`px-3 py-2 text-xs font-medium rounded border text-left transition-colors disabled:opacity-40 ${
                    pipelineMode === "pure_noise"
                      ? "bg-[#1E2330] border-[#E59A38] text-[#F1F5F9]"
                      : "bg-[#181C25] border-[#252B38] text-[#94A3B8] hover:text-[#F1F5F9]"
                  }`}
                >
                  {t.exportView.modePureNoise}
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="block text-xs text-[#94A3B8]">
                {t.exportView.outputFormat}
              </span>
              <div className="grid grid-cols-3 gap-1">
                {(["mp3", "wav", "mp4"] as FfmpegOutputFormat[]).map((fmt) => (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => setOutputFormat(fmt)}
                    className={`py-2 text-xs font-mono uppercase rounded border transition-colors ${
                      outputFormat === fmt
                        ? "bg-[#E59A38] text-[#0B0D11] border-[#E59A38] font-semibold"
                        : "bg-[#181C25] text-[#CBD5E1] border-[#252B38] hover:border-[#3A4358]"
                    }`}
                  >
                    {fmt}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 text-xs">
            {outputFormat !== "wav" && (
              <div className="flex items-center gap-2">
                <span className="text-[#94A3B8]">{t.exportView.bitrateLabel}:</span>
                {([192, 256, 320] as const).map((br) => (
                  <button
                    key={br}
                    type="button"
                    onClick={() => setBitrateKbps(br)}
                    className={`px-2.5 py-1 font-mono rounded border transition-colors ${
                      bitrateKbps === br
                        ? "bg-[#1E2330] border-[#E59A38] text-[#F1F5F9]"
                        : "bg-[#181C25] border-[#252B38] text-[#94A3B8]"
                    }`}
                  >
                    {br}k
                  </button>
                ))}
              </div>
            )}

            {outputFormat === "mp4" && (
              <label className="inline-flex items-center gap-2 text-[#CBD5E1] cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeCoverImage}
                  onChange={(e) => setIncludeCoverImage(e.target.checked)}
                  className="accent-[#E59A38] rounded"
                />
                <span>{t.exportView.includeCoverVideo}</span>
              </label>
            )}
          </div>

          {pipelineMode === "pure_noise" && (
            <p className="text-xs text-[#94A3B8] bg-[#0B0D11] border border-[#252B38] rounded-md px-3 py-2.5">
              {t.exportView.pureNoiseNotice}
            </p>
          )}

          {/* Command Code Block */}
          <div className="rounded-md bg-[#0B0D11] border border-[#252B38] overflow-hidden">
            <div className="flex items-center justify-between px-3.5 py-2 border-b border-[#252B38] text-xs">
              <span className="font-mono text-[#94A3B8] truncate">
                {ffmpegBuild.outputFileName}
              </span>
              <button
                type="button"
                onClick={handleCopyCommand}
                className="inline-flex items-center gap-1.5 text-[#E59A38] hover:text-[#F0AE52] font-medium whitespace-nowrap shrink-0"
              >
                {copiedCmd ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>{t.exportView.copied}</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>{t.exportView.copyCommand}</span>
                  </>
                )}
              </button>
            </div>
            <pre className="p-3.5 text-xs font-mono text-[#E2E8F0] overflow-x-auto leading-relaxed">
              <code>{ffmpegBuild.command}</code>
            </pre>
          </div>

          {/* Script Download Buttons */}
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => handleDownloadScript("sh")}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-[#F1F5F9] bg-[#181C25] border border-[#252B38] rounded-md hover:border-[#E59A38] transition-colors"
            >
              <FileCode2 className="w-3.5 h-3.5 text-[#E59A38]" />
              <span>{t.exportView.downloadSh}</span>
            </button>
            <button
              type="button"
              onClick={() => handleDownloadScript("bat")}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-[#F1F5F9] bg-[#181C25] border border-[#252B38] rounded-md hover:border-[#E59A38] transition-colors"
            >
              <FileCode2 className="w-3.5 h-3.5 text-[#94A3B8]" />
              <span>{t.exportView.downloadBat}</span>
            </button>
          </div>

          {/* 3-Step Workflow Guide */}
          <div className="pt-4 border-t border-[#252B38]">
            <h3 className="text-xs font-semibold text-[#CBD5E1] mb-2.5">
              {t.exportView.stepGuideTitle}
            </h3>
            <ol className="space-y-1.5 text-xs text-[#94A3B8] list-decimal list-inside leading-relaxed">
              <li>{t.exportView.step1}</li>
              <li>{t.exportView.step2}</li>
              <li>{t.exportView.step3}</li>
            </ol>
          </div>
        </section>
      </div>
    </div>
  );
}
