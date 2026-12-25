# AetherDSP Studio

> **Dil / Language:** [English](./README.md) · **Türkçe**

**Prosedürel Beyaz Gürültü, Çok Katmanlı Ortam Sesi İş İstasyonu, YouTube İçerik Stüdyosu & Dahili MCP Sunucusu**

AetherDSP Studio; uyku, derin odaklanma, bebek uyutma ve YouTube *faceless ambience* içerikleri için tamamen **prosedürel (örnek/sample gerektirmeyen) DSP ses sentezi**, **1 dk – 12 saat** üretim hattı, **16:9 YouTube kapak stüdyosu**, **çoklu yapay zekâ destekli SEO üreticisi** (Google Gemini + OpenAI-Compatible / Ollama / LM Studio) ve yapay zekâ ajanlarının doğrudan ses üretebildiği dahili bir **Model Context Protocol (MCP)** sunucusunu tek çatı altında birleştiren açık kaynaklı bir web stüdyosudur.

---

## Öne Çıkan Özellikler

### 1. Prosedürel Çok Katmanlı DSP Ses Mikseri (16 Motor)
Tarayıcı içinde gerçek zamanlı Web Audio API ile sentezlenir; telifsizdir ve harici ses paketi gerektirmez:

| Kategori | Ses Motorları |
| :--- | :--- |
| **Frekans / Renkli Gürültü** | White Noise, Pink Noise, Brown Noise, Blue Noise, Violet Noise, Velvet Noise |
| **Doğa Sesleri** | Rain (Yağmur), Thunder (Gök Gürültüsü), Wind (Rüzgâr), Ocean Waves (Okyanus) |
| **Ortam (Ambience)** | Fireplace (Şömine), Spaceship Cabin (Uzay Gemisi) |
| **Mekanik & Bebek Uyutma** | Box Fan (Vantilatör), Airplane Cabin (Uçak Kabini), Hair Dryer (Saç Kurutma Makinesi), Womb & Heartbeat (Anne Karnı & Kalp Atışı) |

- Her katman için bağımsız **Ses Seviyesi (Gain)**, **Stereo Pan**, **High-Pass / Low-Pass Filtre (HPF / LPF)**, **LFO Modülasyon**, **Solo / Mute** kontrolü.
- Canlı **FFT Frekans Spektrumu ve Osiloskop** monitörü.
- Hazır stüdyo şablonları, **1 dk – 12 saat** özel süre, canlı uyku zamanlayıcısı ve **TR / EN** arayüz dili.
- Tarayıcıda yerel reçete kaydı (`localStorage`) ve **JSON içe / dışa aktarım**.

### 2. Dışa Aktarım & 1–12 Saat FFmpeg Üretim Hattı
- **48 kHz Stereo WAV Master Dışa Aktarım** (tarayıcıda sıfırdan sentezlenir, kurulum gerektirmez).
- **1–12 Saat Otomatik FFmpeg Komut Üreticisi**: Seamless crossfade loop döngüsü ile tek komutluk **MP3**, **WAV** ve **1080p MP4 (YouTube video)** komutları oluşturur.

### 3. YouTube Kapak Stüdyosu, AI SEO & Gelir Hesaplayıcı
- **16:9 Canvas Kapak Tasarımcısı**: Dahili stüdyo arka planları, özel görsel yükleme, tipografi ve tek tıkla PNG indirme.
- **Çok Sağlayıcılı AI YouTube SEO & Prompt Stüdyosu**:
  - **Google Gemini** (`GEMINI_API_KEY` sunucuda tanımlandığında otomatik).
  - **OpenAI-Compatible API'ler**: **Ollama**, **LM Studio**, OpenAI, OpenRouter, Groq, DeepSeek, Together AI, Mistral veya özel `http://` / `https://` uç noktaları.
  - Sağlayıcı profilleri `.env` düzenlemeye gerek kalmadan doğrudan **AI Ayarları** ekranından eklenir; `/v1/models` üzerinden canlı model listesi çekme ve bağlantı testi desteklenir.
- **RPM & 4.000 Saat Gelir Hesaplayıcı**: Ortalama izlenme süresi, aylık izlenme ve RPM senaryoları için etkileşimli tablo.

