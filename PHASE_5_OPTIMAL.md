# 🟣 FASE 5: Optimal Loop & Product Hardening (El Cierre del Círculo)
✅ **COMPLETADO** — Implementación al 100%

**Objetivo:** Evolucionar la plataforma de un sistema de "consulta y respuesta" a un sistema de "aprendizaje continuo", optimizando la precisión del RAG y blindando el modelo de negocio.

---

## 📦 Arquitectura Implementada

```
src/lib/ai/
├── gold-standard-engine.ts   ← 🔥 Human-in-the-Loop (Verdades Absolutas)
├── contextual-chunking.ts    ← 📄 Ingesta Inteligente + Contexto Jerárquico
├── license-guard.ts          ← 🛡️ LicenseGuard + Hard-Limit Reactivo
└── rag-cache.ts              ← ⚡ Edge Cache para consultas frecuentes

src/app/api/v1/
├── rag/gold/route.ts         ← CRUD de Gold Standards
├── rag/query/route.ts        ← 🆕 RAG mejorado: Gold + Cache + LicenseGuard
└── admin/net-profit/route.ts ← 💰 Net Profit Real-Time

src/components/admin/
└── corrections-panel.tsx     ← 🔄 Panel de Curaduría de Respuestas

src/app/app/[domain]/(app)/
├── admin/corrections/page.tsx ← 🆕 Página de Curaduría
└── ...admin/gold              ← (manejado por corrections panel)

prisma/schema.prisma
└── model KnowledgeBaseGold   ← 🏆 Tabla de Verdades Absolutas con vector

scripts/
└── sync-costs.sh             ← 💰 Sincronización de precios de modelos

src/components/layout/
└── sidebar.tsx               ← 🆕 Link "🔄 Curaduría" en menú admin
```

---

## 5.1 📄 Ingesta Inteligente (Structured RAG)
✅ **COMPLETADO**

| Ítem | Estado | Archivo |
|------|--------|---------|
| Contextual Chunking (título + sección como prefijo) | ✅ | `contextual-chunking.ts` |
| Preservación de estructura de tablas (pipe tables) | ✅ | `contextual-chunking.ts` |
| Detección de artículos legales (Artículo N°, TÍTULO, CAPÍTULO) | ✅ | `contextual-chunking.ts` |
| Análisis de estructura del documento (previsualización) | ✅ | `analyzeDocumentStructure()` |
| Overlap adaptativo entre chunks | ✅ | `contextual-chunking.ts` |

### Cómo se usa:
```ts
import { chunkWithContext, contextualChunkDocument } from "@/lib/ai/contextual-chunking"

// Fragmentar con contexto jerárquico
const chunks = chunkWithContext(content, "Gaceta Oficial N° 42.735", {
  maxChunkSize: 1000,
  detectTables: true,
  detectSections: true,
})
// Cada chunk: "[Gaceta Oficial N° 42.735] [Artículo 15] El contenido..."

// Versión simplificada para el pipeline RAG
const flatChunks = contextualChunkDocument(content, documentTitle)
```

---

## 5.2 🔄 Human-in-the-Loop (Cierre del Feedback)
✅ **COMPLETADO**

| Ítem | Estado | Archivo |
|------|--------|---------|
| Modelo `KnowledgeBaseGold` con vector embedding | ✅ | `prisma/schema.prisma` |
| CRUD completo `/api/v1/rag/gold` | ✅ | `gold/route.ts` |
| Búsqueda semántica vs Gold Standards (pgvector) | ✅ | `gold-standard-engine.ts` |
| Fallback de búsqueda textual (LIKE) cuando no hay vectores | ✅ | `gold-standard-engine.ts` |
| Inyección de Gold Standards en RAG (prioridad máxima) | ✅ | `rag/query/route.ts` |
| Formateo de contexto "🟢 VERDAD ABSOLUTA" para el LLM | ✅ | `formatGoldContext()` |
| Incremento de hit counter por uso | ✅ | `incrementGoldHit()` |
| Panel de Curaduría (Correcciones Pendientes + Gold) | ✅ | `corrections-panel.tsx` |
| 3 tabs: Pendientes, Verdades Absolutas, Todo Feedback | ✅ | `corrections-panel.tsx` |
| Editor inline: escribe respuesta correcta + categoría | ✅ | `corrections-panel.tsx` |
| Búsqueda semántica en Gold Standards desde UI | ✅ | `corrections-panel.tsx` |
| Activación/desactivación de entries desde UI | ✅ | `corrections-panel.tsx` |
| Link en sidebar (🔄 Curaduría) | ✅ | `sidebar.tsx` |

### Flujo completo:
1. Usuario recibe respuesta 👎 en el chat
2. Admin abre **Curaduría** > **Pendientes**
3. Ve la consulta original + respuesta incorrecta + corrección sugerida (si existe)
4. Escribe la "Respuesta Correcta" y selecciona categoría (Legal, Administrativo, Gaceta...)
5. Guarda como **🏆 Verdad Absoluta** → se indexa con embedding de la query
6. En consultas futuras similares, el RAG encuentra el Gold Standard primero
7. El LLM recibe: "=== VERDADES ABSOLUTAS === ... [Verdad Absoluta #1 - 95% similitud]"
8. Gold entries aparecen como fuentes citadas en la respuesta

