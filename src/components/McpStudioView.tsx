import { useCallback, useEffect, useMemo, useState } from "react";
import {
  BookmarkPlus,
  Check,
  Code2,
  Copy,
  Download,
  Play,
  RefreshCw,
  Sliders,
  Terminal,
  Trash2,
} from "lucide-react";
import type { UiStrings } from "../data/i18n";
import type { EngineType, Language, SoundLayer, SoundRecipe } from "../types/audio";
import { formatBytes, formatDurationHuman } from "../utils/format";

interface McpToolInfo {
  name: string;
  description: string;
  parameters: string[];
}

interface McpServerInfo {
  serverName: string;
  version: string;
  transport: string;
  endpointUrl: string;
  authRequired: boolean;
  tools: McpToolInfo[];
}

interface McpRenderItem {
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
  layers: SoundLayer[];
  ffmpegCommand: string;
  downloadUrl: string;
}

interface McpStudioViewProps {
  recipe: SoundRecipe;
  language: Language;
  t: UiStrings;
  onLoadRecipeToMixer: (next: SoundRecipe) => void;
  onSaveRecipeToLibrary: (next: SoundRecipe) => void;
  onNotify: (msg: string) => void;
}

export function McpStudioView({
  recipe,
  language,
  t,
  onLoadRecipeToMixer,
  onSaveRecipeToLibrary,
  onNotify,
}: McpStudioViewProps) {
  const [info, setInfo] = useState<McpServerInfo | null>(null);
  const [renders, setRenders] = useState<McpRenderItem[]>([]);
  const [configTab, setConfigTab] = useState<"json" | "curl">("json");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [expandedSchemaId, setExpandedSchemaId] = useState<string | null>(null);

  const [testSeconds, setTestSeconds] = useState<number>(10);
  const [isTesting, setIsTesting] = useState(false);
  const [testError, setTestError] = useState<string | null>(null);
  const [rpcResponseText, setRpcResponseText] = useState<string | null>(null);

  const fetchMcpData = useCallback(async () => {
    try {
      const [infoRes, rendersRes] = await Promise.all([
        fetch("/api/mcp/info", { cache: "no-store" }),
        fetch("/api/mcp/renders", { cache: "no-store" }),
      ]);
      if (infoRes.ok) {
        const infoJson = (await infoRes.json()) as McpServerInfo;
        setInfo(infoJson);
      }
      if (rendersRes.ok) {
        const rendersJson = (await rendersRes.json()) as { renders: McpRenderItem[] };
        setRenders(Array.isArray(rendersJson.renders) ? rendersJson.renders : []);
      }
    } catch {
      // Ignore transient polling failures
    }
  }, []);

  useEffect(() => {
    fetchMcpData();
    const interval = window.setInterval(fetchMcpData, 4000);
    const handleFocus = () => {
      fetchMcpData();
    };
    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        fetchMcpData();
      }
    };
    window.addEventListener("focus", handleFocus);
    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", handleFocus);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [fetchMcpData]);

  const endpointUrl = useMemo(() => {
    if (info?.endpointUrl) return info.endpointUrl;
    if (typeof window !== "undefined") {
      return `${window.location.origin}/mcp`;
    }
    return "http://localhost:3000/mcp";
  }, [info?.endpointUrl]);

  const clientJsonConfig = useMemo(() => {
    const serverEntry: Record<string, unknown> = {
      type: "http",
      url: endpointUrl,
    };
    if (info?.authRequired) {
      serverEntry.headers = {
        Authorization: "Bearer YOUR_MCP_API_KEY",
      };
    }
    return JSON.stringify(
      {
        mcpServers: {
          aetherdsp: serverEntry,
        },
      },
      null,
      2
    );
  }, [endpointUrl, info?.authRequired]);

  const curlExample = useMemo(() => {
    const authLine = info?.authRequired
      ? `  -H "Authorization: Bearer YOUR_MCP_API_KEY" \\\n`
      : "";
    return [
      `curl -X POST "${endpointUrl}" \\`,
      `  -H "Content-Type: application/json" \\`,
      `  -H "Accept: application/json, text/event-stream" \\`,
      authLine +
        `  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"generate_audio","arguments":{"name":"Midnight Rain Cabin","presetId":"rainy-forest","renderSeconds":15,"targetDurationSeconds":36000}}}'`,
    ].join("\n");
  }, [endpointUrl, info?.authRequired]);

  const copyValue = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      onNotify(t.toast.copiedClipboard);
      window.setTimeout(() => setCopiedKey(null), 1600);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleRunMcpTest = async () => {
    setIsTesting(true);
    setTestError(null);
    setRpcResponseText(null);

    try {
      const anySolo = recipe.layers.some((l) => l.solo);
      const activeLayers = recipe.layers
        .filter((l) => !l.muted && (!anySolo || l.solo) && l.volume > 0)
        .slice(0, 8)
        .map((l) => ({
          engineType: l.engineType,
          volume: l.volume,
          pan: l.pan,
          lowpassHz: l.lowpassHz,
          highpassHz: l.highpassHz,
          modulation: l.modulation,
        }));

      const payload = {
        jsonrpc: "2.0",
        id: Date.now(),
        method: "tools/call",
        params: {
          name: "generate_audio",
          arguments: {
            name: recipe.name,
            layers: activeLayers.length > 0 ? activeLayers : undefined,
            presetId: activeLayers.length === 0 ? "rainy-forest" : undefined,
            renderSeconds: testSeconds,
            targetDurationSeconds: recipe.durationSeconds,
            fadeInSec: recipe.fadeInSec,
            fadeOutSec: recipe.fadeOutSec,
            crossfadeSec: recipe.crossfadeSec,
            seed: recipe.seed,
            masterVolume: recipe.masterVolume,
          },
        },
      };

      const res = await fetch("/mcp", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json, text/event-stream",
        },
        body: JSON.stringify(payload),
      });

      const contentType = res.headers.get("content-type") || "";
      const rawText = await res.text();

      if (!res.ok) {
        throw new Error(rawText || `HTTP ${res.status}`);
      }

      // Streamable HTTP may return SSE (`event: message\ndata: {...}`) or plain JSON
      let formatted = rawText;
      if (contentType.includes("text/event-stream")) {
        const dataLines = rawText
          .split("\n")
          .filter((ln) => ln.startsWith("data:"))
          .map((ln) => ln.slice(5).trim())
          .filter(Boolean);
        const lastJson = dataLines[dataLines.length - 1];
        if (lastJson) {
          try {
            formatted = JSON.stringify(JSON.parse(lastJson), null, 2);
          } catch {
            formatted = rawText;
          }
        }
      } else {
        try {
          formatted = JSON.stringify(JSON.parse(rawText), null, 2);
        } catch {
          formatted = rawText;
        }
      }

      setRpcResponseText(formatted);
      await fetchMcpData();
      onNotify(t.toast.mcpRenderReady);
    } catch (err) {
      setTestError(err instanceof Error ? err.message : "MCP test request failed.");
    } finally {
      setIsTesting(false);
    }
  };

  const handleDeleteRender = async (id: string) => {
    try {
      const res = await fetch(`/api/mcp/renders/${id}`, { method: "DELETE" });
      if (res.ok) {
        setRenders((prev) => prev.filter((r) => r.id !== id));
      }
    } catch {
      // Ignore delete error
    }
  };

  const buildSoundRecipeFromRender = (item: McpRenderItem): SoundRecipe => ({
    id: `mcp-${item.id}`,
    name: item.name,
    nameEn: item.name,
    category: "mcp",
    durationSeconds: item.targetDurationSeconds,
    fadeInSec: item.fadeInSec,
    fadeOutSec: item.fadeOutSec,
    crossfadeSec: item.crossfadeSec,
    seed: item.seed,
    masterVolume: item.masterVolume,
    createdAt: item.createdAt,
    isBuiltIn: false,
    layers: item.layers.map((l, idx) => ({
      id: `mcp-loaded-${idx}-${Date.now()}`,
      engineType: l.engineType as EngineType,
      volume: l.volume,
      pan: l.pan,
      lowpassHz: l.lowpassHz,
      highpassHz: l.highpassHz,
      modulation: l.modulation,
      muted: false,
      solo: false,
    })),
  });

  const handleLoadIntoMixer = (item: McpRenderItem) => {
    onLoadRecipeToMixer(buildSoundRecipeFromRender(item));
    onNotify(t.toast.mcpLoadedToMixer);
  };

  const handleSaveToLibrary = (item: McpRenderItem) => {
    onSaveRecipeToLibrary(buildSoundRecipeFromRender(item));
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-[#F1F5F9]">{t.mcpView.title}</h1>
        <p className="text-sm text-[#94A3B8] mt-1 max-w-3xl">{t.mcpView.subtitle}</p>
      </div>

      {/* Endpoint Summary Bar */}
      <section className="border border-[#252B38] bg-[#12151C] rounded-lg p-5">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
          <div className="lg:col-span-6 space-y-1">
            <div className="text-xs text-[#94A3B8]">{t.mcpView.endpointLabel}</div>
            <div className="flex items-center gap-2">
              <code className="flex-1 px-3 py-2 rounded bg-[#0B0D11] border border-[#252B38] font-mono text-xs text-[#E59A38] truncate">
                {endpointUrl}
              </code>
              <button
                type="button"
                onClick={() => copyValue("endpoint", endpointUrl)}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#F1F5F9] bg-[#181C25] border border-[#252B38] rounded hover:border-[#E59A38] transition-colors whitespace-nowrap shrink-0"
              >
                {copiedKey === "endpoint" ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#22C55E]" />
                    <span>{t.mcpView.copied}</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>{t.mcpView.copy}</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="lg:col-span-3 space-y-1">
            <div className="text-xs text-[#94A3B8]">{t.mcpView.transportLabel}</div>
            <div className="text-xs font-mono text-[#F1F5F9]">
              Streamable HTTP (JSON-RPC 2.0)
            </div>
          </div>

          <div className="lg:col-span-3 space-y-1">
            <div className="text-xs text-[#94A3B8]">{t.mcpView.authLabel}</div>
            <div className="text-xs text-[#CBD5E1]">
              {info?.authRequired ? t.mcpView.authProtected : t.mcpView.authOpen}
            </div>
          </div>
        </div>
      </section>

      {/* 2-Column: Client Setup & Live JSON-RPC Tester */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Client Config */}
        <section className="xl:col-span-6 border border-[#252B38] bg-[#12151C] rounded-lg p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-[#F1F5F9]">
                {t.mcpView.clientConfigTitle}
              </h2>
              <p className="text-xs text-[#94A3B8] mt-0.5">
                {t.mcpView.clientConfigDesc}
              </p>
            </div>

            <div className="flex items-center gap-1 p-0.5 bg-[#0B0D11] border border-[#252B38] rounded-md shrink-0">
              <button
                type="button"
                onClick={() => setConfigTab("json")}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors ${
                  configTab === "json"
                    ? "bg-[#1E2330] text-[#F1F5F9]"
                    : "text-[#94A3B8] hover:text-[#F1F5F9]"
                }`}
              >
                {t.mcpView.tabJsonConfig}
              </button>
              <button
                type="button"
                onClick={() => setConfigTab("curl")}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors ${
                  configTab === "curl"
                    ? "bg-[#1E2330] text-[#F1F5F9]"
                    : "text-[#94A3B8] hover:text-[#F1F5F9]"
                }`}
              >
                {t.mcpView.tabCurlTest}
              </button>
            </div>
          </div>

          <div className="rounded-md bg-[#0B0D11] border border-[#252B38] overflow-hidden">
            <div className="flex items-center justify-between px-3.5 py-2 border-b border-[#252B38] text-xs">
              <span className="font-mono text-[#64748B]">
                {configTab === "json" ? "mcp.json" : "POST /mcp"}
              </span>
              <button
                type="button"
                onClick={() =>
                  copyValue(
                    "config",
                    configTab === "json" ? clientJsonConfig : curlExample
                  )
                }
                className="inline-flex items-center gap-1 text-[#E59A38] hover:text-[#F0AE52]"
              >
                {copiedKey === "config" ? (
                  <Check className="w-3.5 h-3.5" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>
                  {copiedKey === "config" ? t.mcpView.copied : t.mcpView.copy}
                </span>
              </button>
            </div>
            <pre className="p-3.5 text-xs font-mono text-[#E2E8F0] overflow-x-auto leading-relaxed">
              <code>{configTab === "json" ? clientJsonConfig : curlExample}</code>
            </pre>
          </div>
        </section>

        {/* Interactive MCP JSON-RPC Tester */}
        <section className="xl:col-span-6 border border-[#252B38] bg-[#12151C] rounded-lg p-5 space-y-4">
          <div>
            <div className="flex items-center gap-2 text-[#F1F5F9]">
              <Terminal className="w-4 h-4 text-[#E59A38]" />
              <h2 className="text-sm font-semibold">{t.mcpView.testerTitle}</h2>
            </div>
            <p className="text-xs text-[#94A3B8] mt-1 leading-relaxed">
              {t.mcpView.testerDesc}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs">
              <span className="text-[#94A3B8]">{t.mcpView.renderLengthLabel}:</span>
              {[5, 10, 20, 30].map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => setTestSeconds(sec)}
                  className={`px-2.5 py-1 font-mono tabular-nums rounded border transition-colors ${
                    testSeconds === sec
                      ? "bg-[#1E2330] border-[#E59A38] text-[#F1F5F9]"
                      : "bg-[#181C25] border-[#252B38] text-[#94A3B8]"
                  }`}
                >
                  {sec}s
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handleRunMcpTest}
              disabled={isTesting}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-[#E59A38] text-[#0B0D11] rounded-md hover:bg-[#F0AE52] disabled:opacity-50 transition-colors whitespace-nowrap"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>
                {isTesting ? t.mcpView.runningTest : t.mcpView.runTestBtn}
              </span>
            </button>
          </div>

          {testError && (
            <div className="p-3 rounded-md bg-[#EF4444]/10 border border-[#EF4444]/40 text-xs text-[#FCA5A5]">
              {testError}
            </div>
          )}

          {rpcResponseText && (
            <div className="rounded-md bg-[#0B0D11] border border-[#252B38] overflow-hidden">
              <div className="px-3.5 py-2 border-b border-[#252B38] text-xs font-mono text-[#94A3B8]">
                {t.mcpView.jsonRpcResponse}
              </div>
              <pre className="p-3.5 text-[11px] font-mono text-[#CBD5E1] max-h-[220px] overflow-auto leading-relaxed">
                <code>{rpcResponseText}</code>
              </pre>
            </div>
          )}
        </section>
      </div>

      {/* Live AI / MCP Generated Audio Feed */}
      <section className="border border-[#252B38] bg-[#12151C] rounded-lg overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-[#252B38]">
          <div>
            <h2 className="text-sm font-semibold text-[#F1F5F9]">
              {t.mcpView.rendersTitle}
            </h2>
            <p className="text-xs text-[#94A3B8] mt-0.5">
              {t.mcpView.rendersSubtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={fetchMcpData}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#CBD5E1] bg-[#181C25] border border-[#252B38] rounded-md hover:border-[#3A4358] transition-colors whitespace-nowrap"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>{t.mcpView.refreshBtn}</span>
          </button>
        </div>

        {renders.length === 0 ? (
          <div className="px-5 py-10 text-center text-xs text-[#64748B]">
            {t.mcpView.emptyRenders}
          </div>
        ) : (
          <div className="divide-y divide-[#252B38]">
            {renders.map((item) => {
              const isExpanded = expandedSchemaId === item.id;
              const schemaJson = JSON.stringify(
                {
                  id: item.id,
                  name: item.name,
                  seed: item.seed,
                  renderSeconds: item.renderSeconds,
                  targetDurationSeconds: item.targetDurationSeconds,
                  masterVolume: item.masterVolume,
                  fadeInSec: item.fadeInSec,
                  fadeOutSec: item.fadeOutSec,
                  crossfadeSec: item.crossfadeSec,
                  layers: item.layers,
                },
                null,
                2
              );
              return (
                <div key={item.id} className="px-5 py-4 space-y-3">
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="min-w-0 space-y-1">
                      <div className="text-sm font-semibold text-[#F1F5F9] truncate">
                        {item.name}
                      </div>
                      <div className="text-xs font-mono text-[#94A3B8] tabular-nums">
                        {item.renderSeconds}s WAV · {formatBytes(item.sizeBytes)} ·{" "}
                        {item.layers.length} {t.sidebar.layersCount} · Seed #{item.seed} ·{" "}
                        Target {formatDurationHuman(item.targetDurationSeconds, language)}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <audio
                        controls
                        preload="none"
                        src={`/api/mcp/renders/${item.id}`}
                        className="h-9 max-w-[240px]"
                      />

                      <button
                        type="button"
                        onClick={() => handleLoadIntoMixer(item)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#F1F5F9] bg-[#181C25] border border-[#252B38] rounded-md hover:border-[#E59A38] transition-colors whitespace-nowrap"
                      >
                        <Sliders className="w-3.5 h-3.5 text-[#E59A38]" />
                        <span>{t.mcpView.loadInMixer}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleSaveToLibrary(item)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#CBD5E1] bg-[#181C25] border border-[#252B38] rounded-md hover:border-[#E59A38] hover:text-[#F1F5F9] transition-colors whitespace-nowrap"
                      >
                        <BookmarkPlus className="w-3.5 h-3.5 text-[#E59A38]" />
                        <span>{t.mcpView.saveToLibrary}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setExpandedSchemaId((prev) => (prev === item.id ? null : item.id))
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#CBD5E1] bg-[#181C25] border border-[#252B38] rounded-md hover:border-[#3A4358] transition-colors whitespace-nowrap"
                      >
                        <Code2 className="w-3.5 h-3.5" />
                        <span>
                          {isExpanded ? t.mcpView.hideSchema : t.mcpView.viewSchema}
                        </span>
                      </button>

                      <a
                        href={`/api/mcp/renders/${item.id}`}
                        download={item.fileName}
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#CBD5E1] bg-[#181C25] border border-[#252B38] rounded-md hover:border-[#3A4358] transition-colors whitespace-nowrap"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>{t.mcpView.downloadWav}</span>
                      </a>

                      <button
                        type="button"
                        onClick={() => handleDeleteRender(item.id)}
                        aria-label={t.mcpView.deleteRender}
                        className="p-2 text-[#64748B] hover:text-[#EF4444] transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="rounded-md bg-[#0B0D11] border border-[#252B38] overflow-hidden">
                      <div className="flex items-center justify-between px-3.5 py-2 border-b border-[#252B38] text-xs">
                        <span className="font-mono text-[#64748B]">
                          recipe-schema.json
                        </span>
                        <button
                          type="button"
                          onClick={() => copyValue(`schema-${item.id}`, schemaJson)}
                          className="inline-flex items-center gap-1 text-[#E59A38] hover:text-[#F0AE52]"
                        >
                          {copiedKey === `schema-${item.id}` ? (
                            <Check className="w-3.5 h-3.5" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                          <span>
                            {copiedKey === `schema-${item.id}`
                              ? t.mcpView.copied
                              : t.mcpView.copySchema}
                          </span>
                        </button>
                      </div>
                      <pre className="p-3.5 text-[11px] font-mono text-[#CBD5E1] max-h-[240px] overflow-auto leading-relaxed">
                        <code>{schemaJson}</code>
                      </pre>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Registered MCP Tools Reference Table */}
      <section className="border border-[#252B38] bg-[#12151C] rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#252B38]">
          <h2 className="text-sm font-semibold text-[#F1F5F9]">
            {t.mcpView.toolsTitle}
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#252B38] bg-[#0E1117] text-[#94A3B8]">
                <th className="px-5 py-3 font-medium">{t.mcpView.colTool}</th>
                <th className="px-5 py-3 font-medium">{t.mcpView.colParams}</th>
                <th className="px-5 py-3 font-medium">{t.mcpView.colDesc}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#252B38]">
              {(info?.tools ?? []).map((tool) => (
                <tr key={tool.name} className="hover:bg-[#181C25]">
                  <td className="px-5 py-3 font-mono font-medium text-[#E59A38] whitespace-nowrap">
                    {tool.name}
                  </td>
                  <td className="px-5 py-3 font-mono text-[#94A3B8]">
                    {tool.parameters.length > 0 ? tool.parameters.join(", ") : "—"}
                  </td>
                  <td className="px-5 py-3 text-[#CBD5E1] leading-relaxed">
                    {tool.description}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
