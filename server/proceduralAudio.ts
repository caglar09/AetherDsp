import crypto from "crypto";
import fs from "fs";
import path from "path";

export const ENGINE_TYPES = [
  "white",
  "pink",
  "brown",
  "blue",
  "violet",
  "velvet",
  "rain",
  "thunder",
  "wind",
  "ocean",
  "fireplace",
  "fan",
  "airplane",
  "spaceship",
  "heartbeat",
  "hairdryer",
] as const;

export type ServerEngineType = (typeof ENGINE_TYPES)[number];

export interface ServerSoundLayer {
  id: string;
  engineType: ServerEngineType;
  volume: number;
  pan: number;
  lowpassHz: number;
  highpassHz: number;
  modulation: number;
  muted?: boolean;
  solo?: boolean;
}

export interface ServerEngineInfo {
  type: ServerEngineType;
  category: "frequency" | "nature" | "mechanical";
  name: string;
  description: string;
  defaultVolume: number;
  defaultLowpassHz: number;
  defaultHighpassHz: number;
  defaultModulation: number;
  ffmpegNoiseColor?: "white" | "pink" | "brown" | "blue" | "violet" | "velvet";
}

export const SERVER_SOUND_ENGINES: ServerEngineInfo[] = [
  { type: "white", category: "frequency", name: "White Noise", description: "Equal energy across all frequencies.", defaultVolume: 0.3, defaultLowpassHz: 14000, defaultHighpassHz: 40, defaultModulation: 0.05, ffmpegNoiseColor: "white" },
  { type: "pink", category: "frequency", name: "Pink Noise", description: "-3 dB/octave balanced spectrum for sleep and focus.", defaultVolume: 0.45, defaultLowpassHz: 10000, defaultHighpassHz: 35, defaultModulation: 0.08, ffmpegNoiseColor: "pink" },
  { type: "brown", category: "frequency", name: "Brown Noise", description: "-6 dB/octave deep low-end warmth for ADHD focus and sleep.", defaultVolume: 0.55, defaultLowpassHz: 2400, defaultHighpassHz: 25, defaultModulation: 0.1, ffmpegNoiseColor: "brown" },
  { type: "blue", category: "frequency", name: "Blue Noise", description: "+3 dB/octave crisp upper-frequency sheen.", defaultVolume: 0.18, defaultLowpassHz: 12000, defaultHighpassHz: 320, defaultModulation: 0.05, ffmpegNoiseColor: "blue" },
  { type: "violet", category: "frequency", name: "Violet Noise", description: "+6 dB/octave high-band mist for tinnitus masking.", defaultVolume: 0.14, defaultLowpassHz: 14000, defaultHighpassHz: 600, defaultModulation: 0.05, ffmpegNoiseColor: "violet" },
  { type: "velvet", category: "frequency", name: "Velvet Noise", description: "Sparse impulse sequence with silky air texture.", defaultVolume: 0.35, defaultLowpassHz: 8500, defaultHighpassHz: 80, defaultModulation: 0.12, ffmpegNoiseColor: "velvet" },
  { type: "rain", category: "nature", name: "Procedural Rain", description: "Multi-band stereo rain curtain with stochastic droplets.", defaultVolume: 0.65, defaultLowpassHz: 6800, defaultHighpassHz: 160, defaultModulation: 0.35 },
  { type: "thunder", category: "nature", name: "Distant Thunder", description: "Low-frequency rolling thunder rumbles with organic decay.", defaultVolume: 0.35, defaultLowpassHz: 240, defaultHighpassHz: 24, defaultModulation: 0.55 },
  { type: "wind", category: "nature", name: "Forest Wind", description: "Slow LFO-swept resonant breeze through pine canopies.", defaultVolume: 0.35, defaultLowpassHz: 1400, defaultHighpassHz: 120, defaultModulation: 0.6 },
  { type: "ocean", category: "nature", name: "Ocean Waves", description: "Rhythmic surging and receding stereo shoreline surf.", defaultVolume: 0.65, defaultLowpassHz: 3600, defaultHighpassHz: 45, defaultModulation: 0.65 },
  { type: "fireplace", category: "nature", name: "Cozy Fireplace", description: "Warm hearth rumble paired with stochastic wood crackles.", defaultVolume: 0.65, defaultLowpassHz: 5200, defaultHighpassHz: 55, defaultModulation: 0.5 },
  { type: "fan", category: "mechanical", name: "Box Fan / AC Hum", description: "Steady airflow and gentle blade-pass modulation.", defaultVolume: 0.5, defaultLowpassHz: 1600, defaultHighpassHz: 50, defaultModulation: 0.25 },
  { type: "airplane", category: "mechanical", name: "Airplane Cabin", description: "Pressurized night-flight cabin air and low turbine drone.", defaultVolume: 0.55, defaultLowpassHz: 1200, defaultHighpassHz: 35, defaultModulation: 0.18 },
  { type: "spaceship", category: "mechanical", name: "Spaceship Quarters", description: "Deep harmonic hull drone with futuristic ventilation.", defaultVolume: 0.6, defaultLowpassHz: 950, defaultHighpassHz: 28, defaultModulation: 0.3 },
  { type: "heartbeat", category: "mechanical", name: "Womb & Heartbeat", description: "58 BPM muffled heartbeat pulse with warm womb ambience.", defaultVolume: 0.55, defaultLowpassHz: 420, defaultHighpassHz: 22, defaultModulation: 0.4 },
  { type: "hairdryer", category: "mechanical", name: "Hair Dryer Drone", description: "Warm mid-band mechanical airflow drone for baby sleep.", defaultVolume: 0.4, defaultLowpassHz: 3200, defaultHighpassHz: 140, defaultModulation: 0.15 },
];

