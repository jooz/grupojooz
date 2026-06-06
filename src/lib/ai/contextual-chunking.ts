/**
 * Contextual Chunking: Fragmentación Inteligente con Conciencia del Documento
 *
 * Extiende el recursive-splitter para añadir contexto jerárquico a cada chunk.
 * En lugar de fragmentar ciegamente, cada chunk lleva el título del documento
 * y la sección a la que pertenece.
 *
 * Ejemplo de chunk contextualizado:
 * ```
 * [Gaceta Oficial N° 42.735 - Artículo 15]
 * Las instituciones públicas deberán presentar...
 * ```
 *
 * Esto evita que el LLM pierda el contexto cuando recibe chunks aislados.
 */

import { recursiveSplitText } from "./recursive-splitter"

// ============================================================
//  TIPOS
// ============================================================

export interface ContextualChunk {
  /** Contenido del chunk con prefijo de contexto */
  content: string
  /** Contenido limpio (sin prefijo de contexto) */
  rawContent: string
  /** índice dentro del documento */
  index: number
  /** Título o sección de origen */
  section?: string
  /** Metadatos adicionales */
  metadata: {
    documentTitle: string
    section?: string
    isTable: boolean
    charStart: number
    charEnd: number
  }
}

export interface ChunkingOptions {
  maxChunkSize: number
  overlap: number
  includeTitlePrefix: boolean
  detectTables: boolean
  detectSections: boolean
}

const DEFAULT_OPTIONS: ChunkingOptions = {
  maxChunkSize: 1000,
  overlap: 150,
  includeTitlePrefix: true,
  detectTables: true,
  detectSections: true,
}

// ============================================================
//  PATRONES PARA DETECCIÓN DE SECCIONES Y TABLAS
// ============================================================

// Patrones de encabezados/secciones en documentos legales venezolanos
const SECTION_PATTERNS = [
  /^Artículo\s+\d+/gim,
  /^TÍTULO\s+(?:I|V|X|L|C|D|M)\b/gim,
  /^CAPÍTULO\s+(?:I|V|X|L|C|D|M)\b/gim,
  /^SECCIÓN\s+(?:I|V|X|L|C|D|M)\b/gim,
  /^ANEXO\s+[A-Z\d]/gim,
  /^CLÁUSULA\s+\d+/gim,
  /^[A-ZÁÉÍÓÚÑ\s]{4,60}$/gim, // Títulos en mayúsculas
]

// Detección de tablas GFM (pipe tables)
const TABLE_ROW_REGEX = /^\|.+\|$/
const TABLE_SEPARATOR_REGEX = /^\|[\s:-]+\|[\s:-]+\|$/

// ============================================================
//  FUNCIÓN PRINCIPAL
// ============================================================

/**
 * Fragmenta un documento con conciencia contextual.
 * Cada chunk incluye el título del documento y la sección como prefijo.
 */
