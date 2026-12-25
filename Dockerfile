# syntax=docker/dockerfile:1

# ------------------------------------------------------------------------------
# Stage 1: Build Vite frontend bundle (including studio assets)
# ------------------------------------------------------------------------------
FROM node:22-alpine AS builder
WORKDIR /app

COPY package.json package-lock.json* ./
RUN if [ -f package-lock.json ]; then \
      npm ci --no-audit --no-fund; \
    else \
      npm install --no-audit --no-fund; \
    fi

COPY . .
RUN npm run build

# ------------------------------------------------------------------------------
# Stage 2: Production-only Node dependencies
# ------------------------------------------------------------------------------
FROM node:22-alpine AS prod-deps
WORKDIR /app

COPY package.json package-lock.json* ./
RUN if [ -f package-lock.json ]; then \
      npm ci --omit=dev --no-audit --no-fund; \
    else \
      npm install --omit=dev --no-audit --no-fund; \
    fi

# ------------------------------------------------------------------------------
# Stage 3: Minimal non-root runtime image (Express + MCP + static SPA)
# ------------------------------------------------------------------------------
FROM node:22-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3000
ENV AETHERDSP_DATA_DIR=/app/data

RUN mkdir -p /app/data && chown -R node:node /app/data

COPY --from=prod-deps --chown=node:node /app/node_modules ./node_modules
COPY --from=builder --chown=node:node /app/dist ./dist
COPY --chown=node:node package.json ./
COPY --chown=node:node server.ts ./
COPY --chown=node:node server ./server

USER node

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD wget -qO- http://127.0.0.1:${PORT:-3000}/api/health >/dev/null 2>&1 || exit 1

CMD ["node", "server.ts"]