export const SERVER_ENGINE_MAP: Record<ServerEngineType, ServerEngineInfo> =
  SERVER_SOUND_ENGINES.reduce(
    (acc, item) => {
      acc[item.type] = item;
      return acc;
    },
    {} as Record<ServerEngineType, ServerEngineInfo>
  );

export interface ServerPreset {
  id: string;
  name: string;
  targetDurationSeconds: number;
  fadeInSec: number;
  fadeOutSec: number;
  crossfadeSec: number;
  seed: number;
  masterVolume: number;
  layers: ServerSoundLayer[];
}

export const SERVER_PRESETS: ServerPreset[] = [
  {
    id: "rainy-forest",
    name: "Rainy Forest Cabin",
    targetDurationSeconds: 36000,
    fadeInSec: 4,
    fadeOutSec: 8,
    crossfadeSec: 4,
    seed: 48291,
    masterVolume: 0.82,
    layers: [
      { id: "l-rain", engineType: "rain", volume: 0.65, pan: 0, lowpassHz: 6200, highpassHz: 180, modulation: 0.35 },
      { id: "l-brown", engineType: "brown", volume: 0.2, pan: 0, lowpassHz: 1100, highpassHz: 28, modulation: 0.1 },
      { id: "l-wind", engineType: "wind", volume: 0.1, pan: -0.15, lowpassHz: 1300, highpassHz: 140, modulation: 0.55 },
      { id: "l-thunder", engineType: "thunder", volume: 0.05, pan: 0.2, lowpassHz: 210, highpassHz: 24, modulation: 0.5 },
    ],
  },
  {
    id: "deep-brown-focus",
    name: "Deep Focus Brown Noise",
    targetDurationSeconds: 28800,
    fadeInSec: 3,
    fadeOutSec: 6,
    crossfadeSec: 3,
    seed: 73910,
    masterVolume: 0.8,
    layers: [
      { id: "l-f-brown", engineType: "brown", volume: 0.72, pan: 0, lowpassHz: 1400, highpassHz: 30, modulation: 0.12 },
      { id: "l-f-pink", engineType: "pink", volume: 0.18, pan: 0, lowpassHz: 3200, highpassHz: 90, modulation: 0.08 },
      { id: "l-f-velvet", engineType: "velvet", volume: 0.1, pan: 0, lowpassHz: 4800, highpassHz: 200, modulation: 0.1 },
    ],
  },
  {
    id: "cozy-fireplace",
    name: "Cozy Winter Fireplace",
    targetDurationSeconds: 36000,
    fadeInSec: 4,
    fadeOutSec: 8,
    crossfadeSec: 4,
    seed: 19402,
    masterVolume: 0.84,
    layers: [
      { id: "l-c-fire", engineType: "fireplace", volume: 0.68, pan: 0, lowpassHz: 5400, highpassHz: 55, modulation: 0.55 },
      { id: "l-c-wind", engineType: "wind", volume: 0.16, pan: -0.25, lowpassHz: 950, highpassHz: 110, modulation: 0.6 },
      { id: "l-c-brown", engineType: "brown", volume: 0.16, pan: 0.1, lowpassHz: 700, highpassHz: 25, modulation: 0.08 },
    ],
  },
  {
    id: "spaceship-quarters",
    name: "Spaceship Sleeping Quarters",
    targetDurationSeconds: 36000,
    fadeInSec: 5,
    fadeOutSec: 10,
    crossfadeSec: 4,
    seed: 90417,
    masterVolume: 0.82,
    layers: [
      { id: "l-s-ship", engineType: "spaceship", volume: 0.64, pan: 0, lowpassHz: 880, highpassHz: 28, modulation: 0.32 },
      { id: "l-s-fan", engineType: "fan", volume: 0.24, pan: 0.18, lowpassHz: 1500, highpassHz: 85, modulation: 0.2 },
      { id: "l-s-brown", engineType: "brown", volume: 0.12, pan: -0.1, lowpassHz: 460, highpassHz: 24, modulation: 0.1 },
    ],
  },
  {
    id: "baby-sleep",
    name: "Baby Sleep Womb & Dryer",
    targetDurationSeconds: 10800,
    fadeInSec: 3,
    fadeOutSec: 8,
    crossfadeSec: 3,
    seed: 31804,
    masterVolume: 0.78,
    layers: [
      { id: "l-b-heart", engineType: "heartbeat", volume: 0.55, pan: 0, lowpassHz: 380, highpassHz: 24, modulation: 0.42 },
      { id: "l-b-dryer", engineType: "hairdryer", volume: 0.3, pan: 0, lowpassHz: 2600, highpassHz: 120, modulation: 0.15 },
      { id: "l-b-pink", engineType: "pink", volume: 0.15, pan: 0, lowpassHz: 1800, highpassHz: 40, modulation: 0.08 },
    ],
  },
  {
    id: "night-ocean",
    name: "Midnight Ocean Shoreline",
    targetDurationSeconds: 28800,
    fadeInSec: 4,
    fadeOutSec: 8,
    crossfadeSec: 4,
    seed: 61529,
    masterVolume: 0.82,
    layers: [
      { id: "l-o-waves", engineType: "ocean", volume: 0.7, pan: 0, lowpassHz: 3800, highpassHz: 40, modulation: 0.65 },
      { id: "l-o-wind", engineType: "wind", volume: 0.18, pan: -0.2, lowpassHz: 1200, highpassHz: 120, modulation: 0.45 },
      { id: "l-o-pink", engineType: "pink", volume: 0.12, pan: 0.15, lowpassHz: 2400, highpassHz: 60, modulation: 0.1 },
    ],
  },
];

