# ============================================================
# Dockerfile para Grupo Jooz - Multi-stage build
# Optimizado para despliegue On-Premise con output: 'standalone'
# ============================================================

# ---- Base Stage ----
FROM node:22-alpine AS base

# Instalar dependencias del sistema necesarias
RUN apk add --no-cache \
    dumb-init \
    tini \
    postgresql-client \
    curl \
    && rm -rf /var/cache/apk/*

# Crear usuario no-root para seguridad
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nextjs -u 1001

WORKDIR /app

# ---- Dependencies Stage ----
FROM base AS deps

# Copiar archivos de package manager
COPY package.json package-lock.json* ./

# Instalar dependencias de producción
RUN npm ci --only=production --ignore-scripts && \
    npm cache clean --force

# ---- Builder Stage ----
FROM base AS builder

# Copiar dependencias de deps stage
COPY --from=deps /app/node_modules ./node_modules

# Copiar código fuente
COPY . .

# Generar Prisma Client
RUN npx prisma generate

# Build de la aplicación
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build

# ---- Runner Stage ----
FROM base AS runner

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

# Copiar build standalone
COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

# Copiar Prisma schema y migraciones
COPY --from=builder --chown=nextjs:nodejs /app/prisma ./prisma

# Cambiar a usuario no-root
USER nextjs

# Exponer puerto
EXPOSE 3000

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=40s --retries=3 \
  CMD curl -f http://localhost:3000/api/health || exit 1

# Usar tini como init para manejo correcto de señales
ENTRYPOINT ["tini", "--"]

# Comando de inicio
CMD ["node", "server.js"]