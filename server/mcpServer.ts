import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import {
  buildServerFfmpegCommand,
  ENGINE_TYPES,
  mcpRenderStore,
  renderProceduralMixServer,
  SERVER_ENGINE_MAP,
  SERVER_PRESETS,
  SERVER_SOUND_ENGINES,
  slugifyServerFileName,
  type ServerSoundLayer,
} from "./proceduralAudio.ts";

export interface McpToolSummary {
  name: string;
  description: string;
  parameters: string[];
}

export const MCP_TOOL_CATALOG: McpToolSummary[] = [
  {
    name: "list_sound_engines",
    description:
      "Lists all 16 procedural sound synthesis engines (frequency noise, nature ambience, mechanical/baby sleep) with default filter and volume ranges.",
    parameters: ["category?"],
  },
  {
    name: "list_presets",
    description:
      "Returns the 6 built-in studio ambience presets (Rainy Forest Cabin, Deep Focus Brown Noise, Cozy Fireplace, Spaceship Quarters, Baby Sleep, Midnight Ocean).",
    parameters: [],
  },
  {
    name: "generate_audio",
    description:
      "Synthesizes a real 48kHz 16-bit Stereo WAV procedural audio file from a preset or custom multi-layer recipe, publishes it to the live studio feed, returns its download URL, optional base64 WAV audio block, and a 1m–12h FFmpeg render pipeline.",
    parameters: [
      "name?",
      "presetId?",
      "layers?",
      "renderSeconds?",
      "targetDurationSeconds?",
      "seed?",
      "masterVolume?",
      "includeBase64Audio?",
    ],
  },
  {
    name: "build_ffmpeg_pipeline",
    description:
      "Generates an exact 1m–12h FFmpeg command (MP3, WAV, or 1080p MP4 with cover artwork) for a previously generated render ID or custom filename.",
    parameters: [
      "renderId?",
      "targetDurationSeconds",
      "format?",
      "bitrateKbps?",
      "includeCover?",
    ],
  },
  {
    name: "list_generated_audio",
    description:
      "Lists recently generated procedural WAV renders currently hosted by this AetherDSP Studio server along with their download URLs and recipes.",
    parameters: [],
  },
];

const LayerInputSchema = z.object({
  engineType: z
    .enum(ENGINE_TYPES)
    .describe("Procedural engine type (e.g. rain, brown, pink, white, thunder, wind, ocean, fireplace, spaceship, fan, heartbeat)."),
  volume: z
    .number()
    .min(0)
    .max(1)
    .optional()
    .describe("Layer mix level from 0.0 to 1.0."),
  pan: z
    .number()
    .min(-1)
    .max(1)
    .optional()
    .describe("Stereo pan from -1.0 (left) to 1.0 (right). Default 0."),
  lowpassHz: z
    .number()
    .min(160)
    .max(18000)
    .optional()
    .describe("Low-pass filter cutoff in Hz (160–18000)."),
  highpassHz: z
    .number()
    .min(20)
    .max(2500)
    .optional()
    .describe("High-pass filter cutoff in Hz (20–2500)."),
  modulation: z
    .number()
    .min(0)
    .max(1)
    .optional()
    .describe("Organic drift / stochastic event intensity from 0.0 to 1.0."),
});