function createPrng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * 2nd-order Butterworth biquad filter (lowpass or highpass) applied in-place.
 */
function applyBiquadFilter(
  data: Float32Array,
  sampleRate: number,
  type: "lowpass" | "highpass",
  cutoffHz: number
): void {
  const nyquist = sampleRate * 0.48;
  const fc = Math.max(20, Math.min(nyquist, cutoffHz));
  const w0 = (2 * Math.PI * fc) / sampleRate;
  const cosW0 = Math.cos(w0);
  const sinW0 = Math.sin(w0);
  const alpha = sinW0 / (2 * 0.70710678);

  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  if (type === "lowpass") {
    b0 = (1 - cosW0) / 2;
    b1 = 1 - cosW0;
    b2 = (1 - cosW0) / 2;
  } else {
    b0 = (1 + cosW0) / 2;
    b1 = -(1 + cosW0);
    b2 = (1 + cosW0) / 2;
  }
  const a0 = 1 + alpha;
  const a1 = -2 * cosW0;
  const a2 = 1 - alpha;

  const nb0 = b0 / a0;
  const nb1 = b1 / a0;
  const nb2 = b2 / a0;
  const na1 = a1 / a0;
  const na2 = a2 / a0;

  let x1 = 0,
    x2 = 0,
    y1 = 0,
    y2 = 0;
  for (let i = 0; i < data.length; i++) {
    const x0 = data[i];
    const y0 = nb0 * x0 + nb1 * x1 + nb2 * x2 - na1 * y1 - na2 * y2;
    x2 = x1;
    x1 = x0;
    y2 = y1;
    y1 = y0;
    data[i] = y0;
  }
}

