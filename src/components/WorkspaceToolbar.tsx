import { useRef, useState } from "react";
import {
  Clock,
  Dices,
  Download,
  Play,
  Save,
  Settings,
  Square,
  Upload,
} from "lucide-react";
import type { UiStrings } from "../data/i18n";
import { DURATION_PRESETS } from "../data/presets";
import type { Language, SoundRecipe } from "../types/audio";
import { clampDuration, formatClock } from "../utils/format";

interface WorkspaceToolbarProps {
  recipe: SoundRecipe;
  isPlaying: boolean;
  remainingSeconds: number;
  language: Language;
  t: UiStrings;
  onTogglePlay: () => void;
  onChangeDuration: (seconds: number) => void;
  onRandomizeSeed: () => void;
  onSaveRecipe: (name: string) => void;
  onExportJson: () => void;
  onImportJson: (file: File) => void;
  onChangeLanguage: (lang: Language) => void;
  isSettingsActive: boolean;
  onOpenSettings: () => void;
}

export function WorkspaceToolbar({
  recipe,
  isPlaying,
  remainingSeconds,
  language,
  t,
  onTogglePlay,
  onChangeDuration,
  onRandomizeSeed,
  onSaveRecipe,
  onExportJson,
  onImportJson,
  onChangeLanguage,
  isSettingsActive,
  onOpenSettings,
}: WorkspaceToolbarProps) {
  const [showCustomTime, setShowCustomTime] = useState(false);
  const [showSavePrompt, setShowSavePrompt] = useState(false);
  const [saveName, setSaveName] = useState("");
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const curHrs = Math.floor(recipe.durationSeconds / 3600);
  const curMins = Math.floor((recipe.durationSeconds % 3600) / 60);
  const curSecs = recipe.durationSeconds % 60;

  const updateTimePart = (h: number, m: number, s: number) => {
    const safeH = Math.max(0, Math.min(12, Number.isFinite(h) ? h : 0));
    const safeM = Math.max(0, Math.min(59, Number.isFinite(m) ? m : 0));
    const safeS = Math.max(0, Math.min(59, Number.isFinite(s) ? s : 0));
    onChangeDuration(clampDuration(safeH * 3600 + safeM * 60 + safeS));
  };

  const handleConfirmSave = () => {
    const trimmed = saveName.trim();
    if (!trimmed) return;
    onSaveRecipe(trimmed);
    setSaveName("");
    setShowSavePrompt(false);
  };

  return (
    <div className="border-b border-[#252B38] bg-[#12151C] px-4 lg:px-6 py-3">
      <div className="flex flex-wrap items-center justify-between gap-4">
        {/* Left: Play/Stop + Live Countdown + Duration Presets */}
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onTogglePlay}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-md text-sm font-semibold transition-colors whitespace-nowrap shrink-0 min-h-[40px] ${
              isPlaying
                ? "bg-[#1E2330] text-[#F1F5F9] border border-[#E59A38] hover:bg-[#252B3B]"
                : "bg-[#E59A38] text-[#0B0D11] hover:bg-[#F0AE52]"
            }`}
          >
            {isPlaying ? (
              <>
                <Square className="w-3.5 h-3.5 fill-current" />
                <span>{t.toolbar.stop}</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>{t.toolbar.play}</span>
              </>
            )}
          </button>

          {/* Digital Time Display */}
          <div className="flex items-center gap-2.5 px-3 py-1.5 rounded-md bg-[#0B0D11] border border-[#252B38] min-h-[40px]">
            <Clock className="w-3.5 h-3.5 text-[#94A3B8] shrink-0" />
            <span className="font-mono text-sm font-medium text-[#F1F5F9] tabular-nums">
              {formatClock(isPlaying ? remainingSeconds : recipe.durationSeconds)}
            </span>
            <span className="text-xs text-[#64748B]" aria-hidden="true">
              ·
            </span>
            <span
              className={`text-xs font-medium whitespace-nowrap ${
                isPlaying ? "text-[#22C55E]" : "text-[#94A3B8]"
              }`}
            >
              {isPlaying ? t.toolbar.playing : t.toolbar.stopped}
            </span>
          </div>

          {/* Quick Duration Presets (1m to 12h) */}
          <div className="flex items-center gap-1 p-1 bg-[#0B0D11] border border-[#252B38] rounded-md overflow-x-auto max-w-full">
            {DURATION_PRESETS.map((preset) => {
              const active = recipe.durationSeconds === preset.seconds;
              return (
                <button
                  key={preset.seconds}
                  type="button"
                  onClick={() => onChangeDuration(preset.seconds)}
                  className={`px-2.5 py-1 text-xs font-mono tabular-nums rounded transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? "bg-[#E59A38] text-[#0B0D11] font-semibold"
                      : "text-[#94A3B8] hover:text-[#F1F5F9] hover:bg-[#181C25]"
                  }`}
                >
                  {language === "tr" ? preset.labelTr : preset.labelEn}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setShowCustomTime((v) => !v)}
              className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                showCustomTime
                  ? "bg-[#1E2330] text-[#E59A38]"
                  : "text-[#94A3B8] hover:text-[#F1F5F9]"
              }`}
            >
              {t.toolbar.customDuration}
            </button>
          </div>
        </div>

        {/* Right: Seed, Save/JSON, Language Switch */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onRandomizeSeed}
            title={t.toolbar.randomizeSeed}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-mono tabular-nums text-[#CBD5E1] bg-[#181C25] border border-[#252B38] rounded-md hover:border-[#3A4358] hover:text-[#F1F5F9] transition-colors whitespace-nowrap shrink-0 min-h-[38px]"
          >
            <Dices className="w-3.5 h-3.5 text-[#E59A38]" />
            <span>
              {t.toolbar.seed} #{recipe.seed}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setSaveName(recipe.name);
              setShowSavePrompt((v) => !v);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#F1F5F9] bg-[#181C25] border border-[#252B38] rounded-md hover:border-[#3A4358] transition-colors whitespace-nowrap shrink-0 min-h-[38px]"
          >
            <Save className="w-3.5 h-3.5 text-[#94A3B8]" />
            <span>{t.toolbar.saveRecipe}</span>
          </button>

          <button
            type="button"
            onClick={onExportJson}
            title={t.toolbar.exportJson}
            className="inline-flex items-center justify-center p-2 text-[#94A3B8] bg-[#181C25] border border-[#252B38] rounded-md hover:text-[#F1F5F9] hover:border-[#3A4358] transition-colors min-h-[38px] min-w-[38px]"
            aria-label={t.toolbar.exportJson}
          >
            <Download className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            title={t.toolbar.importJson}
            className="inline-flex items-center justify-center p-2 text-[#94A3B8] bg-[#181C25] border border-[#252B38] rounded-md hover:text-[#F1F5F9] hover:border-[#3A4358] transition-colors min-h-[38px] min-w-[38px]"
            aria-label={t.toolbar.importJson}
          >
            <Upload className="w-3.5 h-3.5" />
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) {
                onImportJson(file);
                e.target.value = "";
              }
            }}
          />

          <button
            type="button"
            onClick={onOpenSettings}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 min-h-[38px] ${
              isSettingsActive
                ? "bg-[#1E2330] border-[#E59A38] text-[#F1F5F9]"
                : "bg-[#181C25] border-[#252B38] text-[#CBD5E1] hover:border-[#3A4358] hover:text-[#F1F5F9]"
            }`}
          >
            <Settings className="w-3.5 h-3.5 text-[#E59A38]" />
            <span>{t.toolbar.aiSettings}</span>
          </button>

          {/* Bilingual TR / EN Switch */}
          <div
            className="flex items-center p-0.5 bg-[#0B0D11] border border-[#252B38] rounded-md shrink-0"
            role="group"
            aria-label="Language selector"
          >
            <button
              type="button"
              onClick={() => onChangeLanguage("tr")}
              className={`px-2.5 py-1.5 text-xs font-mono font-medium rounded transition-colors whitespace-nowrap ${
                language === "tr"
                  ? "bg-[#1E2330] text-[#F1F5F9]"
                  : "text-[#64748B] hover:text-[#CBD5E1]"
              }`}
            >
              TR
            </button>
            <button
              type="button"
              onClick={() => onChangeLanguage("en")}
              className={`px-2.5 py-1.5 text-xs font-mono font-medium rounded transition-colors whitespace-nowrap ${
                language === "en"
                  ? "bg-[#1E2330] text-[#F1F5F9]"
                  : "text-[#64748B] hover:text-[#CBD5E1]"
              }`}
            >
              EN
            </button>
          </div>
        </div>
      </div>

      {/* Custom Duration Bar (1 min to 12 hours) */}
      {showCustomTime && (
        <div className="mt-3 pt-3 border-t border-[#252B38] flex flex-wrap items-center gap-4 text-xs">
          <span className="font-medium text-[#CBD5E1]">
            {t.toolbar.duration} (1m – 12h):
          </span>
          <div className="flex items-center gap-2">
            <label className="flex items-center gap-1.5 text-[#94A3B8]">
              <span>{t.toolbar.hours}</span>
              <input
                type="number"
                min={0}
                max={12}
                value={curHrs}
                onChange={(e) => updateTimePart(Number(e.target.value), curMins, curSecs)}
                className="w-16 px-2 py-1.5 bg-[#0B0D11] border border-[#252B38] rounded text-[#F1F5F9] font-mono tabular-nums focus:outline-none focus:border-[#E59A38]"
              />
            </label>
            <label className="flex items-center gap-1.5 text-[#94A3B8]">
              <span>{t.toolbar.minutes}</span>
              <input
                type="number"
                min={0}
                max={59}
                value={curMins}
                onChange={(e) => updateTimePart(curHrs, Number(e.target.value), curSecs)}
                className="w-16 px-2 py-1.5 bg-[#0B0D11] border border-[#252B38] rounded text-[#F1F5F9] font-mono tabular-nums focus:outline-none focus:border-[#E59A38]"
              />
            </label>
            <label className="flex items-center gap-1.5 text-[#94A3B8]">
              <span>{t.toolbar.seconds}</span>
              <input
                type="number"
                min={0}
                max={59}
                value={curSecs}
                onChange={(e) => updateTimePart(curHrs, curMins, Number(e.target.value))}
                className="w-16 px-2 py-1.5 bg-[#0B0D11] border border-[#252B38] rounded text-[#F1F5F9] font-mono tabular-nums focus:outline-none focus:border-[#E59A38]"
              />
            </label>
          </div>
          <span className="font-mono text-[#64748B] tabular-nums">
            = {recipe.durationSeconds.toLocaleString()} s
          </span>
        </div>
      )}

      {/* Save Recipe Inline Bar */}
      {showSavePrompt && (
        <div className="mt-3 pt-3 border-t border-[#252B38] flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={saveName}
            onChange={(e) => setSaveName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") handleConfirmSave();
            }}
            placeholder={t.toolbar.recipeNamePlaceholder}
            className="flex-1 min-w-[220px] max-w-md px-3 py-1.5 text-sm bg-[#0B0D11] border border-[#252B38] rounded-md text-[#F1F5F9] placeholder-[#64748B] focus:outline-none focus:border-[#E59A38]"
          />
          <button
            type="button"
            onClick={handleConfirmSave}
            className="px-4 py-1.5 text-xs font-semibold bg-[#E59A38] text-[#0B0D11] rounded-md hover:bg-[#F0AE52] transition-colors whitespace-nowrap"
          >
            {t.toolbar.saveConfirm}
          </button>
          <button
            type="button"
            onClick={() => setShowSavePrompt(false)}
            className="px-3 py-1.5 text-xs font-medium text-[#94A3B8] hover:text-[#F1F5F9] transition-colors whitespace-nowrap"
          >
            {t.toolbar.cancel}
          </button>
        </div>
      )}
    </div>
  );
}
