# AetherDSP Studio

> **Language / Dil:** **English** · [Türkçe](./README.tr.md)

**Procedural White Noise, Multi-Layer Ambient Sound Workstation, YouTube Creator Studio & Built-in MCP Server**

AetherDSP Studio is an open-source web audio workstation designed for sleep, deep focus, baby soothing, and YouTube *faceless ambience* workflows. It combines **100% procedural (sample-free) DSP sound synthesis**, a **1m – 12h rendering pipeline**, a **16:9 YouTube cover designer**, a **multi-provider AI YouTube SEO generator** (Google Gemini + OpenAI-Compatible / Ollama / LM Studio), and a built-in **Model Context Protocol (MCP)** server so AI agents can synthesize audio directly.

---

## Key Features

### 1. Procedural Multi-Layer DSP Sound Mixer (16 Engines)
Synthesized in real time inside the browser via the Web Audio API — royalty-free with zero external audio packs required:

| Category | Sound Engines |
| :--- | :--- |
| **Frequency / Colored Noise** | White Noise, Pink Noise, Brown Noise, Blue Noise, Violet Noise, Velvet Noise |
| **Nature Sounds** | Rain, Thunder, Wind, Ocean Waves |
| **Ambience** | Fireplace, Spaceship Cabin |
| **Mechanical & Baby Sleep** | Box Fan, Airplane Cabin, Hair Dryer, Womb & Heartbeat |

- Per-layer **Gain (Volume)**, **Stereo Pan**, **High-Pass / Low-Pass Filters (HPF / LPF)**, **LFO Modulation**, and **Solo / Mute** controls.
- Real-time **FFT Frequency Spectrum & Oscilloscope** monitor.
- Curated studio presets, custom **1 min – 12 hour** duration selector, and live sleep timer.
- Local recipe library (`localStorage`) with **JSON import / export** and **TR / EN** interface switching.

### 2. Audio Export & 1–12 Hour FFmpeg Pipeline
- **48 kHz Stereo WAV Master Export** rendered directly in the browser with no external setup.
- **Automated 1–12 Hour FFmpeg Script Builder**: Generates one-command seamless crossfade loop pipelines for **MP3**, **WAV**, and **1080p YouTube MP4** videos.

### 3. YouTube Cover Studio, Multi-Provider AI SEO & Revenue Calculator
- **16:9 Canvas Cover Studio**: Built-in studio backdrops, custom image upload, typography controls, and one-click PNG export.
- **Multi-Provider AI YouTube SEO & Prompt Studio**:
  - **Google Gemini** (automatically enabled when `GEMINI_API_KEY` is configured on the server).
  - **OpenAI-Compatible APIs**: **Ollama**, **LM Studio**, OpenAI, OpenRouter, Groq, DeepSeek, Together AI, Mistral, or any custom `http://` / `https://` endpoint.
  - Manage providers directly from the **AI Settings** screen without editing `.env` files — including live `/v1/models` discovery and connection testing.
- **RPM & 4,000 Watch-Hours Calculator**: Interactive monetization estimator for average view duration, monthly views, and RPM scenarios.

### 4. Built-in MCP Server (`POST /mcp`)
AetherDSP Studio serves a **Stateless Streamable HTTP (JSON-RPC 2.0)** MCP server alongside the web app. Claude Desktop, Cursor, Windsurf, or custom AI agents can programmatically design and render procedural audio:

| MCP Tool | Description |
| :--- | :--- |
| `list_sound_engines` | Lists all 16 procedural DSP sound engines and studio presets |
| `design_soundscape_recipe` | Generates a structured multi-layer soundscape recipe for a given goal/mood |
| `generate_ambient_audio` | Synthesizes a real 48 kHz / 44.1 kHz Stereo WAV on the server and returns a download URL |
| `generate_ffmpeg_pipeline` | Builds a 1m – 12h FFmpeg loop command for MP3 / WAV / 1080p MP4 publishing |
| `list_generated_renders` | Lists active server-rendered audio clips created via MCP |

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Tailwind CSS v4, Vite, Lucide Icons, Web Audio API, HTML5 Canvas
- **Backend:** Node.js 22+, Express, `@modelcontextprotocol/sdk`, `@google/genai`, `zod`
- **Deployment:** Multi-stage `Dockerfile` (non-root `node:22-alpine`), `docker-compose.yml`, Coolify-ready health check (`/api/health`)

---

## Quick Start (Local Development)

### Prerequisites
- **Node.js 22+** (22.18+ recommended for native TypeScript execution in production)

### 1. Install & Run
```bash
git clone <repo-url>
cd <repo-folder>
npm install
cp .env.example .env
npm run dev
```

The server starts on **`http://localhost:3000`** by default:
- **Studio UI:** `http://localhost:3000`
- **Health Check:** `http://localhost:3000/api/health`
- **MCP Endpoint:** `http://localhost:3000/mcp`