function synthesizeEngineStereo(
  engineType: ServerEngineType,
  totalSamples: number,
  sampleRate: number,
  seed: number,
  modulation: number
): [Float32Array, Float32Array] {
  const left = new Float32Array(totalSamples);
  const right = new Float32Array(totalSamples);
  const channels = [left, right];
  const durationSec = totalSamples / sampleRate;
  const mod = Math.min(1, Math.max(0, modulation));
  const rand = createPrng(seed ^ hashString(engineType));

  // Pre-compute thunder claps shared across L/R for realistic spatial coherence
  const thunderClaps: { start: number; len: number; amp: number }[] = [];
  if (engineType === "thunder") {
    const numClaps = Math.max(1, Math.round((durationSec / 9) * (0.5 + mod * 1.5)));
    for (let c = 0; c < numClaps; c++) {
      const start = Math.floor(rand() * Math.max(1, totalSamples - sampleRate * 2));
      const len = Math.floor(sampleRate * (2.2 + rand() * 4.2));
      thunderClaps.push({ start, len, amp: 0.45 + rand() * 0.55 });
    }
  }

  for (let ch = 0; ch < 2; ch++) {
    const out = channels[ch];
    const chRand = createPrng((seed + ch * 7919) ^ hashString(engineType));

    if (engineType === "white") {
      for (let i = 0; i < totalSamples; i++) {
        out[i] = (chRand() * 2 - 1) * 0.42;
      }
    } else if (engineType === "pink") {
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < totalSamples; i++) {
        const white = chRand() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.969 * b2 + white * 0.153852;
        b3 = 0.8665 * b3 + white * 0.3104856;
        b4 = 0.55 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.016898;
        const pink = b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362;
        b6 = white * 0.115926;
        out[i] = pink * 0.11;
      }
    } else if (engineType === "brown") {
      let lastOut = 0;
      for (let i = 0; i < totalSamples; i++) {
        const white = chRand() * 2 - 1;
        lastOut = (lastOut + 0.02 * white) / 1.02;
        out[i] = Math.tanh(lastOut * 3.8) * 0.72;
      }
    } else if (engineType === "blue") {
      let prev = 0;
      for (let i = 0; i < totalSamples; i++) {
        const white = chRand() * 2 - 1;
        out[i] = (white - prev) * 0.45;
        prev = white;
      }
    } else if (engineType === "violet") {
      let prev1 = 0, prev2 = 0;
      for (let i = 0; i < totalSamples; i++) {
        const white = chRand() * 2 - 1;
        const d1 = white - prev1;
        const d2 = d1 - prev2;
        prev1 = white;
        prev2 = d1;
        out[i] = Math.max(-0.85, Math.min(0.85, d2 * 0.22));
      }
    } else if (engineType === "velvet") {
      const gridSize = Math.max(8, Math.floor(sampleRate / 2200));
      let lp = 0;
      for (let i = 0; i < totalSamples; i += gridSize) {
        const pos = i + Math.floor(chRand() * gridSize);
        if (pos < totalSamples) {
          out[pos] = chRand() > 0.5 ? 0.65 : -0.65;
        }
      }
      for (let i = 0; i < totalSamples; i++) {
        lp = lp * 0.65 + out[i] * 0.35;
        out[i] = lp * 1.4;
      }
    } else if (engineType === "rain") {
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0;
      const driftFreq = 0.12 + ch * 0.03;
      for (let i = 0; i < totalSamples; i++) {
        const white = chRand() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.06;
        b1 = 0.985 * b1 + white * 0.08;
        b2 = 0.95 * b2 + white * 0.14;
        b3 = 0.85 * b3 + white * 0.25;
        b4 = 0.55 * b4 + white * 0.35;
        b5 = 0.25 * b5 + white * 0.22;
        const t = i / sampleRate;
        const swell = 1 - mod * 0.22 + mod * 0.22 * Math.sin(2 * Math.PI * driftFreq * t + ch * 1.1);
        let sample = (b0 + b1 + b2 + b3 + b4 + b5) * 0.16 * swell;
        if (chRand() < 0.00055 * (0.4 + mod * 1.4)) {
          sample += (0.12 + chRand() * 0.28) * (chRand() > 0.5 ? 1 : -1);
        }
        out[i] = Math.tanh(sample);
      }
    } else if (engineType === "thunder") {
      let brown = 0, lp1 = 0, lp2 = 0;
      for (let i = 0; i < totalSamples; i++) {
        const white = chRand() * 2 - 1;
        brown = (brown + 0.025 * white) / 1.025;
        let env = 0.04;
        for (let c = 0; c < thunderClaps.length; c++) {
          const cl = thunderClaps[c];
          const rel = i - cl.start;
          if (rel >= 0 && rel < cl.len) {
            const p = rel / cl.len;
            const attack = Math.min(1, p / 0.12);
            const decay = Math.pow(1 - p, 2.2);
            env += cl.amp * attack * decay * (0.72 + 0.28 * Math.sin(p * 19 + ch * 0.6));
          }
        }
        const raw = brown * 4.2 * env;
        lp1 = lp1 * 0.96 + raw * 0.04;
        lp2 = lp2 * 0.94 + lp1 * 0.06;
        out[i] = Math.tanh(lp2 * 2.4);
      }
    } else if (engineType === "wind") {
      let b0 = 0, b1 = 0, b2 = 0, y1 = 0, y2 = 0;
      const cycleHz = Math.max(1 / durationSec, Math.round((0.08 + mod * 0.12) * durationSec) / durationSec);
      for (let i = 0; i < totalSamples; i++) {
        const t = i / sampleRate;
        const white = chRand() * 2 - 1;
        b0 = 0.996 * b0 + white * 0.05;
        b1 = 0.97 * b1 + white * 0.1;
        b2 = 0.9 * b2 + white * 0.15;
        const bed = (b0 + b1 + b2) * 0.35;
        const lfo = 0.5 + 0.5 * Math.sin(2 * Math.PI * cycleHz * t + ch * 0.9);
        const cutoff = 0.015 + lfo * (0.045 + mod * 0.06);
        y1 += cutoff * (bed - y1);
        y2 += cutoff * (y1 - y2);
        out[i] = Math.tanh(y2 * 2.2 * (0.35 + 0.65 * Math.pow(lfo, 1.4)));
      }
    } else if (engineType === "ocean") {
      const waveCycles = Math.max(1, Math.round(durationSec / (7.5 - mod * 2.5)));
      const waveFreq = waveCycles / durationSec;
      let brown = 0, pink = 0;
      for (let i = 0; i < totalSamples; i++) {
        const t = i / sampleRate;
        const white = chRand() * 2 - 1;
        brown = (brown + 0.02 * white) / 1.02;
        pink = pink * 0.92 + white * 0.08;
        const phase = 2 * Math.PI * waveFreq * t + ch * 0.25;
        const swell = Math.pow(0.5 - 0.5 * Math.cos(phase), 1.6);
        const foam = Math.pow(0.5 - 0.5 * Math.cos(phase - 0.45), 3.0);
        out[i] = Math.tanh((brown * 2.6 * (0.28 + 0.72 * swell) + pink * 1.4 * (0.12 + 0.88 * foam)) * 0.75);
      }
    } else if (engineType === "fireplace") {
      let brown = 0, crackleEnv = 0, crackleTone = 0;
      for (let i = 0; i < totalSamples; i++) {
        const t = i / sampleRate;
        const white = chRand() * 2 - 1;
        brown = (brown + 0.024 * white) / 1.024;
        const flicker = 0.75 + 0.15 * Math.sin(2 * Math.PI * 0.8 * t + ch) + 0.1 * Math.sin(2 * Math.PI * 2.3 * t);
        const hearth = Math.tanh(brown * 3.4) * 0.58 * flicker;
        if (chRand() < 0.00018 * (0.4 + mod * 1.8)) {
          crackleEnv = 0.55 + chRand() * 0.55;
          crackleTone = 0.65 + chRand() * 0.25;
        }
        let pop = 0;
        if (crackleEnv > 0.001) {
          pop = (chRand() * 2 - 1) * crackleEnv * 0.72;
          crackleEnv *= crackleTone;
        }
        out[i] = Math.tanh(hearth + pop);
      }
    } else if (engineType === "fan") {
      let lp = 0;
      const bladeHz = Math.round(16 * durationSec) / durationSec;
      const humHz = Math.round(60 * durationSec) / durationSec;
      for (let i = 0; i < totalSamples; i++) {
        const t = i / sampleRate;
        const white = chRand() * 2 - 1;
        lp = lp * 0.88 + white * 0.12;
        const blade = 1 - mod * 0.14 + mod * 0.14 * Math.sin(2 * Math.PI * bladeHz * t + ch * 0.4);
        const hum = 0.045 * Math.sin(2 * Math.PI * humHz * t);
        out[i] = Math.tanh((lp * 1.9 * blade + hum) * 0.85);
      }
    } else if (engineType === "airplane") {
      let brown = 0, pink = 0;
      const f1 = Math.round(84 * durationSec) / durationSec;
      const f2 = Math.round(168 * durationSec) / durationSec;
      for (let i = 0; i < totalSamples; i++) {
        const t = i / sampleRate;
        const white = chRand() * 2 - 1;
        brown = (brown + 0.025 * white) / 1.025;
        pink = pink * 0.94 + white * 0.06;
        const turbine = 0.08 * Math.sin(2 * Math.PI * f1 * t) + 0.035 * Math.sin(2 * Math.PI * f2 * t + ch * 0.5);
        out[i] = Math.tanh(brown * 2.4 + pink * 1.2 + turbine);
      }
    } else if (engineType === "spaceship") {
      let brown = 0;
      const base = Math.round(54 * durationSec) / durationSec;
      const fifth = Math.round(81 * durationSec) / durationSec;
      const oct = Math.round(108 * durationSec) / durationSec;
      const driftHz = Math.max(1 / durationSec, Math.round(0.15 * durationSec) / durationSec);
      for (let i = 0; i < totalSamples; i++) {
        const t = i / sampleRate;
        const white = chRand() * 2 - 1;
        brown = (brown + 0.02 * white) / 1.02;
        const drift = 0.82 + 0.18 * mod * Math.sin(2 * Math.PI * driftHz * t + ch * 1.2);
        const drone =
          0.16 * Math.sin(2 * Math.PI * base * t) +
          0.07 * Math.sin(2 * Math.PI * fifth * t + 0.3) +
          0.04 * Math.sin(2 * Math.PI * oct * t + ch * 0.7);
        out[i] = Math.tanh((brown * 2.5 + drone) * drift * 0.9);
      }
    } else if (engineType === "heartbeat") {
      const beats = Math.max(2, Math.round((durationSec * 58) / 60));
      const beatPeriod = durationSec / beats;
      let brown = 0;
      for (let i = 0; i < totalSamples; i++) {
        const t = i / sampleRate;
        const white = chRand() * 2 - 1;
        brown = (brown + 0.018 * white) / 1.018;
        const wombBed = Math.tanh(brown * 3.0) * 0.42;
        const phase = (t % beatPeriod) / beatPeriod;
        let pulse = 0;
        if (phase < 0.14) {
          const p = phase / 0.14;
          pulse += Math.sin(Math.PI * p) * Math.sin(2 * Math.PI * 52 * phase * beatPeriod) * 0.75;
        }
        if (phase >= 0.22 && phase < 0.34) {
          const p = (phase - 0.22) / 0.12;
          pulse += Math.sin(Math.PI * p) * Math.sin(2 * Math.PI * 44 * (phase - 0.22) * beatPeriod) * 0.52;
        }
        out[i] = Math.tanh(wombBed + pulse * (0.65 + mod * 0.5));
      }
    } else if (engineType === "hairdryer") {
      let lp = 0, prev = 0;
      const motorHz = Math.round(220 * durationSec) / durationSec;
      for (let i = 0; i < totalSamples; i++) {
        const t = i / sampleRate;
        const white = chRand() * 2 - 1;
        lp = lp * 0.72 + white * 0.28;
        const hp = lp - prev * 0.45;
        prev = lp;
        const motor = 0.04 * Math.sin(2 * Math.PI * motorHz * t + ch * 0.3);
        out[i] = Math.tanh((hp * 1.45 + motor) * 0.82);
      }
    }
  }

  return [left, right];
}