export function createAetherMcpServer(baseUrl: string): McpServer {
  const server = new McpServer({
    name: "aetherdsp-studio",
    version: "1.0.0",
  });

  // Resource: Full procedural sound engine catalog
  server.resource(
    "sound-engines-catalog",
    "aetherdsp://catalog/engines",
    {
      description: "Catalog of all 16 procedural DSP sound synthesis engines available in AetherDSP Studio.",
      mimeType: "application/json",
    },
    async (uri) => ({
      contents: [
        {
          uri: uri.href,
          mimeType: "application/json",
          text: JSON.stringify(
            {
              engines: SERVER_SOUND_ENGINES,
              presets: SERVER_PRESETS.map((p) => ({
                id: p.id,
                name: p.name,
                targetDurationSeconds: p.targetDurationSeconds,
                layerCount: p.layers.length,
              })),
            },
            null,
            2
          ),
        },
      ],
    })
  );

  // Tool 1: list_sound_engines
  server.tool(
    "list_sound_engines",
    "List available procedural sound engines (white/pink/brown/blue/violet/velvet noise, rain, thunder, wind, ocean, fireplace, fan, airplane, spaceship, heartbeat, hairdryer).",
    {
      category: z
        .enum(["frequency", "nature", "mechanical"])
        .optional()
        .describe("Optional filter by category."),
    },
    async ({ category }) => {
      const list = category
        ? SERVER_SOUND_ENGINES.filter((e) => e.category === category)
        : SERVER_SOUND_ENGINES;
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({ count: list.length, engines: list }, null, 2),
          },
        ],
      };
    }
  );

  // Tool 2: list_presets
  server.tool(
    "list_presets",
    "List built-in multi-layer studio ambience presets that can be passed directly to generate_audio via presetId.",
    {},
    async () => {
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({ presets: SERVER_PRESETS }, null, 2),
          },
        ],
      };
    }
  );

  // Tool 3: generate_audio
  server.tool(
    "generate_audio",
    "Synthesize a real 48kHz 16-bit Stereo WAV procedural soundscape from a preset or custom multi-layer recipe. Returns a downloadable WAV URL, appears immediately in the AetherDSP Studio web UI, and generates a 1m–12h FFmpeg render pipeline.",
    {
      name: z
        .string()
        .min(1)
        .max(100)
        .optional()
        .describe("Title for the generated soundscape (e.g. 'Deep Space Sleep Cabin')."),
      presetId: z
        .string()
        .optional()
        .describe("Optional built-in preset ID (e.g. 'rainy-forest', 'deep-brown-focus', 'cozy-fireplace', 'spaceship-quarters', 'baby-sleep', 'night-ocean')."),
      layers: z
        .array(LayerInputSchema)
        .min(1)
        .max(8)
        .optional()
        .describe("Custom multi-layer procedural audio mix (overrides preset layers if provided)."),
      renderSeconds: z
        .number()
        .min(2)
        .max(120)
        .optional()
        .describe("Direct WAV master loop length to synthesize in seconds (2–120s, default 20s)."),
      targetDurationSeconds: z
        .number()
        .min(60)
        .max(43200)
        .optional()
        .describe("Target long-form YouTube/sleep duration in seconds (60s to 43200s / 12 hours, default 36000s / 10h)."),
      fadeInSec: z.number().min(0).max(15).optional().describe("Fade-in duration in seconds (0–15)."),
      fadeOutSec: z.number().min(0).max(30).optional().describe("Fade-out duration in seconds (0–30)."),
      crossfadeSec: z.number().min(0).max(10).optional().describe("Seamless equal-power loop crossfade in seconds (0–10)."),
      seed: z.number().int().min(1).max(999999).optional().describe("Deterministic random seed for reproducible audio."),
      masterVolume: z.number().min(0.1).max(1).optional().describe("Master output gain (0.1–1.0)."),
      includeBase64Audio: z
        .boolean()
        .optional()
        .describe("If true and renderSeconds <= 15, includes an MCP native audio/wav base64 content block in the response."),
    },
    async (args) => {
      const preset = args.presetId
        ? SERVER_PRESETS.find((p) => p.id === args.presetId)
        : undefined;

      if (args.presetId && !preset && !args.layers) {
        return {
          isError: true,
          content: [
            {
              type: "text",
              text: `Unknown presetId "${args.presetId}". Available presets: ${SERVER_PRESETS.map((p) => p.id).join(", ")}`,
            },
          ],
        };
      }

      const resolvedLayers: ServerSoundLayer[] = args.layers
        ? args.layers.map((l, idx) => {
            const meta = SERVER_ENGINE_MAP[l.engineType];
            return {
              id: `mcp-layer-${idx}-${l.engineType}`,
              engineType: l.engineType,
              volume: l.volume ?? meta.defaultVolume,
              pan: l.pan ?? 0,
              lowpassHz: l.lowpassHz ?? meta.defaultLowpassHz,
              highpassHz: l.highpassHz ?? meta.defaultHighpassHz,
              modulation: l.modulation ?? meta.defaultModulation,
              muted: false,
              solo: false,
            };
          })
        : preset
          ? preset.layers.map((l) => ({ ...l }))
          : SERVER_PRESETS[0].layers.map((l) => ({ ...l }));

      const seed =
        args.seed ?? Math.floor(10000 + Math.random() * 89999);
      const renderSeconds = args.renderSeconds ?? 20;
      const targetDurationSeconds =
        args.targetDurationSeconds ?? preset?.targetDurationSeconds ?? 36000;
      const name =
        args.name?.trim() ||
        preset?.name ||
        `AI Procedural Mix #${seed}`;

      const record = renderProceduralMixServer({
        name,
        layers: resolvedLayers,
        renderSeconds,
        targetDurationSeconds,
        fadeInSec: args.fadeInSec ?? preset?.fadeInSec ?? 4,
        fadeOutSec: args.fadeOutSec ?? preset?.fadeOutSec ?? 8,
        crossfadeSec: args.crossfadeSec ?? preset?.crossfadeSec ?? 3,
        seed,
        masterVolume: args.masterVolume ?? preset?.masterVolume ?? 0.82,
        source: "mcp",
      });

      mcpRenderStore.add(record);
      console.log(
        `[/mcp] Saved recipe "${record.name}" (${record.id}, ${record.layers.length} layers, ${record.renderSeconds}s, seed #${record.seed})`
      );

      const cleanBase = baseUrl.replace(/\/+$/, "");
      const downloadUrl = `${cleanBase}/api/mcp/renders/${record.id}`;

      const summaryPayload = {
        id: record.id,
        name: record.name,
        fileName: record.fileName,
        downloadUrl,
        sampleRate: record.sampleRate,
        channels: 2,
        bitDepth: 16,
        renderSeconds: record.renderSeconds,
        targetDurationSeconds: record.targetDurationSeconds,
        sizeBytes: record.sizeBytes,
        seed: record.seed,
        layers: record.layers,
        ffmpegCommand: record.ffmpegCommand,
        note: "This audio file is now live in the AetherDSP Studio web interface under the MCP tab and can be downloaded or loaded directly into the real-time mixer.",
      };

      const content: Array<
        | { type: "text"; text: string }
        | { type: "audio"; data: string; mimeType: string }
      > = [
        {
          type: "text",
          text: JSON.stringify(summaryPayload, null, 2),
        },
      ];

      if (args.includeBase64Audio && record.renderSeconds <= 15) {
        content.push({
          type: "audio",
          data: record.wavBuffer.toString("base64"),
          mimeType: "audio/wav",
        });
      }

      return { content };
    }
  );

  // Tool 4: build_ffmpeg_pipeline
  server.tool(
    "build_ffmpeg_pipeline",
    "Build a 1m–12h FFmpeg render command (MP3, WAV, or 1080p MP4 with cover artwork) from a generated render ID or custom filename.",
    {
      renderId: z.string().optional().describe("Existing render ID returned by generate_audio."),
      masterFileName: z.string().max(120).optional().describe("Master WAV filename if renderId is omitted."),
      targetDurationSeconds: z
        .number()
        .min(60)
        .max(43200)
        .describe("Target output duration in seconds (60 to 43200 / 12 hours)."),
      format: z.enum(["mp3", "wav", "mp4"]).optional().describe("Target output format (default mp4)."),
      bitrateKbps: z.enum(["192", "256", "320"]).optional().describe("Audio bitrate in kbps (default 192)."),
      fadeInSec: z.number().min(0).max(15).optional(),
      fadeOutSec: z.number().min(0).max(30).optional(),
      includeCover: z.boolean().optional().describe("Include cover.png for 1080p MP4 output (default true)."),
    },
    async (args) => {
      const existing = args.renderId ? mcpRenderStore.get(args.renderId) : undefined;
      if (args.renderId && !existing) {
        return {
          isError: true,
          content: [
            {
              type: "text",
              text: `Render ID "${args.renderId}" was not found in the active render store.`,
            },
          ],
        };
      }

      const masterFile =
        existing?.fileName ||
        (args.masterFileName ? `${slugifyServerFileName(args.masterFileName)}.wav` : "master-loop.wav");
      const baseName = existing
        ? slugifyServerFileName(existing.name)
        : slugifyServerFileName(masterFile.replace(/\.wav$/i, ""));

      const command = buildServerFfmpegCommand({
        masterFileName: masterFile,
        outputBaseName: baseName,
        targetDurationSeconds: args.targetDurationSeconds,
        fadeInSec: args.fadeInSec ?? existing?.fadeInSec ?? 4,
        fadeOutSec: args.fadeOutSec ?? existing?.fadeOutSec ?? 8,
        format: args.format ?? "mp4",
        bitrateKbps: Number(args.bitrateKbps ?? "192"),
        includeCover: args.includeCover ?? true,
      });

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              {
                masterFileName: masterFile,
                targetDurationSeconds: args.targetDurationSeconds,
                format: args.format ?? "mp4",
                command,
              },
              null,
              2
            ),
          },
        ],
      };
    }
  );

  // Tool 5: list_generated_audio
  server.tool(
    "list_generated_audio",
    "List recently generated procedural WAV renders currently available on this server.",
    {},
    async () => {
      const cleanBase = baseUrl.replace(/\/+$/, "");
      const renders = mcpRenderStore.listMetadata().map((item) => ({
        ...item,
        downloadUrl: `${cleanBase}/api/mcp/renders/${item.id}`,
      }));
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({ count: renders.length, renders }, null, 2),
          },
        ],
      };
    }
  );

  return server;
}
