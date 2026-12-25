import { useEffect, useRef, useState } from "react";
import type { UiStrings } from "../data/i18n";

interface SpectrumAnalyzerProps {
  analyser: AnalyserNode | null;
  isPlaying: boolean;
  activeLayerCount: number;
  t: UiStrings;
}

type AnalyzerMode = "spectrum" | "waveform" | "both";

export function SpectrumAnalyzer({
  analyser,
  isPlaying,
  activeLayerCount,
  t,
}: SpectrumAnalyzerProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [mode, setMode] = useState<AnalyzerMode>("both");
  const [peakDb, setPeakDb] = useState<number>(-60);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId = 0;
    let frameTick = 0;

    const freqData = new Uint8Array(analyser ? analyser.frequencyBinCount : 1024);
    const timeData = new Uint8Array(analyser ? analyser.fftSize : 2048);

    const draw = () => {
      const dpr = window.devicePixelRatio || 1;
      const rect = canvas.getBoundingClientRect();
      const width = Math.max(300, Math.floor(rect.width));
      const height = Math.max(150, Math.floor(rect.height));

      if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
        canvas.width = width * dpr;
        canvas.height = height * dpr;
      }

      ctx.save();
      ctx.scale(dpr, dpr);

      // Matte dark oscilloscope canvas
      ctx.fillStyle = "#0E1117";
      ctx.fillRect(0, 0, width, height);

      // Subtle reference grid
      ctx.strokeStyle = "rgba(148, 163, 184, 0.08)";
      ctx.lineWidth = 1;
      for (let i = 1; i < 4; i++) {
        const y = Math.round((height / 4) * i) + 0.5;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }

      const freqMarkers = [
        { label: "60Hz", pos: 0.08 },
        { label: "250Hz", pos: 0.25 },
        { label: "1kHz", pos: 0.48 },
        { label: "4kHz", pos: 0.72 },
        { label: "12kHz", pos: 0.9 },
      ];
      ctx.font = '10px "JetBrains Mono", monospace';
      ctx.fillStyle = "rgba(148, 163, 184, 0.45)";
      for (const m of freqMarkers) {
        const x = Math.round(width * m.pos) + 0.5;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height - 18);
        ctx.stroke();
        ctx.fillText(m.label, x + 4, height - 6);
      }

      if (analyser && isPlaying) {
        analyser.getByteFrequencyData(freqData);
        analyser.getByteTimeDomainData(timeData);

        // Compute RMS / peak dB every 6 frames for clean tabular display
        frameTick++;
        if (frameTick % 6 === 0) {
          let maxAbs = 0;
          for (let i = 0; i < timeData.length; i++) {
            const v = Math.abs((timeData[i] - 128) / 128);
            if (v > maxAbs) maxAbs = v;
          }
          const db = maxAbs > 0.0005 ? Math.max(-60, 20 * Math.log10(maxAbs)) : -60;
          setPeakDb(db);
        }

        // Frequency spectrum curve (logarithmic mapping)
        if (mode === "spectrum" || mode === "both") {
          const usableHeight = height - 22;
          const barCount = 88;
          const minBin = 1;
          const maxBin = Math.min(freqData.length - 1, 680);

          const grad = ctx.createLinearGradient(0, 12, 0, usableHeight);
          grad.addColorStop(0, "rgba(229, 154, 56, 0.42)");
          grad.addColorStop(0.6, "rgba(229, 154, 56, 0.14)");
          grad.addColorStop(1, "rgba(229, 154, 56, 0.01)");

          ctx.beginPath();
          ctx.moveTo(0, usableHeight);
          for (let i = 0; i <= barCount; i++) {
            const norm = i / barCount;
            const bin = Math.floor(minBin * Math.pow(maxBin / minBin, norm));
            const val = (freqData[bin] ?? 0) / 255;
            const x = norm * width;
            const y = usableHeight - val * (usableHeight - 14);
            ctx.lineTo(x, y);
          }
          ctx.lineTo(width, usableHeight);
          ctx.closePath();
          ctx.fillStyle = grad;
          ctx.fill();

          // Top spectrum trace line
          ctx.beginPath();
          for (let i = 0; i <= barCount; i++) {
            const norm = i / barCount;
            const bin = Math.floor(minBin * Math.pow(maxBin / minBin, norm));
            const val = (freqData[bin] ?? 0) / 255;
            const x = norm * width;
            const y = usableHeight - val * (usableHeight - 14);
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.strokeStyle = "#E59A38";
          ctx.lineWidth = 1.6;
          ctx.stroke();
        }

        // Waveform oscilloscope trace
        if (mode === "waveform" || mode === "both") {
          const midY = (height - 20) * 0.5;
          const amp = (height - 28) * (mode === "both" ? 0.34 : 0.44);
          ctx.beginPath();
          const step = Math.max(1, Math.floor(timeData.length / width));
          for (let x = 0; x < width; x++) {
            const idx = Math.min(timeData.length - 1, x * step);
            const v = (timeData[idx] - 128) / 128;
            const y = midY + v * amp;
            if (x === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.strokeStyle = mode === "both" ? "rgba(241, 245, 249, 0.72)" : "#F1F5F9";
          ctx.lineWidth = 1.3;
          ctx.stroke();
        }
      } else {
        // Idle flat center reference line
        if (frameTick === 0) {
          setPeakDb(-60);
          frameTick = 1;
        }
        const midY = Math.round((height - 20) * 0.5) + 0.5;
        ctx.beginPath();
        ctx.moveTo(0, midY);
        ctx.lineTo(width, midY);
        ctx.strokeStyle = "rgba(148, 163, 184, 0.28)";
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      ctx.restore();
      if (isPlaying) {
        rafId = requestAnimationFrame(draw);
      }
    };

    draw();
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [analyser, isPlaying, mode]);

  return (
    <section className="border border-[#252B38] bg-[#12151C] rounded-lg overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-[#252B38]">
        <div className="flex items-center gap-3 min-w-0">
          <h2 className="text-sm font-semibold text-[#F1F5F9] truncate">
            {t.mixer.analyzerTitle}
          </h2>
          <span className="hidden sm:inline text-xs text-[#64748B]" aria-hidden="true">
            ·
          </span>
          <div className="hidden sm:flex items-center gap-3 text-xs text-[#94A3B8] font-mono tabular-nums">
            <span>
              {t.mixer.peakLevel}:{" "}
              <span className={peakDb > -3 ? "text-[#EF4444]" : "text-[#F1F5F9]"}>
                {peakDb <= -59 ? "-∞ dB" : `${peakDb.toFixed(1)} dB`}
              </span>
            </span>
            <span aria-hidden="true">/</span>
            <span>
              {t.mixer.activeSources}:{" "}
              <span className="text-[#F1F5F9]">{activeLayerCount}</span>
            </span>
          </div>
        </div>

        <div
          className="flex items-center gap-1 p-0.5 bg-[#0B0D11] border border-[#252B38] rounded-md shrink-0"
          role="tablist"
          aria-label="Analyzer display mode"
        >
          {(["spectrum", "waveform", "both"] as AnalyzerMode[]).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                mode === m
                  ? "bg-[#1E2330] text-[#F1F5F9]"
                  : "text-[#94A3B8] hover:text-[#F1F5F9]"
              }`}
            >
              {t.mixer[m]}
            </button>
          ))}
        </div>
      </div>

      <div className="relative h-[168px] w-full">
        <canvas
          ref={canvasRef}
          className="block w-full h-full"
          aria-label={t.mixer.analyzerTitle}
        />
      </div>
    </section>
  );
}
