import crypto from "crypto";
import dns from "dns/promises";
import net from "net";
import { GoogleGenAI } from "@google/genai";

export type AiProviderKind = "gemini" | "openai_compatible";

export interface OpenAiCompatPreset {
  id: string;
  label: string;
  baseUrl: string;
  suggestedModels: string[];
}

export const OPENAI_COMPAT_PRESETS: OpenAiCompatPreset[] = [
  {
    id: "ollama",
    label: "Ollama (Local)",
    baseUrl: "http://localhost:11434/v1",
    suggestedModels: ["llama3.2", "qwen2.5:7b", "gemma3:4b", "mistral"],
  },
  {
    id: "lmstudio",
    label: "LM Studio (Local)",
    baseUrl: "http://localhost:1234/v1",
    suggestedModels: ["local-model", "qwen2.5-7b-instruct", "llama-3.2-3b-instruct"],
  },
  {
    id: "openai",
    label: "OpenAI",
    baseUrl: "https://api.openai.com/v1",
    suggestedModels: ["gpt-4o-mini", "gpt-4o", "gpt-4.1-mini", "gpt-4.1"],
  },
  {
    id: "openrouter",
    label: "OpenRouter",
    baseUrl: "https://openrouter.ai/api/v1",
    suggestedModels: [
      "openai/gpt-4o-mini",
      "anthropic/claude-3.5-sonnet",
      "meta-llama/llama-3.3-70b-instruct",
      "deepseek/deepseek-chat",
    ],
  },
  {
    id: "groq",
    label: "Groq",
    baseUrl: "https://api.groq.com/openai/v1",
    suggestedModels: [
      "llama-3.3-70b-versatile",
      "llama-3.1-8b-instant",
      "qwen-qwq-32b",
    ],
  },
  {
    id: "deepseek",
    label: "DeepSeek",
    baseUrl: "https://api.deepseek.com/v1",
    suggestedModels: ["deepseek-chat", "deepseek-reasoner"],
  },
  {
    id: "together",
    label: "Together AI",
    baseUrl: "https://api.together.xyz/v1",
    suggestedModels: [
      "meta-llama/Llama-3.3-70B-Instruct-Turbo",
      "Qwen/Qwen2.5-72B-Instruct-Turbo",
    ],
  },
  {
    id: "mistral",
    label: "Mistral AI",
    baseUrl: "https://api.mistral.ai/v1",
    suggestedModels: ["mistral-small-latest", "mistral-large-latest"],
  },
];

export const GEMINI_MODELS = [
  { id: "gemini-helium", label: "Gemini Helium (Recommended)" },
  { id: "gemini-3.5-flash-lite", label: "Gemini 3.5 Flash Lite" },
];

export interface StoredOpenAiProfile {
  id: string;
  name: string;
  baseUrl: string;
  defaultModel: string;
  models: string[];
  apiKey: string; // Kept strictly in server memory; never returned to client
  updatedAt: string;
}

export interface PublicOpenAiProfile {
  id: string;
  name: string;
  baseUrl: string;
  defaultModel: string;
  models: string[];
  hasApiKey: boolean;
  keyHint: string;
  updatedAt: string;
}

export interface AiSettingsState {
  defaultProvider: AiProviderKind;
  defaultGeminiModel: string;
  defaultOpenAiProfileId: string | null;
  profiles: Map<string, StoredOpenAiProfile>;
}

function maskKey(key: string): string {
  const trimmed = key.trim();
  if (!trimmed) return "";
  if (trimmed.length <= 8) return "••••";
  return `${trimmed.slice(0, 3)}••••${trimmed.slice(-4)}`;
}

function toPublicProfile(p: StoredOpenAiProfile): PublicOpenAiProfile {
  return {
    id: p.id,
    name: p.name,
    baseUrl: p.baseUrl,
    defaultModel: p.defaultModel,
    models: p.models,
    hasApiKey: p.apiKey.trim().length > 0,
    keyHint: maskKey(p.apiKey),
    updatedAt: p.updatedAt,
  };
}

class AiProviderManager {
  private state: AiSettingsState;

  constructor() {
    this.state = {
      defaultProvider: "gemini",
      defaultGeminiModel: "gemini-helium",
      defaultOpenAiProfileId: null,
      profiles: new Map(),
    };
  }

  public getPublicSettings() {
    return {
      defaultProvider: this.state.defaultProvider,
      defaultGeminiModel: this.state.defaultGeminiModel,
      defaultOpenAiProfileId: this.state.defaultOpenAiProfileId,
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
      geminiModels: GEMINI_MODELS,
      presets: OPENAI_COMPAT_PRESETS,
      profiles: Array.from(this.state.profiles.values()).map(toPublicProfile),
    };
  }

