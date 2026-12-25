import type { SoundRecipe } from "../types/audio";
import { synthesizeProceduralBuffer } from "./dspEngine";

function hashId(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Encode a Stereo AudioBuffer as standard 16-bit PCM WAV binary Blob.
 */
function encodeWav16BitStereo(buffer: AudioBuffer): Blob {
  const numChannels = 2;
  const sampleRate = buffer.sampleRate;
  const length = buffer.length;
  const bytesPerSample = 2;
  const blockAlign = numChannels * bytesPerSample;
  const dataSize = length * blockAlign;
  const arrayBuffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(arrayBuffer);

  const writeStr = (offset: number, s: string) => {
    for (let i = 0; i < s.length; i++) {
      view.setUint8(offset + i, s.charCodeAt(i));
    }
  };

  writeStr(0, "RIFF");
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true); // 16-bit
  writeStr(36, "data");
  view.setUint32(40, dataSize, true);

  const left = buffer.getChannelData(0);
  const right = buffer.numberOfChannels > 1 ? buffer.getChannelData(1) : left;

  let offset = 44;
  for (let i = 0; i < length; i++) {
    const l = Math.max(-1, Math.min(1, left[i]));
    const r = Math.max(-1, Math.min(1, right[i]));
    view.setInt16(offset, l < 0 ? l * 0x8000 : l * 0x7fff, true);
    view.setInt16(offset + 2, r < 0 ? r * 0x8000 : r * 0x7fff, true);
    offset += 4;
  }

  return new Blob([arrayBuffer], { type: "audio/wav" });
}

export interface WavRenderResult {
  blob: Blob;
  sizeBytes: number;
  durationSec: number;
  sampleRate: number;
}

/**
 * Render active recipe offline at 48kHz Stereo with equal-power seamless loop crossfade.
 */
export async function renderRecipeToWav(
  recipe: SoundRecipe,
  renderDurationSec: number,
  applyFades: boolean,
  onProgress?: (percent: number) => void
): Promise<WavRenderResult> {
  const sampleRate = 48000;
  const clampedDur = Math.min(300, Math.max(10, Math.round(renderDurationSec)));
  const crossfadeSec = applyFades ? 0 : Math.min(recipe.crossfadeSec, clampedDur * 0.2);
  const renderLengthSec = clampedDur + crossfadeSec;

  onProgress?.(10);

  const offlineCtx = new OfflineAudioContext(
    2,
    Math.ceil(renderLengthSec * sampleRate),
    sampleRate
  );

  const masterGain = offlineCtx.createGain();
  masterGain.gain.setValueAtTime(recipe.masterVolume, 0);

  if (applyFades) {
    const fadeIn = Math.min(recipe.fadeInSec, clampedDur * 0.25);
    const fadeOut = Math.min(recipe.fadeOutSec, clampedDur * 0.25);
    if (fadeIn > 0) {
      masterGain.gain.setValueAtTime(0.0001, 0);
      masterGain.gain.linearRampToValueAtTime(recipe.masterVolume, fadeIn);
    }
    if (fadeOut > 0) {
      masterGain.gain.setValueAtTime(recipe.masterVolume, clampedDur - fadeOut);
      masterGain.gain.linearRampToValueAtTime(0.0001, clampedDur);
    }
  }

  const limiter = offlineCtx.createDynamicsCompressor();
  limiter.threshold.value = -2.5;
  limiter.knee.value = 12;
  limiter.ratio.value = 8;
  limiter.attack.value = 0.004;
  limiter.release.value = 0.14;

  masterGain.connect(limiter);
  limiter.connect(offlineCtx.destination);

  const anySolo = recipe.layers.some((l) => l.solo);
  const activeLayers = recipe.layers.filter(
    (l) => !l.muted && (!anySolo || l.solo) && l.volume > 0
  );

  for (let idx = 0; idx < activeLayers.length; idx++) {
    const layer = activeLayers[idx];
    const buf = synthesizeProceduralBuffer(
      offlineCtx,
      layer.engineType,
      Math.min(renderLengthSec, 30),
      recipe.seed + hashId(layer.id),
      layer.modulation
    );

    const source = offlineCtx.createBufferSource();
    source.buffer = buf;
    source.loop = true;

    const hp = offlineCtx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = layer.highpassHz;

    const lp = offlineCtx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = layer.lowpassHz;

    const lfo = offlineCtx.createOscillator();
    lfo.type = "sine";
    lfo.frequency.value = 0.08 + layer.modulation * 0.14;
    const lfoGain = offlineCtx.createGain();
    lfoGain.gain.value = layer.lowpassHz * 0.12 * layer.modulation;
    lfo.connect(lfoGain);
    lfoGain.connect(lp.frequency);

    const panner = offlineCtx.createStereoPanner();
    panner.pan.value = layer.pan;

    const gain = offlineCtx.createGain();
    gain.gain.value = layer.volume;

    source.connect(hp);
    hp.connect(lp);
    lp.connect(panner);
    panner.connect(gain);
    gain.connect(masterGain);

    source.start(0);
    lfo.start(0);

    onProgress?.(15 + Math.round(((idx + 1) / Math.max(1, activeLayers.length)) * 35));
  }

  onProgress?.(55);
  const rendered = await offlineCtx.startRendering();
  onProgress?.(80);

  // If building a seamless loop master, blend tail crossfade into the beginning
  const finalSamples = Math.floor(clampedDur * sampleRate);
  const finalBuffer = offlineCtx.createBuffer(2, finalSamples, sampleRate);
  const crossfadeSamples = Math.floor(crossfadeSec * sampleRate);

  for (let ch = 0; ch < 2; ch++) {
    const src = rendered.getChannelData(ch);
    const dst = finalBuffer.getChannelData(ch);
    for (let i = 0; i < finalSamples; i++) {
      if (crossfadeSamples > 0 && i < crossfadeSamples) {
        const ratio = i / crossfadeSamples;
        const fadeIn = Math.sin(ratio * Math.PI * 0.5);
        const fadeOut = Math.cos(ratio * Math.PI * 0.5);
        const tailSample = src[finalSamples + i] ?? 0;
        dst[i] = src[i] * fadeIn + tailSample * fadeOut;
      } else {
        dst[i] = src[i];
      }
    }
  }

  onProgress?.(92);
  const blob = encodeWav16BitStereo(finalBuffer);
  onProgress?.(100);

  return {
    blob,
    sizeBytes: blob.size,
    durationSec: clampedDur,
    sampleRate,
  };
}