function encodeStereoWavBuffer(
  left: Float32Array,
  right: Float32Array,
  sampleRate: number
): Buffer {
  const numChannels = 2;
  const bytesPerSample = 2;
  const blockAlign = numChannels * bytesPerSample;
  const dataSize = left.length * blockAlign;
  const buf = Buffer.allocUnsafe(44 + dataSize);

  buf.write("RIFF", 0, "ascii");
  buf.writeUInt32LE(36 + dataSize, 4);
  buf.write("WAVE", 8, "ascii");
  buf.write("fmt ", 12, "ascii");
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20); // PCM
  buf.writeUInt16LE(numChannels, 22);
  buf.writeUInt32LE(sampleRate, 24);
  buf.writeUInt32LE(sampleRate * blockAlign, 28);
  buf.writeUInt16LE(blockAlign, 32);
  buf.writeUInt16LE(16, 34);
  buf.write("data", 36, "ascii");
  buf.writeUInt32LE(dataSize, 40);

  let offset = 44;
  for (let i = 0; i < left.length; i++) {
    const l = Math.max(-1, Math.min(1, left[i]));
    const r = Math.max(-1, Math.min(1, right[i]));
    buf.writeInt16LE(l < 0 ? Math.round(l * 0x8000) : Math.round(l * 0x7fff), offset);
    buf.writeInt16LE(r < 0 ? Math.round(r * 0x8000) : Math.round(r * 0x7fff), offset + 2);
    offset += 4;
  }

  return buf;
}

