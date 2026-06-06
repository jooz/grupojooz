import { prisma } from "@/lib/prisma"
import { hybridSearch, rrfToChunkResults } from "./hybrid-search"
import { chunkDocument } from "./recursive-splitter"
import { generateEmbedding as genEmbedding } from "ai"
import { openai } from "@ai-sdk/openai"

export const CHUNK_SIZE = 500
export const CHUNK_OVERLAP = 50
export const EMBEDDING_MODEL = "text-embedding-3-small"

// ============================================================
//  TIPOS
// ============================================================

export interface ChunkResult {
  id: string
  documentId: string
  chunkIndex: number
  title: string
  content: string
  similarity: number
}

// ============================================================
//  EMBEDDING
// ============================================================

export async function generateEmbedding(text: string): Promise<number[]> {
  const { embedding } = await genEmbedding({
    model: openai.embedding(EMBEDDING_MODEL),
    value: text,
  })
  return embedding
}

// ============================================================
//  CHUNKING MEJORADO (Recursive Character Splitting)
// ============================================================

/**
 * Fragmenta texto usando Recursive Character Splitting.
 * Preserva párrafos, oraciones y estructura de tablas.
 */
export function chunkText(text: string, size = CHUNK_SIZE, overlap = CHUNK_OVERLAP): string[] {
  // Usar el nuevo splitter recursivo
  return chunkDocument(text, size * 2, overlap)
}

// ============================================================
//  BÚSQUEDA HÍBRIDA (FTS + Vector + RRF)
// ============================================================

/**
 * Busca chunks relevantes usando búsqueda híbrida.
 *
 * @param tenantId - ID del tenant
 * @param query - Consulta del usuario
 * @param topK - Número de resultados máximos
 * @param minSimilarity - Umbral mínimo de similitud
 * @returns Chunks rankeados
 */
export async function searchChunks(
  tenantId: string,
  query: string,
  topK = 5,
  minSimilarity = 0.3
): Promise<ChunkResult[]> {
  try {
    // Búsqueda híbrida con FTS + Vector + RRF
    const fused = await hybridSearch(tenantId, query, { topK, minSimilarity })
    return rrfToChunkResults(fused)
  } catch (err) {
    // Fallback: si la búsqueda híbrida falla (ej. FTS no configurado),
    // usar solo búsqueda vectorial
    console.warn("[RAG] Hybrid search fallback to vector-only:", err)
    return vectorSearchOnly(tenantId, query, topK, minSimilarity)
  }
}

/**
 * Búsqueda solo vectorial (fallback cuando FTS no está disponible).
 */
async function vectorSearchOnly(
  tenantId: string,
  query: string,
  topK = 5,
  minSimilarity = 0.3
): Promise<ChunkResult[]> {
  const queryEmbedding = await generateEmbedding(query)
  const embeddingJson = JSON.stringify(queryEmbedding)

  const results = await prisma.$queryRawUnsafe<
    { id: string; documentId: string; chunkIndex: number; title: string; content: string; similarity: number }[]
  >(
    `SELECT
      dc.id,
      dc."documentId",
      dc."chunkIndex",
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

  return results.filter((r) => r.similarity < 1 - minSimilarity)
}

// ============================================================
//  INDEXACIÓN DE DOCUMENTOS
// ============================================================

/**
 * Indexa un documento: lo fragmenta, genera embeddings y guarda en BD.
 * Usa el nuevo chunking recursivo que preserva estructura.
 */
export async function indexDocumentChunks(
  tenantId: string,
  title: string,
  content: string,
  source?: string,
  category?: string
) {
  const doc = await prisma.document.create({
    data: {
      tenantId,
      title,
      content,
      ...(source ? { source } : {}),
      ...(category ? { category } : {}),
    },
  })

  // Usar el nuevo recursive splitter con tamaño optimizado para documentos largos
  const textChunks = chunkDocument(content, 1000, 150)

  const chunksWithEmbeddings = await Promise.all(
    textChunks.map(async (chunk, index) => {
      const embedding = await generateEmbedding(chunk)
      return {
        documentId: doc.id,
        chunkIndex: index,
        content: chunk,
        vector: embedding,
      }
    })
  )

  if (chunksWithEmbeddings.length > 0) {
    await prisma.documentChunk.createMany({ data: chunksWithEmbeddings })
  }

  return doc
}

// ============================================================
//  GESTIÓN DE DOCUMENTOS
// ============================================================

export async function deleteDocumentChunks(documentId: string) {
  await prisma.documentChunk.deleteMany({ where: { documentId } })
  await prisma.document.delete({ where: { id: documentId } })
}

/**
 * Re-indexa un documento: regenera chunks y embeddings.
 * Útil cuando se edita el contenido de un documento.
 */
export async function reindexDocument(documentId: string) {
  const doc = await prisma.document.findUnique({ where: { id: documentId } })
  if (!doc) throw new Error("Document not found")

  // Eliminar chunks existentes
  await prisma.documentChunk.deleteMany({ where: { documentId } })

  // Re-indexar
  const textChunks = chunkDocument(doc.content ?? "", 1000, 150)

  const chunksWithEmbeddings = await Promise.all(
    textChunks.map(async (chunk, index) => {
      const embedding = await generateEmbedding(chunk)
      return {
        documentId: doc.id,
        chunkIndex: index,
        content: chunk,
        vector: embedding,
      }
    })
  )

  if (chunksWithEmbeddings.length > 0) {
    await prisma.documentChunk.createMany({ data: chunksWithEmbeddings })
  }

  return { documentId: doc.id, chunksCount: chunksWithEmbeddings.length }
}