### 2. Production Build
```bash
npm run build
NODE_ENV=production npm start
```

---

## Environment Variables (`.env.example`)

All variables are **optional** — configure only the capabilities you need:

| Variable | Default | Description |
| :--- | :--- | :--- |
| `PORT` | `3000` | HTTP port the server listens on |
| `APP_URL` | *(auto)* | Public URL of your deployment (e.g. `https://studio.example.com`) so MCP audio links resolve to your domain |
| `GEMINI_API_KEY` | *(empty)* | Required only if you use **Google Gemini** in YouTube SEO Studio |
| `MCP_API_KEY` | *(empty)* | When set, `POST /mcp` requires `Authorization: Bearer <MCP_API_KEY>` |

> **Note:** OpenAI-Compatible providers (Ollama, LM Studio, OpenRouter, Groq, etc.) do not require `.env` configuration — add and switch them directly from the **AI Settings** screen.

---

## Docker & Coolify Deployment

### Coolify (Recommended: Dockerfile)
1. Add your repository in Coolify under **New Resource → Git Repository**.
2. Choose **Dockerfile** (or **Docker Compose**) as the **Build Pack**.
3. Keep **Ports Exposes** set to `3000` and assign your domain.
4. Optionally configure `APP_URL`, `GEMINI_API_KEY`, and `MCP_API_KEY` in Environment Variables.
5. Click **Deploy**. Coolify automatically uses `/api/health` for zero-downtime rollouts.

> **Connecting to host Ollama / LM Studio from Docker:** Inside **AI Settings**, use `http://host.docker.internal:11434/v1` (Ollama) or `http://host.docker.internal:1234/v1` (LM Studio) instead of `localhost`.

### Run Locally with Docker
```bash
docker build -t aetherdsp-studio .
docker run --rm -p 3000:3000 \
  --add-host=host.docker.internal:host-gateway \
  -e APP_URL=http://localhost:3000 \
  aetherdsp-studio
```

See [`DEPLOY_COOLIFY.md`](./DEPLOY_COOLIFY.md) for additional Coolify deployment notes.

---

## MCP Client Configuration Example

Add the following server entry to Cursor, Claude, or any Streamable HTTP MCP client:

```json
{
  "mcpServers": {
    "aetherdsp-studio": {
      "url": "http://localhost:3000/mcp",
      "headers": {
        "Authorization": "Bearer YOUR_MCP_API_KEY"
      }
    }
  }
}
```
*(Omit `headers` if `MCP_API_KEY` is not set on the server.)*

---

## Security & Public Deployment Notes

- **Per-Browser Provider & Key Isolation:** All OpenAI-Compatible provider configs and API keys entered in **AI Settings** (Ollama, LM Studio, OpenAI, OpenRouter, Gemini OpenAI-Compat, Groq, DeepSeek, etc.) are stored strictly in your own browser's `localStorage`. They are **never** stored in shared server memory, never visible to other visitors, and persist across server restarts and Coolify redeploys.
- **Stateless Server Proxy:** Backend routes (`/api/seo/generate`, `/api/ai/profiles/fetch-models`, `/api/ai/profiles/test`) only forward the calling browser's request ephemerally to avoid CORS restrictions—they never retain, share, or log visitor API keys.
- **Clean Repo & Optional Server Env:** `.env*` files are excluded via `.gitignore` and `.dockerignore`. Optional server-side `GEMINI_API_KEY` is only needed if you want to offer built-in Google Gemini without visitor keys.
- **Exposing Publicly (Coolify / VPS):** Because local `http://` and LAN endpoints are enabled for Ollama and LM Studio workflows (while cloud metadata addresses remain blocked), if you deploy this app on a public internet domain you should:
  1. Set a strong `MCP_API_KEY` environment variable.
  2. Put access control (Coolify Basic Auth, Traefik/Caddy middleware, Cloudflare Access, etc.) in front of the application.

---

## Project Structure

```text
├── server.ts                 # Express server, REST APIs, and /mcp Streamable HTTP endpoint
├── server/
│   ├── aiProviders.ts        # Gemini + OpenAI-Compatible provider manager
│   ├── mcpServer.ts          # MCP tool and resource definitions
│   └── proceduralAudio.ts    # Server-side 48 kHz procedural WAV synthesis engine
├── src/
│   ├── audio/                # Web Audio DSP engine, WAV exporter, FFmpeg pipeline builder
│   ├── components/           # Mixer, Export, YouTube Studio, Revenue, MCP, Settings views
│   └── data/                 # 16 engine specs, presets, and TR/EN translations
├── Dockerfile                # Multi-stage non-root Node 22 Alpine production image
├── docker-compose.yml        # Coolify-compatible Compose definition
├── DEPLOY_COOLIFY.md         # Coolify & Docker deployment guide
└── README.tr.md              # Turkish documentation (Türkçe README)
```