export interface ServerRenderInput {
  name: string;
  layers: ServerSoundLayer[];
  renderSeconds: number; // 2 to 120s for direct WAV
  targetDurationSeconds: number; // 60 to 43200s (1m-12h) for FFmpeg pipeline
  fadeInSec: number;
  fadeOutSec: number;
  crossfadeSec: number;
  seed: number;
  masterVolume: number;
  source?: "mcp" | "studio";
}

export interface StoredRenderRecord {
  id: string;
  name: string;
  fileName: string;
  createdAt: string;
  renderSeconds: number;
  targetDurationSeconds: number;
  fadeInSec: number;
  fadeOutSec: number;
  crossfadeSec: number;
  seed: number;
  masterVolume: number;
  sampleRate: number;
  sizeBytes: number;
  layers: ServerSoundLayer[];
  ffmpegCommand: string;
  source: "mcp" | "studio";
  wavBuffer: Buffer;
}

export function slugifyServerFileName(name: string): string {
  return (
    name
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 48) || "aetherdsp-mix"
  );
}

export function buildServerFfmpegCommand(opts: {
  masterFileName: string;
  outputBaseName: string;
  targetDurationSeconds: number;
  fadeInSec: number;
  fadeOutSec: number;
  format: "mp3" | "wav" | "mp4";
  bitrateKbps?: number;
  includeCover?: boolean;
}): string {
  const dur = Math.max(60, Math.min(43200, Math.round(opts.targetDurationSeconds)));
  const fadeIn = Math.min(opts.fadeInSec, Math.floor(dur * 0.1));
  const fadeOut = Math.min(opts.fadeOutSec, Math.floor(dur * 0.1));
  const fadeOutStart = Math.max(0, dur - fadeOut);
  const bitrate = opts.bitrateKbps || 192;

  const afParts: string[] = [];
  if (fadeIn > 0) afParts.push(`afade=t=in:st=0:d=${fadeIn}`);
  if (fadeOut > 0) afParts.push(`afade=t=out:st=${fadeOutStart}:d=${fadeOut}`);
  const af = afParts.length > 0 ? afParts.join(",") : "anull";

  const hrs = Math.floor(dur / 3600);
  const mins = Math.floor((dur % 3600) / 60);
  const durTag = hrs > 0 ? (mins > 0 ? `${hrs}h${mins}m` : `${hrs}h`) : `${Math.max(1, mins)}m`;
  const outName = `${opts.outputBaseName}-${durTag}.${opts.format}`;

  if (opts.format === "mp4") {
    const videoInput = opts.includeCover
      ? `  -loop 1 -framerate 2 -i "cover.png" \\`
      : `  -f lavfi -i "color=c=#0B0D11:s=1920x1080:r=2" \\`;
    return [
      "ffmpeg -y \\",
      videoInput,
      `  -stream_loop -1 -i "${opts.masterFileName}" \\`,
      `  -t ${dur} \\`,
      `  -af "${af}" \\`,
      `  -c:v libx264 -tune stillimage -preset veryfast -crf 24 -pix_fmt yuv420p \\`,
      `  -c:a aac -b:a ${bitrate}k -ar 48000 -shortest \\`,
      `  "${outName}"`,
    ].join("\n");
  }

  const codec =
    opts.format === "wav"
      ? `-c:a pcm_s16le -ar 48000`
      : `-c:a libmp3lame -b:a ${bitrate}k -ar 48000`;

  return [
    "ffmpeg -y \\",
    `  -stream_loop -1 -i "${opts.masterFileName}" \\`,
    `  -t ${dur} \\`,
    `  -af "${af}" \\`,
    `  ${codec} \\`,
    `  "${outName}"`,
  ].join("\n");
}

