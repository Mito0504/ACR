#
# Imagen de arte.cr para Cloud Run (Next.js en modo autónomo), con el mismo
# esquema que historia.cr:
# - Escucha en 0.0.0.0:$PORT (Cloud Run fija PORT; 8080 por defecto).
# - No contiene datos: los artículos, la importación del catálogo y los
#   mensajes viven en Cloud Storage (GCS_BUCKET_NAME). La selección
#   documentada del catálogo (data/catalogo.json) sí va en la imagen.
# - Sin credenciales: en Cloud Run se usa la cuenta de servicio del servicio.
ARG NODE_VERSION=22

FROM node:${NODE_VERSION}-bookworm-slim AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

FROM node:${NODE_VERSION}-bookworm-slim AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# Sin bucket y con un directorio de datos inexistente: las páginas se generan
# vacías y se regeneran en tiempo de ejecución con el contenido real.
RUN GCS_BUCKET_NAME= CONTENT_DIR=/nonexistent/arte-sin-datos npm run build

FROM node:${NODE_VERSION}-bookworm-slim AS runner
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 HOSTNAME=0.0.0.0 PORT=8080
RUN apt-get update && apt-get install -y --no-install-recommends libjxl-tools && rm -rf /var/lib/apt/lists/*
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
COPY --from=build --chown=node:node /app/public ./public
COPY --from=build --chown=node:node /app/medios-teselas ./medios-teselas
COPY --from=build --chown=node:node /app/scripts/arranque.mjs ./arranque.mjs
USER node
EXPOSE 8080
CMD ["node", "arranque.mjs"]
