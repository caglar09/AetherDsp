export type Language = "tr" | "en";

export type StudioTab = "mixer" | "export" | "youtube" | "revenue" | "mcp" | "settings";

export type EngineCategory = "frequency" | "nature" | "mechanical";

export type EngineType =
  | "white"
  | "pink"
  | "brown"
  | "blue"
  | "violet"
  | "velvet"
  | "rain"
  | "thunder"
  | "wind"
  | "ocean"
  | "fireplace"
  | "fan"
  | "airplane"
  | "spaceship"
  | "heartbeat"
  | "hairdryer";

export interface SoundEngineMeta {
  type: EngineType;
  category: EngineCategory;
  nameTr: string;
  nameEn: string;
  descTr: string;
  descEn: string;
  defaultVolume: number;
  defaultLowpass: number;
  defaultHighpass: number;
  defaultModulation: number;
  ffmpegNoiseColor?: "white" | "pink" | "brown" | "blue" | "violet" | "velvet";
  colorAccent: string;
}

export interface SoundLayer {
  id: string;
  engineType: EngineType;
  volume: number; // 0 to 1
  pan: number; // -1 to 1
  lowpassHz: number; // 120 to 20000
  highpassHz: number; // 20 to 4000
  modulation: number; // 0 to 1 (LFO / stochastic intensity)
  muted: boolean;
  solo: boolean;
}

export interface SoundRecipe {
  id: string;
  name: string;
  nameEn?: string;
  category: string;
  durationSeconds: number; // 60 to 43200 (1m - 12h)
  fadeInSec: number;
  fadeOutSec: number;
  crossfadeSec: number;
  seed: number;
  masterVolume: number;
  layers: SoundLayer[];
  createdAt: string;
  isBuiltIn?: boolean;
  defaultBackdropId?: string;
}

export interface BackdropPreset {
  id: string;
  nameTr: string;
  nameEn: string;
  imageUrl?: string;
  gradientCss: string;
  accentHex: string;
}

export interface CoverConfig {
  backdropId: string;
  customImageUrl: string | null;
  title: string;
  subtitle: string;
  showDuration: boolean;
  showWaveform: boolean;
  scrimOpacity: number; // 0.15 to 0.85
  textAlign: "left" | "center";
}

export interface SeoChapter {
  timestamp: string;
  label: string;
}

export type AiProviderKind = "gemini" | "openai_compatible";

export interface OpenAiCompatPreset {
  id: string;
  label: string;
  baseUrl: string;
  suggestedModels: string[];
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

export interface AiSettingsPayload {
  defaultProvider: AiProviderKind;
  defaultGeminiModel: string;
  defaultOpenAiProfileId: string | null;
  geminiConfigured: boolean;
  geminiModels: Array<{ id: string; label: string }>;
  presets: OpenAiCompatPreset[];
  profiles: PublicOpenAiProfile[];
}

export interface SeoPackage {
  titles: string[];
  description: string;
  chapters: SeoChapter[];
  tags: string[];
  differentiationTips: string[];
  audioPrompts: string[];
  thumbnailPrompt: string;
  _meta?: {
    provider: AiProviderKind;
    providerLabel: string;
    model: string;
  };
}