/**
 * Synthesize a complete multi-layer procedural WAV buffer in pure Node.js (zero shell execution).
 */
export function renderProceduralMixServer(input: ServerRenderInput): StoredRenderRecord {
  const sampleRate = 48000;
  const renderSec = Math.min(120, Math.max(2, Math.round(input.renderSeconds)));
  const targetSec = Math.min(43200, Math.max(60, Math.round(input.targetDurationSeconds)));
  const crossfadeSec = Math.min(input.crossfadeSec, Math.floor(renderSec * 0.2));
  const totalGenSamples = Math.floor((renderSec + crossfadeSec) * sampleRate);
  const finalSamples = Math.floor(renderSec * sampleRate);

  const mixL = new Float32Array(totalGenSamples);
  const mixR = new Float32Array(totalGenSamples);

  const anySolo = input.layers.some((l) => l.solo);
  const activeLayers = input.layers.filter(
    (l) => !l.muted && (!anySolo || l.solo) && l.volume > 0
  );

  for (let idx = 0; idx < activeLayers.length; idx++) {
    const layer = activeLayers[idx];
    const [chL, chR] = synthesizeEngineStereo(
      layer.engineType,
      totalGenSamples,
      sampleRate,
      input.seed + hashString(layer.id || `layer-${idx}`),
      layer.modulation
    );

    if (layer.highpassHz > 25) {
      applyBiquadFilter(chL, sampleRate, "highpass", layer.highpassHz);
      applyBiquadFilter(chR, sampleRate, "highpass", layer.highpassHz);
    }
    if (layer.lowpassHz < 17500) {
      applyBiquadFilter(chL, sampleRate, "lowpass", layer.lowpassHz);
      applyBiquadFilter(chR, sampleRate, "lowpass", layer.lowpassHz);
    }

    // Equal-power stereo pan law
    const panNorm = (Math.max(-1, Math.min(1, layer.pan)) + 1) * 0.5;
    const gainL = Math.cos(panNorm * Math.PI * 0.5) * layer.volume;
    const gainR = Math.sin(panNorm * Math.PI * 0.5) * layer.volume;

    for (let i = 0; i < totalGenSamples; i++) {
      mixL[i] += chL[i] * gainL;
      mixR[i] += chR[i] * gainR;
    }
  }

  // Final output buffers with seamless equal-power crossfade + soft limiter
  const outL = new Float32Array(finalSamples);
  const outR = new Float32Array(finalSamples);
  const cfSamples = Math.floor(crossfadeSec * sampleRate);
  const master = Math.max(0.05, Math.min(1, input.masterVolume));

  for (let i = 0; i < finalSamples; i++) {
    let l = mixL[i];
    let r = mixR[i];
    if (cfSamples > 0 && i < cfSamples) {
      const ratio = i / cfSamples;
      const fi = Math.sin(ratio * Math.PI * 0.5);
      const fo = Math.cos(ratio * Math.PI * 0.5);
      l = l * fi + (mixL[finalSamples + i] ?? 0) * fo;
      r = r * fi + (mixR[finalSamples + i] ?? 0) * fo;
    }
    outL[i] = Math.tanh(l * master * 1.15);
    outR[i] = Math.tanh(r * master * 1.15);
  }

  const wavBuffer = encodeStereoWavBuffer(outL, outR, sampleRate);
  const id = crypto.randomUUID();
  const slug = slugifyServerFileName(input.name);
  const fileName = `${slug}-${renderSec}s.wav`;

  const ffmpegCommand = buildServerFfmpegCommand({
    masterFileName: fileName,
    outputBaseName: slug,
    targetDurationSeconds: targetSec,
    fadeInSec: input.fadeInSec,
    fadeOutSec: input.fadeOutSec,
    format: "mp4",
    bitrateKbps: 192,
    includeCover: true,
  });

  return {
    id,
    name: input.name,
    fileName,
    createdAt: new Date().toISOString(),
    renderSeconds: renderSec,
    targetDurationSeconds: targetSec,
    fadeInSec: input.fadeInSec,
    fadeOutSec: input.fadeOutSec,
    crossfadeSec: input.crossfadeSec,
    seed: input.seed,
    masterVolume: master,
    sampleRate,
    sizeBytes: wavBuffer.length,
    layers: input.layers,
    ffmpegCommand,
    source: input.source ?? "mcp",
    wavBuffer,
  };
}

export type StoredRenderMeta = Omit<StoredRenderRecord, "wavBuffer">;

