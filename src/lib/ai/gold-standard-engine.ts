/**
 * Gold Standard Engine: Sistema de "Verdades Absolutas" para el RAG
 *
 * Este módulo implementa el Human-in-the-Loop (5.2):
 * - Las respuestas corregidas por administradores se convierten en "Gold Standards"
 * - En futuras consultas similares, el Gold Standard tiene prioridad sobre chunks vectoriales
 * - El RAG Engine combina resultados: Gold + Vectorial + FTS
 *
 * Flujo:
 * 1. Admin ve feedback 👎 en el panel de curaduría
 * 2. Admin escribe la respuesta correcta
 * 3. Se guarda en KnowledgeBaseGold con embedding de la query original
 * 4. En consultas futuras, se busca similitud semántica contra las gold entries
 * 5. Si hay match > umbral, se inyecta como fuente de máxima prioridad
 */

import { prisma } from "@/lib/prisma"
import { generateEmbedding } from "./embedding-provider"

// ============================================================
//  TIPOS
// ============================================================

export interface GoldEntry {
  id: string
  query: string
  response: string
  sources?: Record<string, unknown>[]
  category?: string
  similarity: number
  hitCount: number
}

export interface GoldSearchResult {
  entries: GoldEntry[]
  matched: boolean
}

// ============================================================
//  CONSTANTES
// ============================================================

/** Umbral de similitud para considerar un Gold Standard como match */
const GOLD_SIMILARITY_THRESHOLD = 0.82

/** Máximo de gold entries a considerar por consulta */
const MAX_GOLD_RESULTS = 3

// ============================================================
//  CRUD DE GOLD STANDARDS
// ============================================================

/**
 * Crea un nuevo Gold Standard a partir de una corrección del administrador.
 *
 * @param tenantId - ID del tenant
 * @param query - Consulta original del usuario
 * @param response - Respuesta corregida por el admin
 * @param options - Opciones adicionales
 * @returns El Gold Standard creado
 */
export async function createGoldStandard(
  tenantId: string,
  query: string,
  response: string,
  options?: {
    sources?: Record<string, unknown>[]
    category?: string
    createdBy?: string
    sourceFeedbackId?: string
  }
) {
  // Generar embedding de la query para búsqueda semántica posterior
  let embedding: number[] | undefined
  try {
    embedding = await generateEmbedding(query)
  } catch {
    // Si falla el embedding, guardamos igual pero sin vector
    console.warn("[GoldStandard] Could not generate embedding for gold entry")
  }

  const gold = await prisma.knowledgeBaseGold.create({
    data: {
      tenantId,
      query,
      queryEmbedding: embedding ? embedding : undefined,
      response,
      sources: options?.sources ?? undefined,
      category: options?.category ?? "general",
      createdBy: options?.createdBy,
      sourceFeedbackId: options?.sourceFeedbackId,
      isActive: true,
      hitCount: 0,
    },
  })

  console.log(`[GoldStandard] Created gold entry ${gold.id} for query: "${query.slice(0, 60)}..."`)
  return gold
}

/**
 * Actualiza un Gold Standard existente.
 */
export async function updateGoldStandard(
  id: string,
  data: {
    response?: string
    query?: string
    category?: string
    isActive?: boolean
    sources?: Record<string, unknown>[]
    approvedBy?: string
  }
) {
  const updateData: Record<string, unknown> = { ...data }

  // Si cambia la query, regenerar embedding
  if (data.query) {
    try {
      const embedding = await generateEmbedding(data.query)
      updateData.queryEmbedding = embedding
    } catch {
      // ignore
    }
  }

  return prisma.knowledgeBaseGold.update({
    where: { id },
    data: updateData as any,
  })
}

/**
 * Elimina (desactiva) un Gold Standard.
 */
export async function deactivateGoldStandard(id: string) {
  return prisma.knowledgeBaseGold.update({
    where: { id },
    data: { isActive: false },
  })
}

/**
 * Obtiene Gold Standards pendientes de revisión o recientemente creados.
 */
export async function listGoldStandards(
  tenantId: string,
  options?: {
    category?: string
    isActive?: boolean
    page?: number
    limit?: number
  }
) {
  const where: Record<string, unknown> = { tenantId }
  if (options?.category) where.category = options.category
  if (options?.isActive !== undefined) where.isActive = options.isActive

  const page = options?.page ?? 1
  const limit = options?.limit ?? 20

  const [entries, total] = await Promise.all([
    prisma.knowledgeBaseGold.findMany({
      where: where as any,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: [{ hitCount: "desc" }, { createdAt: "desc" }],
    }),
    prisma.knowledgeBaseGold.count({ where: where as any }),
  ])

  return { entries, total, page, limit }
}

