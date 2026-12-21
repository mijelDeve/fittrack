# syntax=docker/dockerfile:1

# ---- 1. Dependencias ----
FROM node:22-alpine AS deps
WORKDIR /app
RUN apk add --no-cache libc6-compat
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

# ---- 2. Build ----
FROM node:22-alpine AS builder
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

# ---- 3. Imagen final (solo el servidor standalone) ----
FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    HOSTNAME=0.0.0.0 \
    PORT=3200 \
    MIGRATIONS_DIR=/app/drizzle
RUN apk add --no-cache tzdata \
 && addgroup -S -g 1001 fittrack \
 && adduser -S -u 1001 -G fittrack fittrack

COPY --from=builder --chown=fittrack:fittrack /app/.next/standalone ./
COPY --from=builder --chown=fittrack:fittrack /app/.next/static ./.next/static
COPY --from=builder --chown=fittrack:fittrack /app/public ./public
COPY --from=builder --chown=fittrack:fittrack /app/drizzle ./drizzle
COPY --from=builder --chown=fittrack:fittrack /app/dist/migrate.cjs ./migrate.cjs
COPY --chown=fittrack:fittrack docker/entrypoint.sh ./entrypoint.sh

USER fittrack
EXPOSE 3200
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD wget -qO- "http://127.0.0.1:${PORT}/api/health" > /dev/null || exit 1
ENTRYPOINT ["sh", "/app/entrypoint.sh"]