### 4. Dahili MCP Sunucusu (`POST /mcp`)
AetherDSP Studio, aynı sunucu üzerinden **Stateless Streamable HTTP (JSON-RPC 2.0)** tabanlı bir MCP sunucusu sunar. Claude Desktop, Cursor, Windsurf veya özel AI ajanları doğrudan prosedürel ses dosyası üretebilir:

| MCP Aracı | Açıklama |
| :--- | :--- |
| `list_sound_engines` | Tüm 16 prosedürel ses motorunu ve hazır reçeteleri listeler |
| `design_soundscape_recipe` | Amaç ve atmosfere göre katmanlı reçete şeması üretir |
| `generate_ambient_audio` | Sunucu tarafında gerçek 48 kHz / 44.1 kHz Stereo WAV sentezler ve indirme bağlantısı döner |
| `generate_ffmpeg_pipeline` | 1 dk – 12 saat arası YouTube MP3/MP4 üretimi için FFmpeg komutu üretir |
| `list_generated_renders` | MCP üzerinden üretilmiş aktif ses kayıtlarını listeler |

---

## Teknoloji Yığını

- **Frontend:** React 19, TypeScript, Tailwind CSS v4, Vite, Lucide Icons, Web Audio API, HTML5 Canvas
- **Backend:** Node.js 22+, Express, `@modelcontextprotocol/sdk`, `@google/genai`, `zod`
- **Dağıtım:** Çok aşamalı `Dockerfile` (non-root `node:22-alpine`), `docker-compose.yml`, Coolify hazır sağlık kontrolü (`/api/health`)

---

## Hızlı Başlangıç (Yerel Kurulum)

### Gereksinimler
- **Node.js 22+** (üretimde yerel TypeScript yürütmesi için 22.18+ önerilir)

### 1. Kurulum ve Çalıştırma
```bash
git clone <repo-url>
cd <repo-klasoru>
npm install
cp .env.example .env
npm run dev
```

Uygulama varsayılan olarak **`http://localhost:3000`** adresinde açılır:
- **Stüdyo Arayüzü:** `http://localhost:3000`
- **Sağlık Kontrolü:** `http://localhost:3000/api/health`
- **MCP Ucu:** `http://localhost:3000/mcp`

### 2. Üretim Derlemesi
```bash
npm run build
NODE_ENV=production npm start
```

---

## Ortam Değişkenleri (`.env.example`)

Tüm değişkenler **isteğe bağlıdır**; sadece kullandığınız özellikleri açmak için tanımlayabilirsiniz:

| Değişken | Varsayılan | Açıklama |
| :--- | :--- | :--- |
| `PORT` | `3000` | Sunucunun dinleyeceği HTTP portu |
| `APP_URL` | *(otomatik)* | Uygulamanın dış erişim adresi (örn. `https://studio.alanadiniz.com`) — MCP ses indirme linkleri için |
| `GEMINI_API_KEY` | *(boş)* | Yalnızca **Google Gemini** sağlayıcısını kullanmak istiyorsanız gereklidir |
| `MCP_API_KEY` | *(boş)* | Doluysa `POST /mcp` ucu `Authorization: Bearer <MCP_API_KEY>` doğrulaması ister |

> **Not:** OpenAI-Compatible sağlayıcılar (Ollama, LM Studio, OpenRouter, Groq vb.) ortam değişkenine bağlı değildir; doğrudan uygulamadaki **AI Ayarları** ekranından eklenir.

---

## Docker & Coolify ile Dağıtım

### Coolify (Önerilen: Dockerfile)
1. Reponuzu Coolify içinde **New Resource → Git Repository** olarak ekleyin.
2. **Build Pack** olarak **Dockerfile** (veya **Docker Compose**) seçin.
3. **Ports Exposes** değerini `3000` bırakın ve alan adınızı tanımlayın.
4. Gerekliyse `APP_URL`, `GEMINI_API_KEY` ve `MCP_API_KEY` ortam değişkenlerini ekleyin.
5. **Deploy** butonuna basın. Coolify dahili `/api/health` sağlık kontrolüyle kesintisiz yayınlar.