  public setDefaults(patch: {
    defaultProvider?: AiProviderKind;
    defaultGeminiModel?: string;
    defaultOpenAiProfileId?: string | null;
  }) {
    if (patch.defaultProvider === "gemini" || patch.defaultProvider === "openai_compatible") {
      this.state.defaultProvider = patch.defaultProvider;
    }
    if (
      patch.defaultGeminiModel &&
      GEMINI_MODELS.some((m) => m.id === patch.defaultGeminiModel)
    ) {
      this.state.defaultGeminiModel = patch.defaultGeminiModel;
    }
    if (patch.defaultOpenAiProfileId === null) {
      this.state.defaultOpenAiProfileId = null;
    } else if (
      typeof patch.defaultOpenAiProfileId === "string" &&
      this.state.profiles.has(patch.defaultOpenAiProfileId)
    ) {
      this.state.defaultOpenAiProfileId = patch.defaultOpenAiProfileId;
    }
  }

  public upsertProfile(input: {
    id?: string;
    name: string;
    baseUrl: string;
    defaultModel: string;
    models?: string[];
    apiKey?: string;
  }): PublicOpenAiProfile {
    const existing = input.id ? this.state.profiles.get(input.id) : undefined;
    const id = existing ? existing.id : `compat-${crypto.randomUUID().slice(0, 8)}`;
    const cleanBaseUrl = input.baseUrl.trim().replace(/\/+$/, "");
    const cleanModel = input.defaultModel.trim();
    const mergedModels = Array.from(
      new Set([
        cleanModel,
        ...(Array.isArray(input.models) ? input.models.map((m) => m.trim()).filter(Boolean) : []),
        ...(existing?.models ?? []),
      ])
    ).slice(0, 120);

    // Keep existing server-held key if user leaves apiKey blank while editing
    const nextApiKey =
      typeof input.apiKey === "string" && input.apiKey.trim().length > 0
        ? input.apiKey.trim()
        : existing?.apiKey ?? "";

    const record: StoredOpenAiProfile = {
      id,
      name: input.name.trim().slice(0, 60) || "OpenAI Compatible",
      baseUrl: cleanBaseUrl,
      defaultModel: cleanModel,
      models: mergedModels,
      apiKey: nextApiKey,
      updatedAt: new Date().toISOString(),
    };

    this.state.profiles.set(id, record);
    if (!this.state.defaultOpenAiProfileId) {
      this.state.defaultOpenAiProfileId = id;
    }
    return toPublicProfile(record);
  }

  public getProfile(id: string): StoredOpenAiProfile | undefined {
    return this.state.profiles.get(id);
  }

  public updateProfileModels(id: string, models: string[]): void {
    const existing = this.state.profiles.get(id);
    if (!existing) return;
    existing.models = Array.from(
      new Set([existing.defaultModel, ...models.filter(Boolean)])
    ).slice(0, 150);
    existing.updatedAt = new Date().toISOString();
  }

  public deleteProfile(id: string): boolean {
    const ok = this.state.profiles.delete(id);
    if (ok && this.state.defaultOpenAiProfileId === id) {
      const next = this.state.profiles.keys().next().value ?? null;
      this.state.defaultOpenAiProfileId = next;
      if (!next && this.state.defaultProvider === "openai_compatible") {
        this.state.defaultProvider = "gemini";
      }
    }
    return ok;
  }
}

export const aiProviderManager = new AiProviderManager();

/**
 * Check if an IP belongs to cloud instance metadata / link-local ranges (169.254.0.0/16).
 */
function isCloudMetadataIp(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const parts = ip.split(".").map(Number);
    return parts[0] === 169 && parts[1] === 254;
  }
  if (net.isIPv6(ip)) {
    const lower = ip.toLowerCase();
    return lower.startsWith("fe80") || lower.startsWith("::ffff:169.254.");
  }
  return false;
}

/**
 * Validate an OpenAI-compatible Base URL for local or remote use.
 * Allows http:// and https:// (including localhost / LAN servers like Ollama & LM Studio),
 * while blocking non-HTTP schemes, embedded credentials, and cloud metadata addresses.
 */
