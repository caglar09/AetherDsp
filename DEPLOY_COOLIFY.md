# Coolify & Docker Deployment Guide (AetherDSP Studio + MCP)

## 1. Coolify Üzerinde Deploy (Önerilen: Dockerfile)

1. Projeyi GitHub/GitLab/Gitea reponuza gönderin.
2. Coolify panelinde **Projects → + Add Resource → Public / Private Repository** seçin.
3. **Build Pack** olarak **Dockerfile** seçin (Coolify kök dizindeki `/Dockerfile` dosyasını otomatik algılar).
4. **Network / Ports Exposes** değerini `3000` olarak bırakın ve domain adresinizi tanımlayın (örn. `https://studio.alanadiniz.com`).
5. **Environment Variables** bölümünde isteğe bağlı değişkenleri ekleyin:
   - `APP_URL`: Uygulamanızın tam adresi (örn. `https://studio.alanadiniz.com`) — MCP ses indirme linklerinin doğru domain ile üretilmesi için önerilir.
   - `GEMINI_API_KEY`: Yalnızca Gemini sağlayıcısını kullanmak istiyorsanız ekleyin.
   - `MCP_API_KEY`: `/mcp` ucunu dışarıdan sadece Bearer token ile korumak istiyorsanız güçlü bir anahtar girin.
6. **Deploy** butonuna basın. Coolify dahili `/api/health` sağlık kontrolü ile kesintisiz geçiş yapar.

> **Alternatif (Docker Compose):** Coolify'da Build Pack olarak **Docker Compose** seçerseniz kök dizindeki `docker-compose.yml` doğrudan kullanılır (`expose: 3000`, `host.docker.internal` destekli).

---

## 2. Docker İçinden Sunucudaki Ollama / LM Studio'ya Bağlanma

AetherDSP konteyner içinde çalışırken aynı sunucudaki yerel Ollama veya LM Studio servisine ulaşmak için **AI Ayarları** ekranında `localhost` yerine:
- Ollama: `http://host.docker.internal:11434/v1`
- LM Studio: `http://host.docker.internal:1234/v1`
adreslerini (veya sunucunun LAN IP'sini) kullanabilirsiniz.

---

## 3. Lokal Bilgisayarda Docker ile Test

```bash
docker build -t aetherdsp-studio .
docker run --rm -p 3000:3000 \
  --add-host=host.docker.internal:host-gateway \
  -e APP_URL=http://localhost:3000 \
  aetherdsp-studio
```

Ardından tarayıcıda `http://localhost:3000` adresini açın. Sağlık kontrolü: `http://localhost:3000/api/health`, MCP ucu: `http://localhost:3000/mcp`.
