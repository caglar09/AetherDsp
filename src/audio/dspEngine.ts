import type { EngineType, SoundLayer } from "../types/audio";

/**
 * Deterministic PRNG (Mulberry32) so any seed reproduces identical procedural audio.
 */
export function createPrng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Hash a string into a deterministic 32-bit offset for per-layer decorrelation.
 */
function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Generate a seamlessly loopable stereo AudioBuffer for a specific procedural engine.
 * Applies a short edge crossfade internally so looping in real time has zero clicks.
 */
export function synthesizeProceduralBuffer(
  ctx: BaseAudioContext,
  engineType: EngineType,
  durationSec: number,
  seed: number,
  modulation: number
): AudioBuffer {
  const sampleRate = ctx.sampleRate;
  const totalSamples = Math.max(sampleRate * 2, Math.floor(sampleRate * durationSec));
  const buffer = ctx.createBuffer(2, totalSamples, sampleRate);
  const rand = createPrng(seed ^ hashString(engineType));
  const mod = Math.min(1, Math.max(0, modulation));

  for (let ch = 0; ch < 2; ch++) {
    const out = buffer.getChannelData(ch);
    const chRand = createPrng((seed + ch * 7919) ^ hashString(engineType));

    if (engineType === "white") {
      for (let i = 0; i < totalSamples; i++) {
        out[i] = (chRand() * 2 - 1) * 0.42;
      }
    } else if (engineType === "pink") {
      // Paul Kellet's refined 7-stage pink noise filter (-3 dB/octave)
      let b0 = 0,
        b1 = 0,
        b2 = 0,
        b3 = 0,
        b4 = 0,
        b5 = 0,
        b6 = 0;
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
      // Leaky integrator (-6 dB/octave) with soft saturation
      let lastOut = 0;
      for (let i = 0; i < totalSamples; i++) {
        const white = chRand() * 2 - 1;
        lastOut = (lastOut + 0.02 * white) / 1.02;
        out[i] = Math.tanh(lastOut * 3.8) * 0.72;
      }
    } else if (engineType === "blue") {
      // First-order differentiator (+3 dB/octave)
      let prev = 0;
      for (let i = 0; i < totalSamples; i++) {
        const white = chRand() * 2 - 1;
        const val = (white - prev) * 0.45;
        prev = white;
        out[i] = val;
      }
    } else if (engineType === "violet") {
      // Second-order differentiator (+6 dB/octave)
      let prev1 = 0;
      let prev2 = 0;
      for (let i = 0; i < totalSamples; i++) {
        const white = chRand() * 2 - 1;
        const diff1 = white - prev1;
        const diff2 = diff1 - prev2;
        prev1 = white;
        prev2 = diff1;
        out[i] = Math.max(-0.85, Math.min(0.85, diff2 * 0.22));
      }
    } else if (engineType === "velvet") {
      // Sparse random +/-1 impulses smoothed gently for airy texture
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
      // Multi-layer pink curtain + subtle rain shower drift + micro-droplet taps
      let b0 = 0,
        b1 = 0,
        b2 = 0,
        b3 = 0,
        b4 = 0,
        b5 = 0;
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

        // Stochastic micro-droplets on glass/leaves
        if (chRand() < 0.00055 * (0.4 + mod * 1.4)) {
          const dropAmp = (0.12 + chRand() * 0.28) * (chRand() > 0.5 ? 1 : -1);
          sample += dropAmp;
        }
        out[i] = Math.tanh(sample);
      }
    } else if (engineType === "thunder") {
      // Occasional rolling sub-bass thunder rumbles over quiet dark sky bed
      const numClaps = Math.max(1, Math.round((durationSec / 9) * (0.5 + mod * 1.5)));
      const clapStarts: { start: number; len: number; amp: number }[] = [];
      for (let c = 0; c < numClaps; c++) {
        const start = Math.floor(rand() * (totalSamples - sampleRate * 3));
        const len = Math.floor(sampleRate * (2.5 + rand() * 4.5));
        const amp = 0.45 + rand() * 0.55;
        clapStarts.push({ start: Math.max(0, start), len, amp });
      }
      let brown = 0;
      let lp1 = 0;
      let lp2 = 0;
      for (let i = 0; i < totalSamples; i++) {
        const white = chRand() * 2 - 1;
        brown = (brown + 0.025 * white) / 1.025;
        let env = 0.04; // subtle distant sky floor
        for (let c = 0; c < clapStarts.length; c++) {
          const cl = clapStarts[c];
          const rel = i - cl.start;
          if (rel >= 0 && rel < cl.len) {
            const p = rel / cl.len;
            const attack = Math.min(1, p / 0.12);
            const decay = Math.pow(1 - p, 2.2);
            const rumbleRipple = 0.72 + 0.28 * Math.sin(p * 19 + ch * 0.6);
            env += cl.amp * attack * decay * rumbleRipple;
          }
        }
        const raw = brown * 4.2 * env;
        lp1 = lp1 * 0.96 + raw * 0.04;
        lp2 = lp2 * 0.94 + lp1 * 0.06;
        out[i] = Math.tanh(lp2 * 2.4);
      }
    } else if (engineType === "wind") {
      // Sweeping resonant pink wind gusts
      let b0 = 0,
        b1 = 0,
        b2 = 0;
      let y1 = 0,
        y2 = 0;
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
        const gustGain = 0.35 + 0.65 * Math.pow(lfo, 1.4);
        out[i] = Math.tanh(y2 * 2.2 * gustGain);
      }
    } else if (engineType === "ocean") {
      // Rhythmic surging waves with foamy high-end crest + deep surf body
      const waveCycles = Math.max(1, Math.round(durationSec / (7.5 - mod * 2.5)));
      const waveFreq = waveCycles / durationSec;
      let brown = 0;
      let pink = 0;
      for (let i = 0; i < totalSamples; i++) {
        const t = i / sampleRate;
        const white = chRand() * 2 - 1;
        brown = (brown + 0.02 * white) / 1.02;
        pink = pink * 0.92 + white * 0.08;

        const phase = 2 * Math.PI * waveFreq * t + ch * 0.25;
        const swell = Math.pow(0.5 - 0.5 * Math.cos(phase), 1.6);
        const foam = Math.pow(0.5 - 0.5 * Math.cos(phase - 0.45), 3.0);

        const body = brown * 2.6 * (0.28 + 0.72 * swell);
        const surf = pink * 1.4 * (0.12 + 0.88 * foam);
        out[i] = Math.tanh((body + surf) * 0.75);
      }
    } else if (engineType === "fireplace") {
      // Warm roaring hearth + stochastic crackling embers
      let brown = 0;
      let crackleEnv = 0;
      let crackleTone = 0;
      for (let i = 0; i < totalSamples; i++) {
        const t = i / sampleRate;
        const white = chRand() * 2 - 1;
        brown = (brown + 0.024 * white) / 1.024;

        // Flickering low fire roar
        const flicker =
          0.75 +
          0.15 * Math.sin(2 * Math.PI * 0.8 * t + ch) +
          0.1 * Math.sin(2 * Math.PI * 2.3 * t);
        const hearth = Math.tanh(brown * 3.4) * 0.58 * flicker;

        // Occasional sharp wood pop / crackle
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
      // Box fan air rush + gentle blade-pass modulation + soft motor hum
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
      // Pressurized cabin pink air + steady low turbine harmonics
      let brown = 0;
      let pink = 0;
      const f1 = Math.round(84 * durationSec) / durationSec;
      const f2 = Math.round(168 * durationSec) / durationSec;
      for (let i = 0; i < totalSamples; i++) {
        const t = i / sampleRate;
        const white = chRand() * 2 - 1;
        brown = (brown + 0.025 * white) / 1.025;
        pink = pink * 0.94 + white * 0.06;
        const turbine =
          0.08 * Math.sin(2 * Math.PI * f1 * t) +
          0.035 * Math.sin(2 * Math.PI * f2 * t + ch * 0.5);
        out[i] = Math.tanh(brown * 2.4 + pink * 1.2 + turbine);
      }
    } else if (engineType === "spaceship") {
      // Deep sci-fi hull resonance + harmonic chord + quiet air vents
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
      // 58 BPM rhythmic lub-dub heartbeat + soft muffled amniotic womb noise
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
        // Lub
        if (phase < 0.14) {
          const p = phase / 0.14;
          pulse += Math.sin(Math.PI * p) * Math.sin(2 * Math.PI * 52 * phase * beatPeriod) * 0.75;
        }
        // Dub
        if (phase >= 0.22 && phase < 0.34) {
          const p = (phase - 0.22) / 0.12;
          pulse += Math.sin(Math.PI * p) * Math.sin(2 * Math.PI * 44 * (phase - 0.22) * beatPeriod) * 0.52;
        }
        out[i] = Math.tanh(wombBed + pulse * (0.65 + mod * 0.5));
      }
    } else if (engineType === "hairdryer") {
      // Dense warm mid-band air rush + gentle motor tone
      let lp = 0;
      let prev = 0;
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

    // Apply internal equal-power loop seam crossfade (0.35s) for seamless real-time looping
    const seamSamples = Math.min(Math.floor(sampleRate * 0.35), Math.floor(totalSamples * 0.15));
    for (let i = 0; i < seamSamples; i++) {
      const ratio = i / seamSamples;
      const fadeIn = Math.sin(ratio * Math.PI * 0.5);
      const fadeOut = Math.cos(ratio * Math.PI * 0.5);
      const tailIdx = totalSamples - seamSamples + i;
      out[i] = out[i] * fadeIn + out[tailIdx] * fadeOut;
    }
  }

  return buffer;
}

