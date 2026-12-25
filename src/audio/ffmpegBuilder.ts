import { ENGINE_MAP } from "../data/presets";
import type { SoundRecipe } from "../types/audio";

export type FfmpegPipelineMode = "master_loop" | "pure_noise";
export type FfmpegOutputFormat = "mp3" | "wav" | "mp4";

export interface FfmpegOptions {
  mode: FfmpegPipelineMode;
  format: FfmpegOutputFormat;
  bitrateKbps: 192 | 256 | 320;
  includeCoverImage: boolean;
  masterFileName: string;
  coverFileName: string;
}

export function slugifyFileName(name: string): string {
  return (
    name
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/ğ/g, "g")
      .replace(/ü/g, "u")
      .replace(/ş/g, "s")
      .replace(/ı/g, "i")
      .replace(/ö/g, "o")
      .replace(/ç/g, "c")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 48) || "aetherdsp-mix"
  );
}

export function formatDurationShort(totalSeconds: number): string {
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  if (hrs > 0 && mins === 0) return `${hrs}h`;
  if (hrs > 0) return `${hrs}h${mins}m`;
  return `${Math.max(1, mins)}m`;
}

export function buildFfmpegCommand(
  recipe: SoundRecipe,
  options: FfmpegOptions
): { command: string; outputFileName: string; usedNoiseLayers: number } {
  const dur = Math.max(60, Math.min(43200, Math.round(recipe.durationSeconds)));
  const fadeIn = Math.min(recipe.fadeInSec, Math.floor(dur * 0.1));
  const fadeOut = Math.min(recipe.fadeOutSec, Math.floor(dur * 0.1));
  const fadeOutStart = Math.max(0, dur - fadeOut);
  const slug = slugifyFileName(recipe.name);
  const durTag = formatDurationShort(dur);
  const ext = options.format;
  const outputFileName = `${slug}-${durTag}.${ext}`;

  const anySolo = recipe.layers.some((l) => l.solo);
  const activeLayers = recipe.layers.filter(
    (l) => !l.muted && (!anySolo || l.solo) && l.volume > 0
  );

  const noiseLayers = activeLayers.filter((l) => Boolean(ENGINE_MAP[l.engineType].ffmpegNoiseColor));

  const afFadeParts: string[] = [];
  if (fadeIn > 0) afFadeParts.push(`afade=t=in:st=0:d=${fadeIn}`);
  if (fadeOut > 0) afFadeParts.push(`afade=t=out:st=${fadeOutStart}:d=${fadeOut}`);
  const fadeFilter = afFadeParts.join(",");

  if (options.mode === "pure_noise" && noiseLayers.length > 0) {
    const inputs = noiseLayers
      .map((l, idx) => {
        const color = ENGINE_MAP[l.engineType].ffmpegNoiseColor || "brown";
        const amp = Math.max(0.05, Number((l.volume * recipe.masterVolume * 0.5).toFixed(3)));
        const layerSeed = recipe.seed + idx * 137;
        return `  -f lavfi -i "anoisesrc=color=${color}:amplitude=${amp}:sample_rate=48000:seed=${layerSeed}"`;
      })
      .join(" \\\n");

    const perLayerChains = noiseLayers
      .map(
        (l, idx) =>
          `[${idx}:a]highpass=f=${Math.round(l.highpassHz)},lowpass=f=${Math.round(l.lowpassHz)}[a${idx}]`
      )
      .join(";");

    const mixInputs = noiseLayers.map((_, idx) => `[a${idx}]`).join("");
    const mixFilter =
      noiseLayers.length > 1
        ? `${perLayerChains};${mixInputs}amix=inputs=${noiseLayers.length}:normalize=0${fadeFilter ? `,${fadeFilter}` : ""}[aout]`
        : `${perLayerChains};[a0]anull${fadeFilter ? `,${fadeFilter}` : ""}[aout]`;

    if (options.format === "mp4") {
      const videoInput = options.includeCoverImage
        ? `  -loop 1 -framerate 2 -i "${options.coverFileName}" \\\n`
        : `  -f lavfi -i "color=c=#0B0D11:s=1920x1080:r=2" \\\n`;

      // Shift audio input indices by +1 when video is input 0
      const shiftedChains = noiseLayers
        .map(
          (l, idx) =>
            `[${idx + 1}:a]highpass=f=${Math.round(l.highpassHz)},lowpass=f=${Math.round(l.lowpassHz)}[a${idx}]`
        )
        .join(";");
      const shiftedMix =
        noiseLayers.length > 1
          ? `${shiftedChains};${mixInputs}amix=inputs=${noiseLayers.length}:normalize=0${fadeFilter ? `,${fadeFilter}` : ""}[aout]`
          : `${shiftedChains};[a0]anull${fadeFilter ? `,${fadeFilter}` : ""}[aout]`;

      const cmd = [
        "ffmpeg -y \\",
        videoInput + inputs + " \\",
        `  -filter_complex "${shiftedMix}" \\`,
        `  -map 0:v -map "[aout]" -t ${dur} \\`,
        `  -c:v libx264 -tune stillimage -preset veryfast -crf 24 -pix_fmt yuv420p \\`,
        `  -c:a aac -b:a ${options.bitrateKbps}k -shortest \\`,
        `  "${outputFileName}"`,
      ].join("\n");

      return { command: cmd, outputFileName, usedNoiseLayers: noiseLayers.length };
    }

    const codecArgs =
      options.format === "wav"
        ? `-c:a pcm_s16le -ar 48000`
        : `-c:a libmp3lame -b:a ${options.bitrateKbps}k -ar 48000`;

    const cmd = [
      "ffmpeg -y \\",
      inputs + " \\",
      `  -filter_complex "${mixFilter}" \\`,
      `  -map "[aout]" -t ${dur} \\`,
      `  ${codecArgs} \\`,
      `  "${outputFileName}"`,
    ].join("\n");

    return { command: cmd, outputFileName, usedNoiseLayers: noiseLayers.length };
  }

  // Master Loop Pipeline (supports ALL 16 procedural layers seamlessly)
  if (options.format === "mp4") {
    const videoInput = options.includeCoverImage
      ? `  -loop 1 -framerate 2 -i "${options.coverFileName}" \\`
      : `  -f lavfi -i "color=c=#0B0D11:s=1920x1080:r=2" \\`;

    const cmd = [
      "ffmpeg -y \\",
      videoInput,
      `  -stream_loop -1 -i "${options.masterFileName}" \\`,
      `  -t ${dur} \\`,
      fadeFilter ? `  -af "${fadeFilter}" \\` : `  -af "anull" \\`,
      `  -c:v libx264 -tune stillimage -preset veryfast -crf 24 -pix_fmt yuv420p \\`,
      `  -c:a aac -b:a ${options.bitrateKbps}k -ar 48000 -shortest \\`,
      `  "${outputFileName}"`,
    ].join("\n");

    return { command: cmd, outputFileName, usedNoiseLayers: activeLayers.length };
  }

  const codecArgs =
    options.format === "wav"
      ? `-c:a pcm_s16le -ar 48000`
      : `-c:a libmp3lame -b:a ${options.bitrateKbps}k -ar 48000`;

  const cmd = [
    "ffmpeg -y \\",
    `  -stream_loop -1 -i "${options.masterFileName}" \\`,
    `  -t ${dur} \\`,
    fadeFilter ? `  -af "${fadeFilter}" \\` : `  -af "anull" \\`,
    `  ${codecArgs} \\`,
    `  "${outputFileName}"`,
  ].join("\n");

  return { command: cmd, outputFileName, usedNoiseLayers: activeLayers.length };
}

export function buildShellScript(command: string, platform: "sh" | "bat"): string {
  if (platform === "bat") {
    const batCmd = command.replace(/\\\n/g, "^\n");
    return `@echo off\r\necho Starting AetherDSP FFmpeg Render...\r\n${batCmd}\r\necho Done!\r\npause\r\n`;
  }
  return `#!/usr/bin/env bash\nset -euo pipefail\necho "Starting AetherDSP FFmpeg Render..."\n${command}\necho "Render complete."\n`;
}
