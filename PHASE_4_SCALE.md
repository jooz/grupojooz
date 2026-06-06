# 🟢 FASE 4: Escalabilidad y Producto Final
**Objetivo:** Preparar la plataforma para despliegue masivo y crecimiento.

---

## 📦 Arquitectura Implementada

```
src/lib/ai/
├── embedding-provider.ts     ← Abstraction Layer (OpenAI / Ollama / HuggingFace)
└── license-validator.ts      ← Heartbeat JWT + Cache offline

src/lib/tenant/
└── canary-releases.ts        ← Feature Flags graduales por tenant

src/components/dashboard/
└── profitability-dashboard.tsx ← Feedback + Rentabilidad

src/app/api/v1/rag/feedback/
└── route.ts                  ← CRUD de feedback

src/components/admin/rag-chat.tsx ← 👍/👎 en cada respuesta

prisma/schema.prisma
├── model AIFeedback          ← Feedback de usuarios
└── model CanaryRelease       ← Canary flags

scripts/
└── deploy-schema.sh          ← Pipeline automatizado de BD
```

---

## 4.1 🏠 Soberanía de Datos y Despliegue Local
✅ **Completado**

| Ítem | Estado | Archivo |
|------|--------|---------|
| Soporte para embeddings locales (Ollama/LocalAI) | ✅ | `src/lib/ai/embedding-provider.ts` |
| Fallback automático a OpenAI si Ollama no responde | ✅ | `embedding-provider.ts` |
| Healthcheck de proveedor local | ✅ | `embedding-provider.ts` |
| Heartbeat JWT firmado para licencias Docker | ✅ | `src/lib/ai/license-validator.ts` |
| Cache offline — 7 días de gracia sin conexión | ✅ | `license-validator.ts` |
| Fingerprint de hardware (MAC + Machine ID) | ✅ | `license-validator.ts` |
| Bucket de embeddings por tenant (OpenAI vs On-Premise) | ✅ | `getConfigForTenant()` |

### Cómo usar embedding local:
```ts
import { setEmbeddingConfig } from "@/lib/ai/embedding-provider"

// Cambiar a Ollama
setEmbeddingConfig({
  provider: "ollama",
  model: "nomic-embed-text",
  baseUrl: "http://localhost:11434",
  dimensions: 768,
})
```

### Cómo usar el heartbeat:
```ts
import { startHeartbeatLoop, sendHeartbeat } from "@/lib/ai/license-validator"

// Iniciar loop de 24h
startHeartbeatLoop("tenant-123")

// O manual
const result = await sendHeartbeat("tenant-123")
result.license?.plan  // "enterprise"
```

---

## 4.2 🎯 Telemetría y Feedback Loop
✅ **Completado**

| Ítem | Estado | Archivo |
|------|--------|---------|
| Modelo `AIFeedback` en Prisma | ✅ | `prisma/schema.prisma` |
| API CRUD `/api/v1/rag/feedback` | ✅ | `src/app/api/v1/rag/feedback/route.ts` |
| Filtros por rating (+/-/neutro), rango de fechas, paginación | ✅ | `route.ts` |
| Botones 👍/👎 en cada respuesta del RAGChat | ✅ | `src/components/admin/rag-chat.tsx` |
| Estado de votación persistente por mensaje | ✅ | `feedbackState` en rag-chat |
| Dashboard de rentabilidad con métricas de feedback | ✅ | `src/components/dashboard/profitability-dashboard.tsx` |
| Filtro de feedback por tipo en dashboard | ✅ | `profitability-dashboard.tsx` |

### Flujo de feedback:
1. Usuario hace consulta → recibe respuesta del RAG
2. Aparecen botones 👍 ¿Fue útil? / 👎 al final de la respuesta
3. Al hacer clic, se envía POST a `/api/v1/rag/feedback`
4. El botón se marca como "Votado" y se deshabilita
5. Admin revisa feedback en Dashboard > Rentabilidad
6. Dashboard muestra tasa de aprobación, correcciones sugeridas, tendencias

### Tabla AIFeedback:
```
id              String   @id          ← PK
tenantId        String               ← FK → Tenant
userId          String?              ← Quién votó
messageId       String?              ← Mensaje original
query           String               ← Consulta del usuario
response        String               ← Respuesta de la IA
rating          Int                  ← 1 (👍) / 0 (neutro) / -1 (👎)
suggestedCorrection String?          ← Mejora sugerida por el usuario
sources         Json?                ← Fuentes citadas en la respuesta
createdAt       DateTime             ← Timestamp
```

---

## 4.3 🚀 Automatización de Deployment
✅ **Completado**

| Ítem | Estado | Archivo |
|------|--------|---------|
| Pipeline de despliegue de esquemas BD | ✅ | `scripts/deploy-schema.sh` |
| Backup automático pre-despliegue | ✅ | `deploy-schema.sh` |
| Dry-run mode para validar cambios | ✅ | `deploy-schema.sh --dry-run` |
| Health check post-despliegue | ✅ | `deploy-schema.sh` |
| Canary Releases por tenant | ✅ | `src/lib/tenant/canary-releases.ts` |
| 5 canarys predefinidos (RAG, embeddings, chunking, re-ranker, streamUI) | ✅ | `canary-releases.ts` |
| Middleware `withCanary()` para feature flags | ✅ | `canary-releases.ts` |

### Canary Releases disponibles:
| Tag | Descripción | Config Default |
|-----|-------------|----------------|
| `rag-hybrid-search-v2` | Búsqueda híbrida optimizada | topK:10, rrfK:60 |
| `embedding-ollama` | Embeddings Ollama local | model:"nomic-embed-text" |
| `chunking-recursive-v2` | Chunking recursivo adaptativo | maxSize:1500, overlap:200 |
| `re-ranker-cohere` | Re-ranking con Cohere | model:"rerank-multilingual-v3.0" |
| `stream-ui-v1` | Respuestas con componentes React | enabled:true |

### Uso:
```ts
import { setCanaryStatus, isCanaryEnabled, withCanary } from "@/lib/tenant/canary-releases"

// Activar canary para tenant específico
await setCanaryStatus("tenant-123", "rag-hybrid-search-v2", true, {
  topK: 5, // Config personalizada
})

// Verificar si está activo
const enabled = await isCanaryEnabled("tenant-123", "rag-hybrid-search-v2")

// Feature flag en código
const result = await withCanary(
  tenantId,
  "embedding-ollama",
  () => generateEmbedding(text, ollamaConfig),   // Versión canary
  () => generateEmbedding(text, openaiConfig)     // Versión normal
)
```

### Pipeline de BD:
```bash
# Ver estado
./scripts/deploy-schema.sh --status

# Modo dry-run
./scripts/deploy-schema.sh --dry-run

# Desplegar a todos los tenants
./scripts/deploy-schema.sh

# Desplegar solo un tenant
./scripts/deploy-schema.sh --tenant acme-corp
```

---

## 📋 Checklist para Producción

- [ ] Ejecutar `./scripts/deploy-schema.sh` en el servidor
- [ ] Verificar que `ai_feedback` y `canary_releases` existen en la BD pública
- [ ] Verificar que los seeds/triggers por tenant se ejecutan
- [ ] Configurar `EMBEDDING_PROVIDER_<TENANT_ID>` env vars para tenants On-Premise
- [ ] Configurar `LICENSE_SERVER_URL` para heartbeat de licencias
- [ ] Probar feedback 👍/👎 en chat
- [ ] Probar activación de canary desde admin
- [ ] Monitorear dashboard de rentabilidad