interface ActiveLayerNodes {
  source: AudioBufferSourceNode;
  highpass: BiquadFilterNode;
  lowpass: BiquadFilterNode;
  lfo: OscillatorNode;
  lfoGain: GainNode;
  panner: StereoPannerNode;
  gain: GainNode;
  engineType: EngineType;
  modulationSnapshot: number;
}

/**
 * Real-time multi-layer Web Audio API synthesis engine with mastering limiter and FFT analyzer.
 */
export class ProceduralAudioStudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private limiter: DynamicsCompressorNode | null = null;
  private analyser: AnalyserNode | null = null;
  private nodes = new Map<string, ActiveLayerNodes>();
  private currentSeed = 48291;
  private isRunning = false;
  private currentMasterVol = 0.8;

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0;

      this.limiter = this.ctx.createDynamicsCompressor();
      this.limiter.threshold.value = -3;
      this.limiter.knee.value = 12;
      this.limiter.ratio.value = 8;
      this.limiter.attack.value = 0.005;
      this.limiter.release.value = 0.15;

      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 2048;
      this.analyser.smoothingTimeConstant = 0.82;

      this.masterGain.connect(this.limiter);
      this.limiter.connect(this.analyser);
      this.analyser.connect(this.ctx.destination);
    }
    return this.ctx;
  }

  public getAnalyser(): AnalyserNode | null {
    return this.analyser;
  }

  public async start(
    layers: SoundLayer[],
    masterVolume: number,
    seed: number,
    fadeInSec: number
  ): Promise<void> {
    const ctx = this.ensureContext();
    if (ctx.state === "suspended") {
      await ctx.resume();
    }

    this.stopAllLayerNodes();
    this.currentSeed = seed;
    this.currentMasterVol = masterVolume;
    this.isRunning = true;

    const now = ctx.currentTime;
    if (this.masterGain) {
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(0.0001, now);
      this.masterGain.gain.linearRampToValueAtTime(
        Math.max(0.0001, masterVolume),
        now + Math.max(0.15, Math.min(fadeInSec, 10))
      );
    }

    this.syncLayers(layers, seed);
  }

  public stop(fadeOutSec = 0.45): void {
    if (!this.ctx || !this.masterGain) {
      this.isRunning = false;
      return;
    }
    this.isRunning = false;
    const now = this.ctx.currentTime;
    const ramp = Math.max(0.1, Math.min(fadeOutSec, 4));
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
    this.masterGain.gain.linearRampToValueAtTime(0.0001, now + ramp);

    window.setTimeout(() => {
      if (!this.isRunning) {
        this.stopAllLayerNodes();
      }
    }, Math.ceil(ramp * 1000) + 60);
  }

  public beginTimerFadeOut(fadeOutSec: number): void {
    if (!this.ctx || !this.masterGain || !this.isRunning) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
    this.masterGain.gain.linearRampToValueAtTime(0.0001, now + Math.max(0.5, fadeOutSec));
  }

  public setMasterVolume(volume: number): void {
    this.currentMasterVol = volume;
    if (!this.ctx || !this.masterGain || !this.isRunning) return;
    this.masterGain.gain.setTargetAtTime(Math.max(0, volume), this.ctx.currentTime, 0.05);
  }

  public syncLayers(layers: SoundLayer[], seed: number): void {
    if (!this.isRunning || !this.ctx || !this.masterGain) return;
    const ctx = this.ctx;
    const seedChanged = seed !== this.currentSeed;
    this.currentSeed = seed;

    const anySolo = layers.some((l) => l.solo);
    const activeIds = new Set(layers.map((l) => l.id));

    // Remove deleted layers
    for (const [id, node] of this.nodes.entries()) {
      if (!activeIds.has(id)) {
        this.teardownLayerNode(node);
        this.nodes.delete(id);
      }
    }

    const now = ctx.currentTime;

    for (const layer of layers) {
      const existing = this.nodes.get(layer.id);
      const effectiveGain =
        layer.muted || (anySolo && !layer.solo) ? 0 : Math.max(0, Math.min(1, layer.volume));

      const needsRebuild =
        !existing ||
        seedChanged ||
        existing.engineType !== layer.engineType ||
        Math.abs(existing.modulationSnapshot - layer.modulation) > 0.22;

      if (needsRebuild) {
        if (existing) {
          this.teardownLayerNode(existing);
        }
        const loopLength =
          layer.engineType === "thunder" || layer.engineType === "ocean" ? 16 : 10;
        const buffer = synthesizeProceduralBuffer(
          ctx,
          layer.engineType,
          loopLength,
          seed + hashString(layer.id),
          layer.modulation
        );

        const source = ctx.createBufferSource();
        source.buffer = buffer;
        source.loop = true;

        const highpass = ctx.createBiquadFilter();
        highpass.type = "highpass";
        highpass.frequency.setValueAtTime(layer.highpassHz, now);
        highpass.Q.value = 0.707;

        const lowpass = ctx.createBiquadFilter();
        lowpass.type = "lowpass";
        lowpass.frequency.setValueAtTime(layer.lowpassHz, now);
        lowpass.Q.value = 0.707;

        // Gentle organic filter drift LFO
        const lfo = ctx.createOscillator();
        lfo.type = "sine";
        lfo.frequency.value = 0.08 + layer.modulation * 0.14;

        const lfoGain = ctx.createGain();
        lfoGain.gain.value = layer.lowpassHz * 0.12 * layer.modulation;
        lfo.connect(lfoGain);
        lfoGain.connect(lowpass.frequency);

        const panner = ctx.createStereoPanner();
        panner.pan.setValueAtTime(layer.pan, now);

        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.setTargetAtTime(effectiveGain, now, 0.08);

        source.connect(highpass);
        highpass.connect(lowpass);
        lowpass.connect(panner);
        panner.connect(gain);
        gain.connect(this.masterGain);

        source.start(now);
        lfo.start(now);

        this.nodes.set(layer.id, {
          source,
          highpass,
          lowpass,
          lfo,
          lfoGain,
          panner,
          gain,
          engineType: layer.engineType,
          modulationSnapshot: layer.modulation,
        });
      } else if (existing) {
        existing.highpass.frequency.setTargetAtTime(layer.highpassHz, now, 0.04);
        existing.lowpass.frequency.setTargetAtTime(layer.lowpassHz, now, 0.04);
        existing.lfo.frequency.setTargetAtTime(0.08 + layer.modulation * 0.14, now, 0.08);
        existing.lfoGain.gain.setTargetAtTime(
          layer.lowpassHz * 0.12 * layer.modulation,
          now,
          0.08
        );
        existing.panner.pan.setTargetAtTime(layer.pan, now, 0.04);
        existing.gain.gain.setTargetAtTime(effectiveGain, now, 0.05);
      }
    }
  }

  private teardownLayerNode(node: ActiveLayerNodes): void {
    try {
      node.source.stop();
      node.lfo.stop();
    } catch {
      // Ignore already-stopped nodes
    }
    node.source.disconnect();
    node.lfo.disconnect();
    node.lfoGain.disconnect();
    node.highpass.disconnect();
    node.lowpass.disconnect();
    node.panner.disconnect();
    node.gain.disconnect();
  }

  private stopAllLayerNodes(): void {
    for (const node of this.nodes.values()) {
      this.teardownLayerNode(node);
    }
    this.nodes.clear();
  }

  public dispose(): void {
    this.stopAllLayerNodes();
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
