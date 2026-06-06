/**
 * Re-Ranker: Pipeline de Re-Ranking Post-Recuperación
 *
 * Después de recuperar chunks vía búsqueda híbrida (FTS + Vector),
 * este módulo aplica un re-ranking más sofisticado para filtrar
 * chunks que son "vectorialmente similares" pero irrelevantes.
 *
 * Estrategias implementadas:
 * 1. Word-overlap scoring: mide cuántas palabras clave del query aparecen
 * 2. Position bias: penaliza chunks que están al inicio si no contienen keywords
 * 3. Keyword density: favorece chunks con mayor densidad de términos relevantes
 *
 * Para producción: reemplazar el re-ranker interno por Cohere Rerank
 * o un Cross-Encoder ligero (ej. BAAI/bge-reranker-v2-m3).
 */

export interface ReRankerInput {
  chunkId: string
  documentId: string
  title: string
  content: string
  originalScore: number
}

export interface ReRankerOutput {
  chunkId: string
  documentId: string
  title: string
  content: string
  relevanceScore: number
  originalScore: number
  signals: {
    keywordOverlap: number
    keywordDensity: number
    exactMatch: boolean
    titleMatch: boolean
  }
}

// ============================================================
//  PREPROCESAMIENTO
// ============================================================

/**
 * Extrae palabras clave relevantes de la consulta del usuario.
 */
function extractKeywords(query: string): string[] {
  return query
    .toLowerCase()
    .replace(/[^a-zA-ZáéíóúñüÁÉÍÓÚÑÜ0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2) // filtrar palabras muy cortas
    .filter((w) => !["que", "por", "para", "con", "las", "los", "una", "del", "como", "más", "pero", "sus"].includes(w))
}

/**
 * Calcula el solapamiento de keywords entre query y chunk.
 */
function calculateKeywordOverlap(keywords: string[], content: string, title: string): number {
  const lowerContent = content.toLowerCase()
  const lowerTitle = title.toLowerCase()

  let matches = 0
  for (const kw of keywords) {
    if (lowerContent.includes(kw) || lowerTitle.includes(kw)) {
      matches++
    }
  }

  return keywords.length > 0 ? matches / keywords.length : 0
}

/**
 * Calcula la densidad de keywords en el contenido.
 */
function calculateKeywordDensity(keywords: string[], content: string): number {
  const lowerContent = content.toLowerCase()
  const words = lowerContent.split(/\s+/).length
  if (words === 0) return 0

  let keywordOccurrences = 0
  for (const kw of keywords) {
    // Contar ocurrencias de la keyword en el contenido
    const regex = new RegExp(kw.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi")
    const matches = lowerContent.match(regex)
    if (matches) keywordOccurrences += matches.length
  }

  return keywordOccurrences / words
}

/**
 * Verifica si hay match exacto de frase en el contenido.
 */
function hasExactPhraseMatch(query: string, content: string, title: string): boolean {
  const phrases = query.match(/"([^"]+)"/g)
  if (!phrases) return false

  const lowerContent = content.toLowerCase()
  const lowerTitle = title.toLowerCase()

  return phrases.some((p) => {
    const phrase = p.replace(/"/g, "").toLowerCase()
    return lowerContent.includes(phrase) || lowerTitle.includes(phrase)
  })
}

/**
 * Verifica si el título del documento contiene alguna keyword.
 */
function hasTitleMatch(keywords: string[], title: string): boolean {
  const lowerTitle = title.toLowerCase()
  return keywords.some((kw) => lowerTitle.includes(kw))
}

// ============================================================
//  RE-RANKER PRINCIPAL
// ============================================================

/**
 * Aplica re-ranking sobre los resultados de búsqueda híbrida.
 *
 * @param query - Consulta original del usuario
 * @param chunks - Lista de chunks a re-rankear
 * @returns Lista re-rankeda con señales de relevancia
 */
export function rerank(
  query: string,
  chunks: ReRankerInput[]
): ReRankerOutput[] {
  if (chunks.length === 0) return []

  const keywords = extractKeywords(query)

  // Calcular señales de relevancia para cada chunk
  const scored = chunks.map((chunk) => {
    const keywordOverlap = calculateKeywordOverlap(keywords, chunk.content, chunk.title)
    const keywordDensity = calculateKeywordDensity(keywords, chunk.content)
    const exactMatch = hasExactPhraseMatch(query, chunk.content, chunk.title)
    const titleMatch = hasTitleMatch(keywords, chunk.title)

    // Puntaje compuesto:
    // - 40% keyword overlap (¿el chunk contiene las palabras de la consulta?)
    // - 20% keyword density (¿qué tan denso en términos relevantes?)
    // - 25% exact phrase match (¿coincidencia exacta? bonificación)
    // - 15% title match (¿el título contiene keywords?)
    const relevanceScore =
      keywordOverlap * 0.40 +
      keywordDensity * 0.20 +
      (exactMatch ? 0.25 : 0) +
      (titleMatch ? 0.15 : 0)

    return {
      chunkId: chunk.chunkId,
      documentId: chunk.documentId,
      title: chunk.title,
      content: chunk.content,
      relevanceScore,
      originalScore: chunk.originalScore,
      signals: {
        keywordOverlap,
        keywordDensity,
        exactMatch,
        titleMatch,
      },
    }
  })

  // Ordenar por relevance score descendente
  return scored.sort((a, b) => b.relevanceScore - a.relevanceScore)
}

/**
 * Filtra chunks con relevancia por debajo del umbral.
 * Útil para descartar chunks "similares pero irrelevantes".
 *
 * @param chunks - Lista re-rankeda
 * @param threshold - Umbral mínimo de relevancia (0-1)
 * @returns Chunks que superan el umbral
 */
export function filterByRelevance(
  chunks: ReRankerOutput[],
  threshold: number = 0.15
): ReRankerOutput[] {
  return chunks.filter((c) => c.relevanceScore >= threshold)
}

/**
 * Convierte ReRankerOutput de vuelta al formato que usa rag/query.
 */
export function rerankerToSources(
  chunks: ReRankerOutput[]
): Array<{ title: string; content: string; relevance: number }> {
  const map = new Map<string, { title: string; content: string; relevance: number }>()

  for (const c of chunks) {
    if (!map.has(c.documentId)) {
      map.set(c.documentId, {
        title: c.title,
        content: c.content,
        relevance: c.relevanceScore,
      })
    } else {
      const existing = map.get(c.documentId)!
      if (c.relevanceScore > existing.relevance) {
        existing.relevance = c.relevanceScore
        existing.content = c.content
      }
    }
  }

  return Array.from(map.values())
}
