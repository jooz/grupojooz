/**
 * Recursive Character Splitter: Fragmentación Inteligente de Texto
 *
 * Reemplaza el `chunkText` básico (corte por caracteres) por un split
 * recursivo que respeta la estructura del documento:
 * 1. Párrafos (doble salto de línea)
 * 2. Oraciones (punto y seguido)
 * 3. Caracteres (solo si es necesario)
 *
 * Esto es especialmente importante para documentos legales/gacetas
 * donde romper un artículo a la mitad destruye el sentido.
 */

export interface SplitOptions {
  /** Tamaño máximo de cada chunk en caracteres */
  maxSize: number
  /** Solapamiento entre chunks en caracteres */
  overlap: number
  /** Separadores en orden de prioridad */
  separators: string[]
}

const DEFAULT_OPTIONS: SplitOptions = {
  maxSize: 1000,
  overlap: 100,
  separators: ["\n\n", "\n", ". ", "! ", "? ", "; ", ", ", " "],
}

/**
 * Fragmenta texto recursivamente respetando la estructura del documento.
 *
 * Estrategia:
 * 1. Si el texto cabe en maxSize, devolverlo como un solo chunk
 * 2. Si no, intentar dividir por el separador de mayor prioridad
 * 3. Si ninguna división es posible, forzar el corte en maxSize
 *
 * @param text - Texto a fragmentar
 * @param options - Opciones de fragmentación
 * @returns Array de fragmentos de texto
 */
export function recursiveSplitText(
  text: string,
  options: Partial<SplitOptions> = {}
): string[] {
  const opts = { ...DEFAULT_OPTIONS, ...options }
  const { maxSize, overlap, separators } = opts

  const chunks: string[] = []
  _recursiveSplit(text, maxSize, overlap, separators, 0, chunks)

  // Filtrar chunks vacíos o demasiado pequeños
  return chunks.filter((c) => c.trim().length > 20)
}

function _recursiveSplit(
  text: string,
  maxSize: number,
  overlap: number,
  separators: string[],
  depth: number,
  result: string[]
): void {
  // Limpiar el texto
  text = text.trim()
  if (!text || text.length < 10) return

  // Si cabe en maxSize, es un chunk completo
  if (text.length <= maxSize) {
    result.push(text)
    return
  }

  // Si ya no hay más separadores, forzar el corte
  if (separators.length === 0 || depth > 10) {
    const chunk = text.slice(0, maxSize).trim()
    if (chunk) result.push(chunk)

    const remaining = text.slice(maxSize - overlap)
    if (remaining.length > 10) {
      _recursiveSplit(remaining, maxSize, overlap, separators, depth, result)
    }
    return
  }

  const separator = separators[0]

  // Intentar dividir por el separador actual
  const parts = splitBySeparator(text, separator)

  if (parts.length <= 1) {
    // No se pudo dividir con este separador, probar el siguiente
    _recursiveSplit(text, maxSize, overlap, separators.slice(1), depth + 1, result)
    return
  }

  // Reconstruir chunks que no excedan maxSize
  let currentChunk = ""
  for (const part of parts) {
    const candidate = currentChunk ? currentChunk + part : part

    if (candidate.length <= maxSize) {
      currentChunk = candidate
    } else {
      // El chunk actual está completo
      if (currentChunk) {
        result.push(currentChunk.trim())
      }

      // Si la parte individual es muy grande, sub-dividirla recursivamente
      if (part.length > maxSize) {
        _recursiveSplit(part, maxSize, overlap, separators.slice(1), depth + 1, result)
        currentChunk = ""
      } else {
        currentChunk = part
      }
    }
  }

  // Último chunk pendiente
  if (currentChunk.trim()) {
    result.push(currentChunk.trim())
  }
}

/**
 * Divide texto por un separador, preservando el separador en el resultado.
 */
function splitBySeparator(text: string, separator: string): string[] {
  if (!separator) return [text]

  const parts: string[] = []
  let remaining = text

  while (remaining.length > 0) {
    const idx = remaining.indexOf(separator)
    if (idx === -1) {
      parts.push(remaining)
      break
    }

    const segment = remaining.slice(0, idx + separator.length)
    parts.push(segment)
    remaining = remaining.slice(idx + separator.length)
  }

  return parts.filter((s) => s.trim().length > 0)
}

/**
 * Fragmenta texto para documentos largos.
 * Versión optimizada para el pipeline RAG.
 */
export function chunkDocument(
  content: string,
  maxChunkSize: number = 1000,
  overlap: number = 150
): string[] {
  // 1. Intentar split por párrafos (doble salto de línea)
  const paragraphs = content.split(/\n\s*\n/)
  if (paragraphs.every((p) => p.length <= maxChunkSize) && paragraphs.length > 1) {
    return paragraphs.map((p) => p.trim()).filter((p) => p.length > 20)
  }

  // 2. Si hay párrafos muy largos, usar recursive split
  return recursiveSplitText(content, {
    maxSize: maxChunkSize,
    overlap,
    separators: ["\n\n", "\n", ". ", "! ", "? ", "; "],
  })
}

/**
 * Fragmenta texto preservando la estructura de tablas y listas.
 * Detecta si el contenido es una tabla (líneas con pipes | o tabs)
 * y evita romperlas.
 */
export function chunkPreservingStructure(content: string, maxChunkSize: number = 1000): string[] {
  // Detectar si contiene tablas
  const hasTable = content.includes("|") && content.split("\n").some((l) => l.includes("|") && l.split("|").length > 2)

  if (hasTable) {
    // Para tablas, dividir por grupos de filas sin romper una fila
    return chunkTableContent(content, maxChunkSize)
  }

  return chunkDocument(content, maxChunkSize)
}

/**
 * Fragmenta contenido que contiene tablas, asegurando que las filas
 * no se rompan entre chunks.
 */
function chunkTableContent(content: string, maxChunkSize: number): string[] {
  const lines = content.split("\n")
  const chunks: string[] = []
  let currentChunk = ""

  for (const line of lines) {
    const candidate = currentChunk ? currentChunk + "\n" + line : line

    if (candidate.length <= maxChunkSize) {
      currentChunk = candidate
    } else {
      if (currentChunk) chunks.push(currentChunk.trim())
      currentChunk = line
    }
  }

  if (currentChunk.trim()) {
    chunks.push(currentChunk.trim())
  }

  return chunks.filter((c) => c.length > 20)
}
