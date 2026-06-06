/**
 * Hybrid Search: Búsqueda Híbrida FTS + Vectorial con RRF
 *
 * Combina dos estrategias de búsqueda:
 * 1. Full-Text Search (FTS) de PostgreSQL: preciso para palabras clave, códigos, nombres
 * 2. Búsqueda Vectorial (pgvector): semántica, captura sinónimos y contexto
 *
 * Los resultados se fusionan mediante Reciprocal Rank Fusion (RRF),
 * que es más robusto que un simple weighted sum porque no depende
 * de normalizar scores de fuentes distintas.
 */

import { prisma } from "@/lib/prisma"
import { generateEmbedding } from "./rag-engine"
import type { ChunkResult } from "./rag-engine"

// ============================================================
//  CONSTANTES
// ============================================================

/** Constante k para RRF (típicamente 60) */
const RRF_K = 60

/** Número de resultados a recuperar de cada fuente */
const TOP_K_PER_SOURCE = 20

/** Peso del FTS vs Vector en la fusión RRF */
const FTS_WEIGHT = 1.0
const VECTOR_WEIGHT = 1.0

// ============================================================
//  FULL-TEXT SEARCH
// ============================================================

export interface FTSResult {
  chunkId: string
  documentId: string
  chunkIndex: number
  title: string
  content: string
  rank: number
  tsRank: number
}

/**
 * Búsqueda por Full-Text Search en PostgreSQL.
 * Usa configuración 'spanish' para stemming en español.
 *
 * @param tenantId - ID del tenant
 * @param query - Consulta del usuario
 * @param topK - Número de resultados máximos
 */
