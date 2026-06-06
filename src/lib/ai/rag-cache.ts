/**
 * Edge Cache: Caché de Respuestas para Consultas Frecuentes
 *
 * Reduce costos de tokens y latencia al cachear respuestas de consultas
 * que ya han sido respondidas antes (misma query, mismo tenant).
 *
 * Estrategia:
 * - Cache temporal en memoria (útil para picos de tráfico)
 * - TTU (Time-To-Use) configurable por tenant
 * - Invalidación cuando cambia la base de conocimiento del tenant
 *
 * Para despliegues Edge (Vercel), usar KV store en lugar de memoria.
 * Para On-Premise/desarrollo, usar Map en memoria es suficiente.
 */

import crypto from "crypto"

// ============================================================
//  TIPOS
// ============================================================

export interface CacheEntry {
  /** Respuesta cachead */
  response: string
  /** Fuentes cachead */
  sources: Record<string, unknown>[]
  /** Modelo usado */
  model: string
  /** Timestamp de creación */
  createdAt: number
  /** Cuántas veces se ha servido desde cache */
  hitCount: number
  /** ¿Está siendo invalidada? */
  stale: boolean
}

export interface CacheConfig {
  /** Tiempo de vida en milisegundos (default: 1 hora) */
  ttl: number
  /** Máximo de entradas en cache */
  maxEntries: number
  /** Si el cache está habilitado */
  enabled: boolean
}

const DEFAULT_CONFIG: CacheConfig = {
  ttl: 60 * 60 * 1000, // 1 hora
  maxEntries: 500,
  enabled: true,
}

// ============================================================
//  IN-MEMORY CACHE
// ============================================================

class RAGCache {
  private cache: Map<string, CacheEntry>
  private config: CacheConfig
  private evictionCount: number = 0

  constructor(config: Partial<CacheConfig> = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config }
    this.cache = new Map()
  }

  /**
   * Genera una clave única para la consulta.
   * Incluye el tenantId y un hash de la query para colisiones mínimas.
   */
  private makeKey(tenantId: string, query: string): string {
    const hash = crypto.createHash("md5").update(query.toLowerCase().trim()).digest("hex")
    return `${tenantId}:${hash}`
  }

  /**
   * Obtiene una entrada del cache si existe y no ha expirado.
   */
  get(tenantId: string, query: string, model?: string): CacheEntry | null {
    if (!this.config.enabled) return null

    const key = this.makeKey(tenantId, query)
    const entry = this.cache.get(key)

    if (!entry) return null

    // Verificar expiración
    const age = Date.now() - entry.createdAt
    if (age > this.config.ttl) {
      this.cache.delete(key)
      return null
    }

    // Verificar modelo (si se especifica)
    if (model && entry.model !== model) return null

    // Incrementar hit count
    entry.hitCount++
    entry.stale = age > this.config.ttl * 0.8 // marca como stale si >80% del TTL

    return entry
  }

  /**
   * Almacena una respuesta en cache.
   */
  set(tenantId: string, query: string, response: string, sources: Record<string, unknown>[], model: string): void {
    if (!this.config.enabled) return

    // Evitar cache de respuestas de error o vacías
    if (!response || response.length < 10) return

    // Evicción simple: si llegamos al límite, borrar las más viejas
    if (this.cache.size >= this.config.maxEntries) {
      this.evictOldest()
    }

    const key = this.makeKey(tenantId, query)
    this.cache.set(key, {
      response,
      sources,
      model,
      createdAt: Date.now(),
      hitCount: 0,
      stale: false,
    })
  }

  /**
   * Invalida el cache para un tenant específico.
   * Se llama cuando se suben nuevos documentos o se modifican gold standards.
   */
  invalidateTenant(tenantId: string): number {
    let count = 0
    for (const [key] of this.cache) {
      if (key.startsWith(`${tenantId}:`)) {
        this.cache.delete(key)
        count++
      }
    }
    this.evictionCount += count
    return count
  }

  /**
   * Invalida todas las entradas (ante cambio mayor de configuración).
   */
  invalidateAll(): number {
    const count = this.cache.size
    this.cache.clear()
    this.evictionCount += count
    return count
  }

  /**
   * Elimina las entradas más antiguas.
   */
  private evictOldest(): void {
    const entries = Array.from(this.cache.entries())
      .sort(([, a], [, b]) => a.createdAt - b.createdAt)

    const toRemove = Math.ceil(this.config.maxEntries * 0.2) // eliminar 20%
    for (let i = 0; i < toRemove && i < entries.length; i++) {
      this.cache.delete(entries[i][0])
    }
    this.evictionCount += toRemove
  }

  /**
   * Actualiza la configuración del cache.
   */
  updateConfig(config: Partial<CacheConfig>): void {
    this.config = { ...this.config, ...config }
  }

  /**
   * Estadísticas del cache.
   */
  getStats(): {
    size: number
    maxEntries: number
    evictionCount: number
    hitRate: number
    enabled: boolean
    ttl: number
  } {
    const totalHits = Array.from(this.cache.values()).reduce((sum, e) => sum + e.hitCount, 0)
    const staleEntries = Array.from(this.cache.values()).filter((e) => e.stale).length

    return {
      size: this.cache.size,
      maxEntries: this.config.maxEntries,
      evictionCount: this.evictionCount,
      hitRate: this.cache.size > 0 ? Math.round((totalHits / this.cache.size) * 100) : 0,
      enabled: this.config.enabled,
      ttl: this.config.ttl,
    }
  }
}

// Singleton global
let globalCache: RAGCache

/**
 * Obtiene la instancia global del cache RAG.
 */
export function getRAGCache(): RAGCache {
  if (!globalCache) {
    globalCache = new RAGCache({
      ttl: parseInt(process.env.RAG_CACHE_TTL ?? "3600000"),
      maxEntries: parseInt(process.env.RAG_CACHE_MAX_ENTRIES ?? "500"),
      enabled: process.env.RAG_CACHE_ENABLED !== "false",
    })
  }
  return globalCache
}

/**
 * Helper: busca en cache primero, si no hay, ejecuta la función y cachea.
 */
export async function withRAGCache<T extends { response: string; sources: Record<string, unknown>[] }>(
  tenantId: string,
  query: string,
  model: string,
  fn: () => Promise<T>
): Promise<{ data: T; fromCache: boolean }> {
  const cache = getRAGCache()

  // Intentar cache
  const cached = cache.get(tenantId, query, model)
  if (cached) {
    return {
      data: {
        response: cached.response,
        sources: cached.sources,
      } as T,
      fromCache: true,
    }
  }

  // Ejecutar función
  const result = await fn()

  // Cachear resultado
  cache.set(tenantId, query, result.response, result.sources, model)

  return { data: result, fromCache: false }
}

/**
 * Invalida el cache para un tenant.
 * Llamar después de indexar nuevos documentos o cambiar gold standards.
 */
export function invalidateTenantCache(tenantId: string): number {
  return getRAGCache().invalidateTenant(tenantId)
}

// Exportar clase para testing
export { RAGCache }