export function chunkWithContext(
  content: string,
  documentTitle: string,
  options: Partial<ChunkingOptions> = {}
): ContextualChunk[] {
  const opts = { ...DEFAULT_OPTIONS, ...options }

  // 1. Dividir por líneas para detectar estructura
  const lines = content.split("\n")
  let currentSection: string | undefined
  const contextualLines: Array<{ text: string; section?: string }> = []

  for (const line of lines) {
    // Detectar encabezados de sección
    if (opts.detectSections) {
      const sectionHeader = detectSection(line)
      if (sectionHeader) {
        currentSection = sectionHeader
      }
    }

    contextualLines.push({ text: line, section: currentSection })
  }

  // 2. Agrupar líneas en chunks contextualizados
  const chunks: ContextualChunk[] = []
  let currentChunk = ""
  let currentSectionForChunk: string | undefined
  let charPos = 0
  let chunkIndex = 0

  for (let i = 0; i < contextualLines.length; i++) {
    const { text, section } = contextualLines[i]
    const isTableRow = opts.detectTables && TABLE_ROW_REGEX.test(text.trim())
    const isTableSeparator = opts.detectTables && TABLE_SEPARATOR_REGEX.test(text.trim())
    const lineWithNewline = currentChunk ? "\n" + text : text

    // Si cambia de sección y el chunk actual tiene contenido, cerrarlo
    if (section && section !== currentSectionForChunk && currentChunk.length > 100) {
      const metadata = buildMetadata(currentChunk, documentTitle, currentSectionForChunk, charPos, opts)
      chunks.push({
        content: metadata.prefix + currentChunk,
        rawContent: currentChunk,
        index: chunkIndex++,
        section: currentSectionForChunk,
        metadata: {
          documentTitle,
          section: currentSectionForChunk,
          isTable: false,
          charStart: charPos - currentChunk.length,
          charEnd: charPos,
        },
      })
      currentChunk = ""
      currentSectionForChunk = section
      charPos = text.length + 1
      continue
    }

    // No romper tablas entre chunks
    if (isTableRow || isTableSeparator) {
      if (currentChunk && (currentChunk + lineWithNewline).length > opts.maxChunkSize) {
        const metadata = buildMetadata(currentChunk, documentTitle, currentSectionForChunk, charPos, opts)
        chunks.push({
          content: metadata.prefix + currentChunk,
          rawContent: currentChunk,
          index: chunkIndex++,
          section: currentSectionForChunk,
          metadata: {
            documentTitle,
            section: currentSectionForChunk,
            isTable: true,
            charStart: charPos - currentChunk.length,
            charEnd: charPos,
          },
        })
        currentChunk = ""
      }
      currentChunk += lineWithNewline
      charPos += text.length + 1
      currentSectionForChunk = section ?? currentSectionForChunk
      continue
    }

    // Si el chunk excede el tamaño máximo, cerrarlo
    if ((currentChunk + lineWithNewline).length > opts.maxChunkSize && currentChunk.length > 0) {
      const metadata = buildMetadata(currentChunk, documentTitle, currentSectionForChunk, charPos, opts)
      chunks.push({
        content: metadata.prefix + currentChunk,
        rawContent: currentChunk,
        index: chunkIndex++,
        section: currentSectionForChunk,
        metadata: {
          documentTitle,
          section: currentSectionForChunk,
          isTable: false,
          charStart: charPos - currentChunk.length,
          charEnd: charPos,
        },
      })
      // Overlap: mantener última parte
      const overlapText = currentChunk.slice(-opts.overlap)
      currentChunk = overlapText + (overlapText ? "\n" : "") + text
    } else {
      currentChunk += lineWithNewline
    }

    charPos += text.length + 1
    currentSectionForChunk = section ?? currentSectionForChunk
  }

  // Último chunk
  if (currentChunk.trim()) {
    const metadata = buildMetadata(currentChunk, documentTitle, currentSectionForChunk, charPos, opts)
    chunks.push({
      content: metadata.prefix + currentChunk,
      rawContent: currentChunk,
      index: chunkIndex++,
      section: currentSectionForChunk,
      metadata: {
        documentTitle,
        section: currentSectionForChunk,
        isTable: false,
        charStart: charPos - currentChunk.length,
        charEnd: charPos,
      },
    })
  }

  // 3. Si no se generaron chunks con contexto (documento muy plano), usar recursive split
  if (chunks.length === 0) {
    const rawChunks = recursiveSplitText(content, {
      maxSize: opts.maxChunkSize,
      overlap: opts.overlap,
    })

    return rawChunks.map((chunk, i) => ({
      content: opts.includeTitlePrefix
        ? `[${documentTitle}]\n${chunk}`
        : chunk,
      rawContent: chunk,
      index: i,
      metadata: {
        documentTitle,
        isTable: false,
        charStart: charPos,
        charEnd: charPos + chunk.length,
      },
    }))
  }

  return chunks
}

// ============================================================
//  HELPERS
// ============================================================

/**
 * Detecta el encabezado de sección en una línea de texto.
 */
function detectSection(line: string): string | undefined {
  const trimmed = line.trim()
  if (!trimmed) return undefined

  for (const pattern of SECTION_PATTERNS) {
    const match = trimmed.match(pattern)
    if (match) return match[0].trim()
  }

  return undefined
}

/**
 * Construye el prefijo de contexto y metadatos para un chunk.
 */
function buildMetadata(
  chunkContent: string,
  docTitle: string,
  section: string | undefined,
  charPos: number,
  opts: ChunkingOptions
): { prefix: string } {
  if (!opts.includeTitlePrefix) return { prefix: "" }

  const contextParts: string[] = [`[${docTitle}]`]
  if (section) contextParts.push(`[${section}]`)

  return { prefix: contextParts.join(" ") + "\n" }
}

/**
 * Versión simplificada para usar en el pipeline RAG.
 * Reemplaza chunkDocument() en rag-engine.ts
 */
export function contextualChunkDocument(
  content: string,
  documentTitle: string,
  maxChunkSize: number = 1000,
  overlap: number = 150
): string[] {
  const chunks = chunkWithContext(content, documentTitle, {
    maxChunkSize,
    overlap,
    includeTitlePrefix: true,
    detectTables: true,
    detectSections: true,
  })

  return chunks.map((c) => c.content)
}

/**
 * Analiza un texto y reporta qué estructuras contiene.
 * Útil para la vista previa de chunking.
 */
export function analyzeDocumentStructure(content: string): {
  hasTables: boolean
  hasSections: boolean
  sectionCount: number
  estimatedChunks: number
  totalChars: number
} {
  const lines = content.split("\n")
  let hasTables = false
  let sectionCount = 0

  for (const line of lines) {
    if (!hasTables && TABLE_ROW_REGEX.test(line.trim())) {
      hasTables = true
    }
    if (detectSection(line)) {
      sectionCount++
    }
  }

  return {
    hasTables,
    hasSections: sectionCount > 0,
    sectionCount,
    estimatedChunks: Math.ceil(content.length / 1000),
    totalChars: content.length,
  }
}