> **Docker içinden yerel Ollama / LM Studio erişimi:** Konteyner içinden ana makinedeki servise bağlanmak için **AI Ayarları** ekranında `http://host.docker.internal:11434/v1` (Ollama) veya `http://host.docker.internal:1234/v1` (LM Studio) kullanabilirsiniz.

### Lokal Docker ile Çalıştırma
```bash
docker build -t aetherdsp-studio .
docker run --rm -p 3000:3000 \
  --add-host=host.docker.internal:host-gateway \
  -e APP_URL=http://localhost:3000 \
  aetherdsp-studio
```

Daha fazla Coolify detayı için [`DEPLOY_COOLIFY.md`](./DEPLOY_COOLIFY.md) dosyasına göz atabilirsiniz.

---

## MCP İstemci Bağlantı Örneği

Cursor, Claude veya Streamable HTTP destekleyen MCP istemcilerinize şu yapılandırmayı ekleyebilirsiniz:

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
*(Sunucuda `MCP_API_KEY` tanımlı değilse `headers` bölümünü kaldırabilirsiniz.)*

---

## Güvenlik ve Herkese Açık Yayın Notları

- **Tarayıcıya Özel Sağlayıcı ve Anahtar İzolasyonu:** **AI Ayarları** ekranından eklenen tüm OpenAI-Compatible sağlayıcı bilgileri ve API anahtarları (Ollama, LM Studio, OpenAI, OpenRouter, Gemini OpenAI-Compat, Groq, DeepSeek vb.) yalnızca kullanıcının kendi tarayıcısında (`localStorage`) saklanır. Sunucu belleğinde tutulmaz, başka ziyaretçilerle paylaşılmaz ve sunucu yeniden başlasa veya Coolify'da yeniden deploy edilse bile silinmez.
- **Durumsuz (Stateless) Sunucu Vekili:** Arka uç rotaları (`/api/seo/generate`, `/api/ai/profiles/fetch-models`, `/api/ai/profiles/test`) yalnızca CORS engelini aşmak için gelen isteği anlık olarak ilgili sağlayıcıya iletir; ziyaretçi anahtarlarını bellekte tutmaz, paylaşmaz veya loglamaz.
- **Temiz Repo & İsteğe Bağlı Sunucu Ortamı:** `.env*` dosyaları `.gitignore` ve `.dockerignore` ile hariç tutulur. `GEMINI_API_KEY` yalnızca ziyaretçiden anahtar istemeden yerleşik Google Gemini sunmak isterseniz gereklidir.
- **Herkese Açık Sunucuda Yayınlama (Coolify / VPS):** Yerel Ollama ve LM Studio entegrasyonu için `http://` ve yerel ağ hedefleri desteklenmektedir (bulut meta veri adresleri engellidir). Uygulamayı internete açık bir alan adında yayınlayacaksanız:
  1. `MCP_API_KEY` ortam değişkenini güçlü bir anahtarla tanımlayın.
  2. Coolify / ters vekil (Traefik, Caddy, Cloudflare Access, Basic Auth vb.) katmanında erişim koruması etkinleştirin.

---

## Proje Yapısı

```text
├── server.ts                 # Express sunucusu, REST API ve /mcp Streamable HTTP ucu
├── server/
│   ├── aiProviders.ts        # Gemini + OpenAI-Compatible sağlayıcı yöneticisi
│   ├── mcpServer.ts          # MCP araç ve kaynak tanımları
│   └── proceduralAudio.ts    # Sunucu tarafı 48 kHz prosedürel WAV sentez motoru
├── src/
│   ├── audio/                # Web Audio DSP motoru, WAV dışa aktarıcı, FFmpeg üretici
│   ├── components/           # Mikser, Dışa Aktarım, YouTube SEO, Gelir, MCP, Ayarlar
│   └── data/                 # 16 motor tanımı, şablonlar ve TR/EN dil sözlüğü
├── Dockerfile                # Çok aşamalı non-root Node 22 Alpine üretim imajı
├── docker-compose.yml        # Coolify uyumlu Compose dosyası
├── DEPLOY_COOLIFY.md         # Coolify & Docker dağıtım rehberi
└── README.md                 # İngilizce dokümantasyon (English README)
```