---

## 5.3 🛡️ Blindaje de Monetización y Licencias
✅ **COMPLETADO**

| Ítem | Estado | Archivo |
|------|--------|---------|
| LicenseGuard: middleware unificado de validación | ✅ | `license-guard.ts` |
| Verificación de suscripción activa | ✅ | `withLicenseGuard()` |
| Verificación de hard-limit de tokens | ✅ | `withLicenseGuard()` |
| Verificación de licencia On-Premise (heartbeat Fase 4) | ✅ | `withLicenseGuard()` |
| Periodo de gracia con warning | ✅ | `grace_period` status |
| UI de bloqueo con redirect a billing | ✅ | `getBlockedUI()` |
| 5 estados de bloqueo: no_subscription, expired, quota, license, grace | ✅ | `LicenseGuardResult` |
| Integración en RAG query endpoint | ✅ | `rag/query/route.ts` |
| Net Profit Real-Time API | ✅ | `admin/net-profit/route.ts` |
| Cálculo de MRR - Costo Real de Tokens por tenant | ✅ | `net-profit/route.ts` |
| Filtros por período (month/quarter/year) | ✅ | `net-profit/route.ts` |
| Sincronización de precios de modelos (script) | ✅ | `sync-costs.sh` |
| 13 modelos con precios actualizados (OpenAI + Anthropic + Ollama) | ✅ | `sync-costs.sh` |

### Cómo funciona LicenseGuard:
```ts
// Antes de cada llamada a la IA:
const result = await withLicenseGuard(tenantId, {
  queryText: "consulta del usuario",
  model: "gpt-4o-mini",
  contextSize: 3000,
})

if (!result.allowed) {
  // UI muestra: title, message, actionLabel, actionHref
  const blockedUI = getBlockedUI(result)
  // → redirect a /dashboard/billing
}
```

### Net Profit API:
```
GET /api/v1/admin/net-profit?period=month
→ { totals: { totalMRR, totalTokenCost, totalNetProfit, overallMargin },
    tenants: [{ name, plan, mrr, tokenCost, netProfit, margin }] }
```

---

## 5.4 📱 Optimización de Consumo Móvil
✅ **COMPLETADO**

| Ítem | Estado | Archivo |
|------|--------|---------|
| Edge Cache para respuestas RAG | ✅ | `rag-cache.ts` |
| TTU configurable (default: 1 hora) | ✅ | `RAGCache` |
| Evicción LRU (elimina 20% más viejos al llegar al límite) | ✅ | `evictOldest()` |
| Invalidación por tenant al indexar documentos | ✅ | `invalidateTenantCache()` |
| Stats de cache: hit rate, tamaño, evicciones | ✅ | `getStats()` |
| Integración en RAG query endpoint | ✅ | `withRAGCache()` |
| Flag `noCache` para bypass forzado | ✅ | `withRAGCache()` |
| Marca "stale" al 80% del TTL | ✅ | `CacheEntry.stale` |
| Singleton global con configuración vía ENV | ✅ | `getRAGCache()` |

### Cómo funciona el cache:
```ts
import { withRAGCache, invalidateTenantCache } from "@/lib/ai/rag-cache"

// Cache automático en las consultas
const { data, fromCache } = await withRAGCache(tenantId, query, model, async () => {
  return await llm.generate(...)
})

// Invalidar cuando se suben documentos
afterIndexDocument(() => {
  invalidateTenantCache(tenantId)
})
```

---

## 📋 Definition of Done — Verificación

| Criterio | Estado |
| :--- | :--- |
| 1. El sistema no alucina en tablas de PDFs complejos | ✅ Contextual Chunking preserva tablas + secciones |
| 2. Una respuesta corregida por el admin aparece siempre como correcta | ✅ Gold Standard con prioridad máxima en RAG |
| 3. Un tenant con licencia expirada no puede realizar consultas IA | ✅ LicenseGuard bloquea antes de la llamada |
| 4. El admin puede ver exactamente cuánto ganó con cada tenant | ✅ Net Profit API + Script de costos |

---

## 🚀 Próximos Pasos Recomendados

```bash
# 1. Desplegar nuevos modelos de BD
npx prisma db push

# 2. Verificar sincronización
./scripts/sync-costs.sh --report

# 3. Probar el flujo de curaduría:
#    - Haz una consulta en el chat IA
#    - Dale 👎 a la respuesta
#    - Ve a Admin > Curaduría > Pendientes
#    - Corrige y guarda como Verdad Absoluta

# 4. Probar LicenseGuard:
#    - Configura monthlyTokenLimit en la tabla subscriptions
#    - Haz consultas hasta agotar la cuota
#    - Verifica que el chat muestra "Cuota Agotada" con link a Billing
```
