import "dotenv/config";
import crypto from "crypto";
import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import {
  aiProviderManager,
  callGeminiJson,
  callOpenAiCompatJson,
  fetchOpenAiCompatModels,
  validateSafeExternalBaseUrl,
  type AiProviderKind,
} from "./server/aiProviders.ts";
import { createAetherMcpServer, MCP_TOOL_CATALOG } from "./server/mcpServer.ts";
import { mcpRenderStore } from "./server/proceduralAudio.ts";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === "production";
const UUID_REGEX = /^[a-z0-9-]{8,64}$/i;

interface SeoLayerInput {
  engineType: string;
  label: string;
  volumePercent: number;
  lowpassHz: number;
  highpassHz: number;
}

interface SeoRequestBody {
  recipeName?: string;
  durationSeconds?: number;
  language?: "tr" | "en";
  targetAudience?: string;
  layers?: SeoLayerInput[];
  provider?: AiProviderKind;
  profileId?: string;
  model?: string;
}

function formatDurationLabel(totalSeconds: number, lang: "tr" | "en"): string {
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  if (lang === "tr") {
    const parts: string[] = [];
    if (hrs > 0) parts.push(`${hrs} Saat`);
    if (mins > 0) parts.push(`${mins} Dakika`);
    if (secs > 0 && hrs === 0) parts.push(`${secs} Saniye`);
    return parts.join(" ") || "1 Dakika";
  }
  const parts: string[] = [];
  if (hrs > 0) parts.push(`${hrs} Hour${hrs > 1 ? "s" : ""}`);
  if (mins > 0) parts.push(`${mins} Min`);
  if (secs > 0 && hrs === 0) parts.push(`${secs} Sec`);
  return parts.join(" ") || "1 Min";
}

function resolvePublicBaseUrl(req: express.Request): string {
  const envUrl = process.env.APP_URL?.trim();
  if (envUrl && envUrl !== "MY_APP_URL" && /^https?:\/\//i.test(envUrl)) {
    return envUrl.replace(/\/+$/, "");
  }
  const forwardedProto = (req.headers["x-forwarded-proto"] as string)?.split(",")[0]?.trim();
  const proto = forwardedProto || req.protocol || "http";
  const host =
    (req.headers["x-forwarded-host"] as string)?.split(",")[0]?.trim() ||
    req.get("host") ||
    `localhost:${PORT}`;
  return `${proto}://${host}`;
}

function verifyOptionalMcpToken(req: express.Request): boolean {
  const configuredKey = process.env.MCP_API_KEY?.trim();
  if (!configuredKey) return true;
  const authHeader = req.headers.authorization || "";
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  if (!match) return false;
  const provided = Buffer.from(match[1].trim(), "utf8");
  const expected = Buffer.from(configuredKey, "utf8");
  if (provided.length !== expected.length) return false;
  return crypto.timingSafeEqual(provided, expected);
}

