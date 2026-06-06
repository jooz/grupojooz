# Fase 2: RAG Avanzado — PROGRESO ✅ COMPLETED

**Estado: 100% Completado** — Fecha: Junio 2026

## 2.1 Búsqueda Híbrida (BM25 + Vector) ✅

### Archivos creados:
- **`src/lib/ai/hybrid-search.ts`** — Motor de búsqueda híbrida completo:
  - `searchFTS()` — Full-Text Search PostgreSQL con `plainto_tsquery('spanish', ...)`
  - `searchVector()` — Búsqueda vectorial por similitud de cosenos (re-usa `generateEmbedding`)
  - `fuseRRF()` — Reciprocal Rank Fusion con k=60, pesos FTS/Vector 1:1
  - `hybridSearch()` — API unificada con fallback graceful (FTS caído? solo vectorial)
  - `rrfToChunkResults()` — Conversión a formato compatible con el pipeline existente

### Archivos modificados:
- **`src/lib/tenant/migration-manager.ts`** — Añadida migración `002_fts_search`:
  - Columna generada `search_vector tsvector` con `to_tsvector('spanish', ...)`
  - GIN index para acelerar búsquedas FTS
  - Aplicable por tenant: `npx tsx src/lib/tenant/migration-manager.ts --run 002_fts_search`
- **`src/lib/ai/rag-engine.ts`**:
  - `searchChunks()` ahora usa `hybridSearch()` con fallback a vector-only
  - Exporta `ChunkResult` type y `generateEmbedding()`

### Mejora clave:
Antes: solo búsqueda vectorial → "gaceta" y "ley" producían resultados diferentes aunque el usuario buscara exactamente "gaceta oficial"
Ahora: FTS captura el match exacto de keyword + Vector captura sinónimos → RRF fusiona ambos rankings

## 2.2 Pipeline de Re-Ranking ✅

### Archivos creados:
- **`src/lib/ai/re-ranker.ts`** — Pipeline de re-ranking post-recuperación:
  - `rerank()` — Puntaje compuesto con 4 señales:
    - Keyword Overlap (40%) — ¿el chunk contiene las palabras de la consulta?
    - Keyword Density (20%) — ¿qué tan denso en términos relevantes?
    - Exact Phrase Match (25%) — ¿coincidencia exacta de frase entrecomillada?
    - Title Match (15%) — ¿el título del documento contiene keywords?
  - `filterByRelevance()` — Filtra chunks con relevancia < threshold
  - `rerankerToSources()` — Convierte a formato de fuentes para el frontend

### Archivos modificados:
- **`src/app/api/v1/rag/query/route.ts`**:
  - El pipeline ahora es: Búsqueda Híbrida → Re-Ranking (4 señales) → Filtro → Top-K → Generación
  - Devuelve `searchType: "hybrid_rrf"` y `chunksFiltered: N` para métricas

### Mejora clave:
Antes: los chunks similares por vector pero semánticamente irrelevantes contaminaban el contexto
Ahora: se re-rankear con overlap de keywords y se filtran los que no pasan el threshold

## 2.3 Curaduría de Conocimiento ✅

### Archivos creados:
- **`src/app/api/v1/chunks/route.ts`** — API REST para chunks:
  - `GET /api/v1/chunks?documentId=X&page=1&limit=50` — Listar chunks (paginado)
  - `PUT /api/v1/chunks` — Re-indexar documento completo (regenera todos los chunks)
- **`src/app/api/v1/chunks/[id]/route.ts`** — `PATCH /api/v1/chunks/:id` — Editar contenido de un chunk
- **`src/components/dashboard/chunks-manager.tsx`** — Componente React:
  - Panel izquierdo: lista de documentos con conteo de chunks
  - Panel derecho: lista de chunks del documento seleccionado
  - Botón "Editar" en cada chunk → modal con Textarea para corregir contenido
  - Botón "Re-indexar" → regenera todos los chunks del documento
- **`src/app/app/[domain]/(app)/dashboard/chunks/page.tsx`** — Página Server Component

### Mejora clave:
Antes: los chunks eran intocables — si el splitter cortaba mal un artículo legal, no había forma de corregirlo sin re-subir el documento
Ahora: el admin puede editar fragmentos individuales, corregir cortes incorrectos, y re-indexar cuando sea necesario

## 2.4 Optimización de Ingesta ✅

### Archivos creados:
- **`src/lib/ai/recursive-splitter.ts`** — Fragmentación inteligente de texto:
  - `recursiveSplitText()` — Algoritmo recursivo que respeta:
    1. Párrafos (doble salto de línea) — prioridad máxima
    2. Oraciones (punto, exclamación, interrogación)
    3. Caracteres (último recurso)
  - `chunkDocument()` — Versión optimizada para pipeline RAG (max 1000 chars, overlap 150)
  - `chunkPreservingStructure()` — Detecta tablas (tuberías `|`) y evita romper filas
  - Límite de profundidad (10) para evitar loops infinitos

### Archivos modificados:
- **`src/lib/ai/rag-engine.ts`**:
  - `chunkText()` ahora delega en `chunkDocument()` del nuevo splitter
  - `indexDocumentChunks()` usa tamaño 1000 con overlap 150 (vs 500/50 anterior)
  - `reindexDocument()` — Nueva función para regenerar chunks de un documento existente

### Mejora clave:
Antes: `text.slice(0, size)` — corte ciego que partía artículos legales por la mitad
Ahora: split recursivo que preserva párrafos y oraciones — crítico para gacetas oficiales y documentos legales

---

## Resumen de archivos creados/modificados

| Archivo | Acción | Propósito |
|---------|--------|-----------|
| `src/lib/ai/hybrid-search.ts` | 🆕 Creado | Motor búsqueda híbrida FTS + Vector + RRF |
| `src/lib/ai/re-ranker.ts` | 🆕 Creado | Re-ranking con 4 señales de relevancia |
| `src/lib/ai/recursive-splitter.ts` | 🆕 Creado | Fragmentación recursiva respetando estructura |
| `src/lib/ai/rag-engine.ts` | 🔄 Actualizado | Integración hybrid search + recursive splitter |
| `src/lib/tenant/migration-manager.ts` | 🔄 Actualizado | Migración 002_fts_search añadida |
| `src/app/api/v1/rag/query/route.ts` | 🔄 Actualizado | Pipeline con re-ranker integrado |
| `src/app/api/v1/chunks/route.ts` | 🆕 Creado | API listar + re-indexar chunks |
| `src/app/api/v1/chunks/[id]/route.ts` | 🆕 Creado | API editar chunk individual |
| `src/components/dashboard/chunks-manager.tsx` | 🆕 Creado | UI de curaduría de fragmentos |
| `src/app/app/[domain]/(app)/dashboard/chunks/page.tsx` | 🆕 Creado | Página de gestión de fragmentos |