/**
 * Persistent recipe-schema store + bounded in-memory LRU WAV cache.
 * - Recipe schemas (layers, seed, filters, timing, ffmpegCommand) are tiny JSON objects
 *   persisted to disk (`data/mcp-recipes.json`) so MCP creations survive restarts & redeploys.
 * - Large WAV PCM buffers are kept in a bounded 96 MB RAM LRU cache and transparently
 *   re-synthesized from the deterministic seed & layers if evicted or after a restart.
 */
const MAX_PERSISTED_RECIPES = 100;
const MAX_CACHED_WAVS = 10;
const MAX_TOTAL_WAV_BYTES = 96 * 1024 * 1024; // 96 MB strict RAM cap

function resolveRecipesFilePath(): string {
  const dataDir = path.resolve(
    process.env.AETHERDSP_DATA_DIR?.trim() || path.join(process.cwd(), "data")
  );
  return path.join(dataDir, "mcp-recipes.json");
}

class RenderStore {
  private recipes = new Map<string, StoredRenderMeta>();
  private wavCache = new Map<string, Buffer>();
  private readonly filePath: string;

  constructor() {
    this.filePath = resolveRecipesFilePath();
    this.loadFromDisk();
  }

  private loadFromDisk(): void {
    try {
      if (!fs.existsSync(this.filePath)) return;
      const raw = fs.readFileSync(this.filePath, "utf8");
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return;
      for (const item of parsed) {
        if (
          item &&
          typeof item.id === "string" &&
          typeof item.name === "string" &&
          Array.isArray(item.layers)
        ) {
          this.recipes.set(item.id, item as StoredRenderMeta);
        }
      }
    } catch (err) {
      console.warn("[mcpRenderStore] Could not read persisted recipes:", err);
    }
  }

  private saveToDisk(): void {
    try {
      const dir = path.dirname(this.filePath);
      fs.mkdirSync(dir, { recursive: true });
      const list = Array.from(this.recipes.values());
      const tmpPath = `${this.filePath}.tmp`;
      fs.writeFileSync(tmpPath, JSON.stringify(list, null, 2), "utf8");
      fs.renameSync(tmpPath, this.filePath);
    } catch (err) {
      console.warn("[mcpRenderStore] Could not persist recipes to disk:", err);
    }
  }

  private getTotalCachedWavBytes(): number {
    let total = 0;
    for (const buf of this.wavCache.values()) {
      total += buf.length;
    }
    return total;
  }

  private putWavCache(id: string, wavBuffer: Buffer): void {
    this.wavCache.delete(id);
    this.wavCache.set(id, wavBuffer);
    while (
      this.wavCache.size > MAX_CACHED_WAVS ||
      (this.wavCache.size > 1 && this.getTotalCachedWavBytes() > MAX_TOTAL_WAV_BYTES)
    ) {
      const oldestKey = this.wavCache.keys().next().value;
      if (oldestKey) {
        this.wavCache.delete(oldestKey);
      } else {
        break;
      }
    }
  }

  public add(record: StoredRenderRecord): void {
    const { wavBuffer, ...meta } = record;
    this.recipes.delete(meta.id);
    this.recipes.set(meta.id, meta);

    while (this.recipes.size > MAX_PERSISTED_RECIPES) {
      const oldestRecipeId = this.recipes.keys().next().value;
      if (oldestRecipeId) {
        this.recipes.delete(oldestRecipeId);
        this.wavCache.delete(oldestRecipeId);
      } else {
        break;
      }
    }

    this.putWavCache(meta.id, wavBuffer);
    this.saveToDisk();
  }

  public get(id: string): StoredRenderMeta | undefined {
    return this.recipes.get(id);
  }

  public getOrSynthesize(id: string): StoredRenderRecord | undefined {
    const meta = this.recipes.get(id);
    if (!meta) return undefined;

    const cached = this.wavCache.get(id);
    if (cached) {
      // Refresh LRU position
      this.wavCache.delete(id);
      this.wavCache.set(id, cached);
      return { ...meta, wavBuffer: cached };
    }

    // Re-synthesize deterministically from the persisted recipe schema + seed
    const regenerated = renderProceduralMixServer({
      name: meta.name,
      layers: meta.layers,
      renderSeconds: meta.renderSeconds,
      targetDurationSeconds: meta.targetDurationSeconds,
      fadeInSec: meta.fadeInSec,
      fadeOutSec: meta.fadeOutSec,
      crossfadeSec: meta.crossfadeSec,
      seed: meta.seed,
      masterVolume: meta.masterVolume,
      source: meta.source,
    });
    this.putWavCache(id, regenerated.wavBuffer);
    return {
      ...meta,
      sizeBytes: regenerated.wavBuffer.length,
      wavBuffer: regenerated.wavBuffer,
    };
  }

  public delete(id: string): boolean {
    const existed = this.recipes.delete(id);
    this.wavCache.delete(id);
    if (existed) {
      this.saveToDisk();
    }
    return existed;
  }

  public listMetadata(): StoredRenderMeta[] {
    return Array.from(this.recipes.values()).reverse();
  }
}

export const mcpRenderStore = new RenderStore();