async function startServer() {
  const app = express();
  app.set("trust proxy", true);
  app.use(express.json({ limit: "2mb" }));

  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok", mcpEndpoint: "/mcp" });
  });

  // ---------------------------------------------------------------------------
  // Model Context Protocol (MCP) — Stateless Streamable HTTP Server at /mcp
  // ---------------------------------------------------------------------------
  app.post("/mcp", async (req, res) => {
    if (!verifyOptionalMcpToken(req)) {
      res.status(401).json({
        jsonrpc: "2.0",
        error: {
          code: -32001,
          message: "Unauthorized: valid Bearer token required for /mcp.",
        },
        id: null,
      });
      return;
    }

    let mcpServer: ReturnType<typeof createAetherMcpServer> | null = null;
    let transport: StreamableHTTPServerTransport | null = null;

    try {
      const baseUrl = resolvePublicBaseUrl(req);
      mcpServer = createAetherMcpServer(baseUrl);
      transport = new StreamableHTTPServerTransport({
        sessionIdGenerator: undefined,
      });

      res.on("close", () => {
        transport?.close().catch(() => {});
        mcpServer?.close().catch(() => {});
      });

      await mcpServer.connect(transport);
      await transport.handleRequest(req, res, req.body);
    } catch (error) {
      console.error("[/mcp] Error handling MCP request:", error);
      if (!res.headersSent) {
        res.status(500).json({
          jsonrpc: "2.0",
          error: {
            code: -32603,
            message: "Internal MCP server error",
          },
          id: null,
        });
      }
    }
  });

  app.get("/mcp", (_req, res) => {
    res.status(405).json({
      jsonrpc: "2.0",
      error: {
        code: -32000,
        message: "Method not allowed. Use POST /mcp for stateless Streamable HTTP JSON-RPC requests.",
      },
      id: null,
    });
  });

  app.delete("/mcp", (_req, res) => {
    res.status(405).json({
      jsonrpc: "2.0",
      error: {
        code: -32000,
        message: "Method not allowed in stateless MCP mode.",
      },
      id: null,
    });
  });

  // ---------------------------------------------------------------------------
  // Studio Companion Endpoints for MCP Inspection & Live Generated Audio Feed
  // ---------------------------------------------------------------------------
  app.get("/api/mcp/info", (req, res) => {
    const baseUrl = resolvePublicBaseUrl(req);
    res.json({
      serverName: "aetherdsp-studio",
      version: "1.0.0",
      transport: "Streamable HTTP (Stateless JSON-RPC 2.0)",
      endpointUrl: `${baseUrl}/mcp`,
      authRequired: Boolean(process.env.MCP_API_KEY?.trim()),
      tools: MCP_TOOL_CATALOG,
      resources: [
        {
          uri: "aetherdsp://catalog/engines",
          description: "Full catalog of 16 procedural DSP sound engines and studio presets",
        },
      ],
    });
  });

  app.get("/api/mcp/renders", (req, res) => {
    const baseUrl = resolvePublicBaseUrl(req);
    const items = mcpRenderStore.listMetadata().map((item) => ({
      ...item,
      downloadUrl: `${baseUrl}/api/mcp/renders/${item.id}`,
    }));
    res.json({ renders: items });
  });

  app.get("/api/mcp/renders/:id", (req, res) => {
    const id = req.params.id?.replace(/\.wav$/i, "") || "";
    if (!UUID_REGEX.test(id)) {
      res.status(400).json({ error: "Invalid render ID format." });
      return;
    }
    const record = mcpRenderStore.get(id);
    if (!record) {
      res.status(404).json({ error: "Generated audio render not found or expired." });
      return;
    }
    res.setHeader("Content-Type", "audio/wav");
    res.setHeader("Content-Length", String(record.wavBuffer.length));
    res.setHeader(
      "Content-Disposition",
      `inline; filename="${record.fileName.replace(/[^a-zA-Z0-9._-]/g, "_")}"`
    );
    res.send(record.wavBuffer);
  });

  app.delete("/api/mcp/renders/:id", (req, res) => {
    const id = req.params.id || "";
    if (!UUID_REGEX.test(id)) {
      res.status(400).json({ error: "Invalid render ID format." });
      return;
    }
    const deleted = mcpRenderStore.delete(id);
    if (!deleted) {
      res.status(404).json({ error: "Render not found." });
      return;
    }
    res.json({ deleted: true, id });
  });

  // ---------------------------------------------------------------------------
  // AI Provider Settings (Gemini + OpenAI-Compatible Profiles & Model Discovery)
  // ---------------------------------------------------------------------------
  app.get("/api/ai/settings", (_req, res) => {
    res.json(aiProviderManager.getPublicSettings());
  });

  app.put("/api/ai/settings/defaults", (req, res) => {
    const body = (req.body ?? {}) as {
      defaultProvider?: AiProviderKind;
      defaultGeminiModel?: string;
      defaultOpenAiProfileId?: string | null;
    };
    aiProviderManager.setDefaults(body);
    res.json(aiProviderManager.getPublicSettings());
  });

  app.post("/api/ai/profiles", async (req, res) => {
    try {
      const body = (req.body ?? {}) as {
        id?: string;
        name?: string;
        baseUrl?: string;
        defaultModel?: string;
        models?: string[];
        apiKey?: string;
      };

      const baseUrl = String(body.baseUrl || "").trim();
      const defaultModel = String(body.defaultModel || "").trim();
      if (!baseUrl || !defaultModel) {
        res.status(400).json({ error: "Base URL and Default Model are required." });
        return;
      }

      await validateSafeExternalBaseUrl(baseUrl);

      const profile = aiProviderManager.upsertProfile({
        id: typeof body.id === "string" ? body.id : undefined,
        name: String(body.name || "OpenAI Compatible"),
        baseUrl,
        defaultModel,
        models: Array.isArray(body.models) ? body.models.map(String) : undefined,
        apiKey: typeof body.apiKey === "string" ? body.apiKey : undefined,
      });

      res.json({
        profile,
        settings: aiProviderManager.getPublicSettings(),
      });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : "Invalid provider configuration.",
      });
    }
  });

  app.delete("/api/ai/profiles/:id", (req, res) => {
    const id = req.params.id || "";
    if (!UUID_REGEX.test(id)) {
      res.status(400).json({ error: "Invalid profile ID." });
      return;
    }
    const deleted = aiProviderManager.deleteProfile(id);
    if (!deleted) {
      res.status(404).json({ error: "Profile not found." });
      return;
    }
    res.json({ deleted: true, settings: aiProviderManager.getPublicSettings() });
  });

  app.post("/api/ai/profiles/fetch-models", async (req, res) => {
    try {
      const body = (req.body ?? {}) as {
        profileId?: string;
        baseUrl?: string;
        apiKey?: string;
      };

      const existing = body.profileId
        ? aiProviderManager.getProfile(body.profileId)
        : undefined;
      const baseUrl = (body.baseUrl?.trim() || existing?.baseUrl || "").trim();
      const apiKey =
        typeof body.apiKey === "string" && body.apiKey.trim().length > 0
          ? body.apiKey.trim()
          : existing?.apiKey || "";

      if (!baseUrl) {
        res.status(400).json({ error: "Base URL is required to fetch models." });
        return;
      }

      const models = await fetchOpenAiCompatModels(baseUrl, apiKey);
      if (existing) {
        aiProviderManager.updateProfileModels(existing.id, models);
      }

      res.json({
        models,
        settings: aiProviderManager.getPublicSettings(),
      });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : "Failed to fetch models.",
      });
    }
  });

  app.post("/api/ai/profiles/test", async (req, res) => {
    try {
      const body = (req.body ?? {}) as {
        profileId?: string;
        baseUrl?: string;
        apiKey?: string;
        model?: string;
      };

      const existing = body.profileId
        ? aiProviderManager.getProfile(body.profileId)
        : undefined;
      const baseUrl = (body.baseUrl?.trim() || existing?.baseUrl || "").trim();
      const apiKey =
        typeof body.apiKey === "string" && body.apiKey.trim().length > 0
          ? body.apiKey.trim()
          : existing?.apiKey || "";
      const model = (body.model?.trim() || existing?.defaultModel || "").trim();

      if (!baseUrl || !model) {
        res.status(400).json({ error: "Base URL and Model are required to test connection." });
        return;
      }

      const started = Date.now();
      const raw = await callOpenAiCompatJson({
        baseUrl,
        apiKey,
        model,
        systemInstruction: "Respond with a compact JSON object containing status: 'ok'.",
        userPrompt: "Ping. Reply with {\"status\":\"ok\"}.",
      });
      JSON.parse(raw);

      res.json({
        ok: true,
        model,
        latencyMs: Date.now() - started,
      });
    } catch (err) {
      res.status(400).json({
        ok: false,
        error: err instanceof Error ? err.message : "Connection test failed.",
      });
    }
  });

  // ---------------------------------------------------------------------------
  // Server-Side Multi-Provider YouTube SEO Generator (Gemini + OpenAI-Compatible)
  // ---------------------------------------------------------------------------
  app.post("/api/seo/generate", async (req, res) => {
    try {
      const body = (req.body ?? {}) as SeoRequestBody;
      const language: "tr" | "en" = body.language === "en" ? "en" : "tr";
      const recipeName =
        typeof body.recipeName === "string" && body.recipeName.trim().length > 0
          ? body.recipeName.trim().slice(0, 120)
          : language === "tr"
            ? "Özel Ortam Sesi Miksajı"
            : "Custom Ambient Soundscape";

      const durationSeconds = Math.min(
        43200,
        Math.max(60, Math.round(Number(body.durationSeconds) || 3600))
      );

      const layers = Array.isArray(body.layers)
        ? body.layers.slice(0, 16).map((l) => ({
            engineType: String(l.engineType || "noise").slice(0, 40),
            label: String(l.label || l.engineType || "Layer").slice(0, 60),
            volumePercent: Math.min(100, Math.max(0, Math.round(Number(l.volumePercent) || 0))),
            lowpassHz: Math.min(20000, Math.max(80, Math.round(Number(l.lowpassHz) || 12000))),
            highpassHz: Math.min(10000, Math.max(20, Math.round(Number(l.highpassHz) || 20))),
          }))
        : [];

      if (layers.length === 0) {
        res.status(400).json({
          error:
            language === "tr"
              ? "SEO paketi oluşturmak için en az bir aktif ses katmanı gereklidir."
              : "At least one active audio layer is required to generate an SEO package.",
        });
        return;
      }

      const durationLabel = formatDurationLabel(durationSeconds, language);
      const layerSummary = layers
        .map(
          (l) =>
            `${l.label} (${l.engineType}): ${l.volumePercent}% volume, HPF ${l.highpassHz}Hz, LPF ${l.lowpassHz}Hz`
        )
        .join("; ");

      const targetAudience =
        typeof body.targetAudience === "string" && body.targetAudience.trim().length > 0
          ? body.targetAudience.trim().slice(0, 120)
          : language === "tr"
            ? "Uyku, derin odaklanma, ders çalışma ve rahatlama"
            : "Deep sleep, focus, study, and relaxation";

      const systemInstruction =
        language === "tr"
          ? "Sen YouTube faceless ambience, white noise ve sinematik ortam sesi kanalları için uzman bir içerik stratejisti ve ses tasarımcısısın. Tüm yanıtları tamamen doğal, profesyonel Türkçe ile üret (yalnızca Text-to-Audio ve görsel üretim promptlarını uluslararası AI araçlarıyla uyumlu olması için İngilizce yaz). Spam veya tekrarlayıcı içerik politikasına takılmayacak özgün, yüksek izlenme süresine uygun YouTube başlıkları, açıklaması, tam süreye uygun zaman damgalı bölümler (chapters), etiketler ve farklılaşma stratejileri üret."
          : "You are an expert YouTube strategist and sound designer for faceless ambience, white noise, and cinematic soundscape channels. Write all titles, descriptions, chapters, tags, and strategy tips in crisp, high-retention English. Ensure chapters strictly fit inside the requested total duration and end before the total duration. Provide original, monetization-safe differentiation advice that avoids YouTube's repetitious content policy.";

      const prompt = `
Soundscape Recipe Name: ${recipeName}
Total Duration: ${durationLabel} (${durationSeconds} seconds)
Target Use Case / Audience: ${targetAudience}
Active Procedural Sound Layers: ${layerSummary}

Generate a complete YouTube publishing & production package in strict JSON with these exact keys:
{
  "titles": ["4 distinct, high-CTR YouTube titles tailored to ${durationLabel}"],
  "description": "Ready-to-paste YouTube description (2-3 paragraphs explaining the acoustic profile and sleep/focus benefit, plus natural hashtags)",
  "chapters": [{"timestamp": "00:00:00", "label": "Chapter name"}],
  "tags": ["15 high-intent YouTube SEO tags/keywords"],
  "differentiationTips": ["3 concrete originality/monetization tips"],
  "audioPrompts": ["3 English Text-to-Audio prompts for complementary organic layers, no music, no voices"],
  "thumbnailPrompt": "1 detailed English cinematic visual prompt for a 16:9 YouTube backdrop"
}
Ensure "chapters" has 5 to 6 entries distributed across the exact ${durationSeconds}-second timeline without exceeding it.
`.trim();

      const seoSchema = {
        type: "object",
        properties: {
          titles: { type: "array", items: { type: "string" } },
          description: { type: "string" },
          chapters: {
            type: "array",
            items: {
              type: "object",
              properties: {
                timestamp: { type: "string" },
                label: { type: "string" },
              },
              required: ["timestamp", "label"],
            },
          },
          tags: { type: "array", items: { type: "string" } },
          differentiationTips: { type: "array", items: { type: "string" } },
          audioPrompts: { type: "array", items: { type: "string" } },
          thumbnailPrompt: { type: "string" },
        },
        required: [
          "titles",
          "description",
          "chapters",
          "tags",
          "differentiationTips",
          "audioPrompts",
          "thumbnailPrompt",
        ],
      };

      const settings = aiProviderManager.getPublicSettings();
      const chosenProvider: AiProviderKind =
        body.provider === "openai_compatible" || body.provider === "gemini"
          ? body.provider
          : settings.defaultProvider;

      let rawText: string;
      let usedProviderLabel: string;
      let usedModel: string;

      if (chosenProvider === "openai_compatible") {
        const profileId =
          body.profileId || settings.defaultOpenAiProfileId || "";
        const profile = profileId ? aiProviderManager.getProfile(profileId) : undefined;
        if (!profile) {
          res.status(400).json({
            error:
              language === "tr"
                ? "Seçili OpenAI-compatible sağlayıcı bulunamadı. Lütfen Ayarlar sayfasından bir sağlayıcı ekleyin."
                : "No OpenAI-compatible provider configured. Please add a provider in Settings.",
          });
          return;
        }
        usedModel = body.model?.trim() || profile.defaultModel;
        usedProviderLabel = profile.name;
        rawText = await callOpenAiCompatJson({
          baseUrl: profile.baseUrl,
          apiKey: profile.apiKey,
          model: usedModel,
          systemInstruction,
          userPrompt: prompt,
        });
      } else {
        usedModel = body.model?.trim() || settings.defaultGeminiModel;
        usedProviderLabel = "Google Gemini";
        rawText = await callGeminiJson({
          model: usedModel,
          systemInstruction,
          userPrompt: prompt,
          schema: seoSchema,
        });
      }

      const parsed = JSON.parse(rawText);
      res.json({
        ...parsed,
        _meta: {
          provider: chosenProvider,
          providerLabel: usedProviderLabel,
          model: usedModel,
        },
      });
    } catch (err: unknown) {
      const errorObj = err as { status?: number; message?: string };
      const status = typeof errorObj?.status === "number" ? errorObj.status : 500;
      const message =
        errorObj?.message || "Failed to generate YouTube SEO package.";
      console.error("[/api/seo/generate] Error:", message);
      res.status(status >= 400 && status < 600 ? status : 500).json({
        error: message,
      });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.use((req, res, next) => {
      if (req.method !== "GET" || req.path.startsWith("/api/") || req.path === "/mcp") {
        next();
        return;
      }
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  const httpServer = app.listen(PORT, "0.0.0.0", () => {
    console.log(`AetherDSP Studio + MCP server listening on http://0.0.0.0:${PORT}`);
    console.log(`MCP Streamable HTTP endpoint ready at http://0.0.0.0:${PORT}/mcp`);
  });

  const shutdown = (signal: string) => {
    console.log(`Received ${signal}, shutting down gracefully...`);
    httpServer.close(() => {
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 8000).unref();
  };

  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
