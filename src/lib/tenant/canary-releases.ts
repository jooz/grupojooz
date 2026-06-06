/**
 * Canary Releases: Despliegue Gradual de Funcionalidades por Tenant
 *
 * Permite activar funcionalidades experimentales en tenants específicos
 * sin afectar a toda la plataforma. Ideal para:
 * - Probar nuevos modelos de embedding
 * - Validar estrategias de chunking
 * - A/B testing de prompts
 */

import { prisma } from "@/lib/prisma"

// ============================================================
//  TIPOS
// ============================================================

export interface CanaryConfig {
  /** Feature tag único */
  tag: string
  /** Descripción de la funcionalidad */
  description: string
  /** Configuración por defecto (cuando no hay override) */
  defaultConfig: Record<string, unknown>
}

// ============================================================
//  REGISTRO DE CANARYS DISPONIBLES
// ============================================================

export const AVAILABLE_CANARIES: CanaryConfig[] = [
  {
    tag: "rag-hybrid-search-v2",
    description: "Búsqueda híbrida FTS + Vector con RRF optimizado",
    defaultConfig: { topK: 10, rrfK: 60, ftsWeight: 1.0, vectorWeight: 1.0 },
  },
  {
    tag: "embedding-ollama",
    description: "Embeddings vía Ollama local en vez de OpenAI",
    defaultConfig: { model: "nomic-embed-text", dimensions: 768 },
  },
  {
    tag: "chunking-recursive-v2",
    description: "Recursive Character Splitting con overlap adaptativo",
    defaultConfig: { maxSize: 1500, overlap: 200 },
  },
  {
    tag: "re-ranker-cohere",
    description: "Re-ranking con Cohere API en vez del re-ranker interno",
    defaultConfig: { model: "rerank-multilingual-v3.0", topN: 5 },
  },
  {
    tag: "stream-ui-v1",
    description: "Respuestas del chat con componentes React en lugar de markdown",
    defaultConfig: { enabled: true },
  },
]

// ============================================================
//  API
// ============================================================

/**
 * Verifica si un canary está activo para un tenant específico.
 */
export async function isCanaryEnabled(
  tenantId: string,
  tag: string
): Promise<boolean> {
  const release = await prisma.canaryRelease.findUnique({
    where: { tenantId_releaseTag: { tenantId, releaseTag: tag } },
  })
  return release?.enabled ?? false
}

/**
 * Obtiene la configuración de un canary para un tenant.
 * Si no hay override, devuelve la configuración por defecto.
 */
export async function getCanaryConfig<T extends Record<string, unknown>>(
  tenantId: string,
  tag: string
): Promise<T> {
  const canary = AVAILABLE_CANARIES.find((c) => c.tag === tag)
  if (!canary) {
    throw new Error(`Canary "${tag}" not found`)
  }

  const release = await prisma.canaryRelease.findUnique({
    where: { tenantId_releaseTag: { tenantId, releaseTag: tag } },
  })

  if (!release?.enabled) {
    return canary.defaultConfig as T
  }

  return (release.config as T) ?? (canary.defaultConfig as T)
}

/**
 * Activa o desactiva un canary para un tenant.
 */
export async function setCanaryStatus(
  tenantId: string,
  tag: string,
  enabled: boolean,
  config?: Record<string, unknown>
): Promise<void> {
  await prisma.canaryRelease.upsert({
    where: { tenantId_releaseTag: { tenantId, releaseTag: tag } },
    update: { enabled, config: config ?? undefined },
    create: { tenantId, releaseTag: tag, enabled, config: config ?? undefined },
  })

  console.log(`[Canary] ${enabled ? "✅ Enabled" : "❌ Disabled"} ${tag} for tenant ${tenantId}`)
}

/**
 * Obtiene todos los canarys activos para un tenant.
 */
export async function getActiveCanaries(tenantId: string): Promise<string[]> {
  const releases = await prisma.canaryRelease.findMany({
    where: { tenantId, enabled: true },
    select: { releaseTag: true },
  })

  return releases.map((r) => r.releaseTag)
}

/**
 * Middleware: verifica si una feature debe comportarse según un canary.
 */
export async function withCanary<T>(
  tenantId: string,
  tag: string,
  fnCanary: () => Promise<T>,
  fnDefault: () => Promise<T>
): Promise<T> {
  const enabled = await isCanaryEnabled(tenantId, tag)
  return enabled ? fnCanary() : fnDefault()
}
