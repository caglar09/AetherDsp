import type { Language } from "../types/audio";

export function clampDuration(seconds: number): number {
  if (!Number.isFinite(seconds)) return 3600;
  return Math.min(43200, Math.max(60, Math.round(seconds)));
}

export function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  return [hrs, mins, secs].map((v) => String(v).padStart(2, "0")).join(":");
}

export function formatDurationHuman(totalSeconds: number, lang: Language): string {
  const s = Math.max(0, Math.round(totalSeconds));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  if (lang === "tr") {
    const parts: string[] = [];
    if (hrs > 0) parts.push(`${hrs} saat`);
    if (mins > 0) parts.push(`${mins} dk`);
    if (secs > 0 && hrs === 0) parts.push(`${secs} sn`);
    return parts.join(" ") || "1 dk";
  }
  const parts: string[] = [];
  if (hrs > 0) parts.push(`${hrs}h`);
  if (mins > 0) parts.push(`${mins}m`);
  if (secs > 0 && hrs === 0) parts.push(`${secs}s`);
  return parts.join(" ") || "1m";
}

export function formatHz(hz: number): string {
  if (hz >= 1000) {
    return `${(hz / 1000).toFixed(1)} kHz`;
  }
  return `${Math.round(hz)} Hz`;
}

export function formatPan(pan: number): string {
  const pct = Math.round(pan * 100);
  if (Math.abs(pct) <= 2) return "C";
  return pct < 0 ? `L ${Math.abs(pct)}` : `R ${pct}`;
}

export function formatBytes(bytes: number): string {
  if (bytes >= 1024 * 1024 * 1024) {
    return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
  }
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}