export async function searchFTS(
  tenantId: string,
  query: string,
  topK: number = TOP_K_PER_SOURCE
): Promise<FTSResult[]> {
  // Sanitizar la consulta para tsquery
  const tsQuery = query
    .replace(/[^a-zA-ZáéíóúñüÁÉÍÓÚÑÜ0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2)
    .join(" & ")

  if (!tsQuery) return []

  const results = await prisma.$queryRawUnsafe<FTSResult[]>(
    `SELECT
      dc.id AS "chunkId",
      dc."documentId" AS "documentId",
      dc."chunkIndex" AS "chunkIndex",
      d.title,
      dc.content,
      ROW_NUMBER() OVER (ORDER BY ts_rank(to_tsvector('spanish', dc.content), plainto_tsquery('spanish', $1)) DESC) AS "rank",
      ts_rank(to_tsvector('spanish', dc.content), plainto_tsquery('spanish', $1)) AS "tsRank"
    FROM "DocumentChunk" dc
    JOIN "Document" d ON dc."documentId" = d.id
    WHERE d."tenantId" = $2
      AND to_tsvector('spanish', dc.content) @@ plainto_tsquery('spanish', $1)
    ORDER BY "tsRank" DESC
    LIMIT $3`,
    query,
    tenantId,
    topK
  )

  return results
}

// ============================================================
//  BÚSQUEDA VECTORIAL (wrapper de rag-engine)
// ============================================================

export interface VectorResult {
  chunkId: string
  documentId: string
  chunkIndex: number
  title: string
  content: string
  rank: number
  similarity: number
}

/**
 * Búsqueda vectorial por similitud de cosenos.
 * Re-utiliza generateEmbedding de rag-engine.
 */
export async function searchVector(
  tenantId: string,
  query: string,
  topK: number = TOP_K_PER_SOURCE,
  minSimilarity: number = 0.3
): Promise<VectorResult[]> {
  const queryEmbedding = await generateEmbedding(query)
  const embeddingJson = JSON.stringify(queryEmbedding)

  const results = await prisma.$queryRawUnsafe<
    { chunkId: string; documentId: string; chunkIndex: number; title: string; content: string; similarity: number }[]
  >(
    `SELECT
      dc.id AS "chunkId",
      dc."documentId" AS "documentId",
      dc."chunkIndex" AS "chunkIndex",
      d.title,
      dc.content,
      (dc.vector::text::real[]) <-> ($1::real[]) AS similarity
    FROM "DocumentChunk" dc
    JOIN "Document" d ON dc."documentId" = d.id
    WHERE d."tenantId" = $2
    ORDER BY (dc.vector::text::real[]) <-> ($1::real[])
    LIMIT $3`,
    embeddingJson,
    tenantId,
    topK
  )

  const filtered = results.filter((r) => r.similarity < 1 - minSimilarity)

  return filtered.map((r, i) => ({
    ...r,
    rank: i + 1,
  }))
}

// ============================================================
//  RECIPROCAL RANK FUSION
// ============================================================

export interface RRFItem {
  chunkId: string
  documentId: string
  chunkIndex: number
  title: string
  content: string
  score: number
  rankFTS: number | null
  rankVector: number | null
}

/**
 * Fusiona los resultados FTS y Vectoriales usando RRF.
 *
 * Fórmula RRF(x) = sum(1 / (k + rank_i))
 * Donde k=60 es la constante que reduce el impacto de ranks altos.
 */
export function fuseRRF(
  ftsResults: FTSResult[],
  vectorResults: VectorResult[]
): RRFItem[] {
  const scores = new Map<string, RRFItem>()

  // 1. Indexar resultados FTS
  for (const r of ftsResults) {
    const score = FTS_WEIGHT / (RRF_K + r.rank)
    scores.set(r.chunkId, {
      chunkId: r.chunkId,
      documentId: r.documentId,
      chunkIndex: r.chunkIndex,
      title: r.title,
      content: r.content,
      score,
      rankFTS: r.rank,
      rankVector: null,
    })
  }

  // 2. Fusionar resultados vectoriales
  for (const r of vectorResults) {
    const score = VECTOR_WEIGHT / (RRF_K + r.rank)
    const existing = scores.get(r.chunkId)
    if (existing) {
      existing.score += score
      existing.rankVector = r.rank
    } else {
      scores.set(r.chunkId, {
        chunkId: r.chunkId,
        documentId: r.documentId,
        chunkIndex: r.chunkIndex,
        title: r.title,
        content: r.content,
        score,
        rankFTS: null,
        rankVector: r.rank,
      })
    }
  }

  // 3. Ordenar por score descendente
  return Array.from(scores.values()).sort((a, b) => b.score - a.score)
}

// ============================================================
//  HYBRID SEARCH (API pública)
// ============================================================

export interface HybridSearchOptions {
  topK?: number
  minSimilarity?: number
  ftsOnly?: boolean
  vectorOnly?: boolean
}

/**
 * Búsqueda híbrida completa: FTS + Vector + RRF.
 *
 * @param tenantId - ID del tenant
 * @param query - Consulta del usuario
 * @param options - Opciones de búsqueda
 * @returns Lista fusionada y rankeada de chunks
 */
export async function hybridSearch(
  tenantId: string,
  query: string,
  options: HybridSearchOptions = {}
): Promise<RRFItem[]> {
  const {
    topK = 5,
    minSimilarity = 0.3,
    ftsOnly = false,
    vectorOnly = false,
  } = options

  // Ejecutar búsquedas en paralelo
  const [ftsResults, vectorResults] = await Promise.all([
    ftsOnly ? Promise.resolve([]) : searchFTS(tenantId, query, TOP_K_PER_SOURCE).catch(() => []),
    vectorOnly ? Promise.resolve([]) : searchVector(tenantId, query, TOP_K_PER_SOURCE, minSimilarity).catch(() => []),
  ])

  // Si una fuente falló o está desactivada, solo usar la otra
  if (ftsResults.length === 0 && !ftsOnly) {
    return vectorResults.slice(0, topK).map((r) => ({
      chunkId: r.chunkId,
      documentId: r.documentId,
      chunkIndex: r.chunkIndex,
      title: r.title,
      content: r.content,
      score: 1 / (RRF_K + r.rank),
      rankFTS: null,
      rankVector: r.rank,
    }))
  }

  if (vectorResults.length === 0 && !vectorOnly) {
    return ftsResults.slice(0, topK).map((r) => ({
      chunkId: r.chunkId,
      documentId: r.documentId,
      chunkIndex: r.chunkIndex,
      title: r.title,
      content: r.content,
      score: 1 / (RRF_K + r.rank),
      rankFTS: r.rank,
      rankVector: null,
    }))
  }

  // Fusionar con RRF
  const fused = fuseRRF(ftsResults, vectorResults)
  return fused.slice(0, topK)
}

/**
 * Convierte resultados RRF al formato ChunkResult (compatible con rag-engine).
 */
export function rrfToChunkResults(items: RRFItem[]): ChunkResult[] {
  return items.map((item, i) => ({
    id: item.chunkId,
    documentId: item.documentId,
    chunkIndex: item.chunkIndex,
    title: item.title,
    content: item.content,
    // score RRF normalizado a [0, 1] para compatibilidad
    similarity: Math.max(0, Math.min(1, 1 - item.score)),
  }))
}