export async function validateSafeExternalBaseUrl(rawUrl: string): Promise<URL> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    throw new Error("Invalid Base URL format. Please provide a valid http:// or https:// URL.");
  }

  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new Error("Only http:// and https:// URLs are supported.");
  }

  if (parsed.username || parsed.password) {
    throw new Error("URLs must not embed credentials.");
  }

  const host = parsed.hostname.toLowerCase();
  if (host === "metadata.google.internal" || host === "metadata") {
    throw new Error("Cloud metadata hostnames are not permitted.");
  }

  if (net.isIP(host)) {
    if (isCloudMetadataIp(host)) {
      throw new Error("Cloud metadata IP addresses (169.254.x.x) are not permitted.");
    }
  } else if (host !== "localhost" && !host.endsWith(".localhost")) {
    const resolved = await dns.lookup(host, { all: true }).catch(() => []);
    for (const entry of resolved) {
      if (isCloudMetadataIp(entry.address)) {
        throw new Error(`Hostname "${host}" resolved to a restricted metadata IP.`);
      }
    }
  }

  return parsed;
}

function buildEndpointUrl(baseUrl: URL, suffixPath: string): string {
  const baseStr = baseUrl.toString().replace(/\/+$/, "");
  return `${baseStr}${suffixPath.startsWith("/") ? suffixPath : `/${suffixPath}`}`;
}

/**
 * Fetch available model IDs from an OpenAI-compatible GET /models endpoint.
 */
export async function fetchOpenAiCompatModels(
  baseUrlRaw: string,
  apiKey: string
): Promise<string[]> {
  const safeBase = await validateSafeExternalBaseUrl(baseUrlRaw);
  const url = buildEndpointUrl(safeBase, "/models");

  const headers: Record<string, string> = {
    Accept: "application/json",
  };
  if (apiKey.trim()) {
    headers.Authorization = `Bearer ${apiKey.trim()}`;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);

  try {
    const res = await fetch(url, {
      method: "GET",
      headers,
      redirect: "error",
      signal: controller.signal,
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      throw new Error(
        `Provider returned HTTP ${res.status}${errText ? `: ${errText.slice(0, 160)}` : ""}`
      );
    }

    const json = (await res.json()) as { data?: Array<{ id?: string }> };
    const list = Array.isArray(json?.data)
      ? json.data
          .map((item) => (typeof item?.id === "string" ? item.id.trim() : ""))
          .filter(Boolean)
      : [];

    return Array.from(new Set(list)).sort().slice(0, 150);
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Execute a structured JSON completion via an OpenAI-compatible /chat/completions endpoint.
 */
export async function callOpenAiCompatJson(opts: {
  baseUrl: string;
  apiKey: string;
  model: string;
  systemInstruction: string;
  userPrompt: string;
}): Promise<string> {
  const safeBase = await validateSafeExternalBaseUrl(opts.baseUrl);
  const url = buildEndpointUrl(safeBase, "/chat/completions");

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Accept: "application/json",
  };
  if (opts.apiKey.trim()) {
    headers.Authorization = `Bearer ${opts.apiKey.trim()}`;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 45000);

  try {
    const res = await fetch(url, {
      method: "POST",
      headers,
      redirect: "error",
      signal: controller.signal,
      body: JSON.stringify({
        model: opts.model,
        messages: [
          {
            role: "system",
            content: `${opts.systemInstruction}\n\nIMPORTANT: Return ONLY valid JSON without markdown fences or commentary.`,
          },
          {
            role: "user",
            content: opts.userPrompt,
          },
        ],
        response_format: { type: "json_object" },
      }),
    });

    if (!res.ok) {
      const errBody = await res.text().catch(() => "");
      throw new Error(
        `OpenAI-compatible API error (HTTP ${res.status}): ${errBody.slice(0, 240)}`
      );
    }

    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const raw = data?.choices?.[0]?.message?.content?.trim();
    if (!raw) {
      throw new Error("OpenAI-compatible provider returned an empty response.");
    }

    // Strip optional ```json ... ``` wrappers if a provider ignores response_format
    const cleaned = raw
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/\s*```$/i, "")
      .trim();

    return cleaned;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Execute a structured JSON completion via Google Gemini Interactions API.
 */
export async function callGeminiJson(opts: {
  model: string;
  systemInstruction: string;
  userPrompt: string;
  schema: Record<string, unknown>;
}): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured in the server environment.");
  }

  const allowedModel = GEMINI_MODELS.some((m) => m.id === opts.model)
    ? opts.model
    : "gemini-helium";

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: { "User-Agent": "aistudio-build" },
    },
  });

  const interaction = await ai.interactions.create({
    model: allowedModel,
    input: opts.userPrompt,
    system_instruction: opts.systemInstruction,
    generation_config:
      allowedModel === "gemini-helium" ? { thinking_level: "low" } : undefined,
    store: false,
    response_format: {
      type: "text",
      mime_type: "application/json",
      schema: opts.schema,
    },
  });

  const rawText = interaction.output_text?.trim();
  if (!rawText) {
    throw new Error("Empty response from Gemini model.");
  }
  return rawText;
}