// ============================================================
//  BÚSQUEDA EN GOLD STANDARDS
// ============================================================

/**
 * Busca Gold Standards que coincidan semánticamente con la consulta.
 * Usa similitud de cosenos vía pgvector.
 */
export async function searchGoldStandards(
  tenantId: string,
  query: string,
  threshold: number = GOLD_SIMILARITY_THRESHOLD,
  maxResults: number = MAX_GOLD_RESULTS
): Promise<GoldSearchResult> {
  try {
    const queryEmbedding = await generateEmbedding(query)
    const embeddingJson = JSON.stringify(queryEmbedding)

    const results = await prisma.$queryRawUnsafe<
      {
        id: string
        query: string
        response: string
        sources: Record<string, unknown>[] | null
        category: string | null
        hitCount: number
        similarity: number
      }[]
    >(
      `SELECT
        id,
        query,
        response,
        sources,
        category,
        "hitCount",
        COALESCE(1 - (query_embedding::text::real[]) <-> ($1::real[]), 0) AS similarity
      FROM knowledge_base_gold
      WHERE "tenantId" = $2
        AND "isActive" = true
        AND query_embedding IS NOT NULL
      ORDER BY similarity DESC
      LIMIT $3`,
      embeddingJson,
      tenantId,
      maxResults
    )

    const entries: GoldEntry[] = results
      .filter((r) => r.similarity >= threshold)
      .map((r) => ({
        id: r.id,
        query: r.query,
        response: r.response,
        sources: r.sources ?? undefined,
        category: r.category ?? undefined,
        similarity: r.similarity,
        hitCount: r.hitCount,
      }))

    return {
      entries,
      matched: entries.length > 0,
    }
  } catch (err) {
    console.warn("[GoldStandard] Search error (may not have vector in gold table yet):", err)
    // Fallback: búsqueda por texto (LIKE) para cuando aún no hay vectores
    return searchGoldStandardsTextFallback(tenantId, query, threshold)
  }
}

/**
 * Fallback: búsqueda textual por si pgvector no está disponible en knowledge_base_gold.
 * Útil en las primeras cargas donde la tabla no tiene vectores aún.
 */
async function searchGoldStandardsTextFallback(
  tenantId: string,
  query: string,
  threshold: number
): Promise<GoldSearchResult> {
  // Extraer palabras clave de la consulta
  const keywords = query
    .toLowerCase()
    .split(/\s+/)
    .filter((w) => w.length > 3)
    .slice(0, 8)

  if (keywords.length === 0) return { entries: [], matched: false }

  const entries = await prisma.knowledgeBaseGold.findMany({
    where: {
      tenantId,
      isActive: true,
      OR: keywords.map((keyword) => ({
        query: { contains: keyword, mode: "insensitive" },
      })),
    },
    orderBy: { hitCount: "desc" },
    take: MAX_GOLD_RESULTS,
  })

  // Calcular score: cuantas más keywords matcheen, mayor similitud
  const scored = entries
    .map((e) => {
      const queryLower = e.query.toLowerCase()
      const matches = keywords.filter((k) => queryLower.includes(k)).length
      const similarity = matches / Math.max(keywords.length, 1)
      return {
        ...e,
        similarity,
      }
    })
    .filter((e) => e.similarity >= threshold * 0.7) // umbral más bajo para texto
    .sort((a, b) => b.similarity - a.similarity)

  return {
    entries: scored.map((e) => ({
      id: e.id,
      query: e.query,
      response: e.response,
      sources: e.sources as Record<string, unknown>[] | undefined,
      category: e.category ?? undefined,
      similarity: e.similarity,
      hitCount: e.hitCount,
    })),
    matched: scored.length > 0,
  }
}

/**
 * Incrementa el contador de hits de un Gold Standard.
 * Se llama cuando el RAG usa una gold entry en su respuesta.
 */
export async function incrementGoldHit(id: string) {
  await prisma.knowledgeBaseGold.update({
    where: { id },
    data: { hitCount: { increment: 1 } },
  }).catch(() => {
    // Failsafe: no crítico si falla
  })
}

/**
 * Genera un prompt de contexto para inyectar al LLM cuando hay Gold Standards.
 * Formatea las gold entries como "fuentes de máxima autoridad".
 */
export function formatGoldContext(goldEntries: GoldEntry[]): string {
  if (goldEntries.length === 0) return ""

  return goldEntries
    .map(
      (g, i) =>
        `[VERDAD ABSOLUTA #${i + 1} - Similitud: ${(g.similarity * 100).toFixed(0)}%]\n` +
        `Consulta original: "${g.query}"\n` +
        `Respuesta verificada: ${g.response}\n` +
        (g.category ? `Categoría: ${g.category}\n` : "") +
        `---`
    )
    .join("\n\n")
}
