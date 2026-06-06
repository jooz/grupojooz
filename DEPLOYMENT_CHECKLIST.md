# 📋 Operaciones Post-Implementación

**Propósito:** Checklist de tareas manuales necesarias para activar completamente las Fases 1 y 2.

---

## 🔴 Fase 1: Tareas Pendientes

### 1.1 Migración de Base de Datos (Prisma)

Los cambios en `prisma/schema.prisma` (campo `schemaVersion` en Tenant y nuevo modelo `SchemaMigration`) deben aplicarse a PostgreSQL.

```bash
cd ~/joropeza/proyectos/grupojooz

# Opción A (desarrollo) — regenera tablas según schema
npx prisma db push

# Opción B (producción) — genera migración limpia
npx prisma migrate dev --name add_schema_versioning
```

**Verificación:**
- Revisar que el modelo `Tenant` tenga el campo `schemaVersion` (String, default "000")
- Revisar que exista el modelo `SchemaMigration` en la BD

### 1.2 Migración de Esquemas por Tenant

Ejecutar la migración inicial `001_initial_schema` en todos los tenants activos:

```bash
# 1. Verificar estado actual
npx tsx src/lib/tenant/migration-manager.ts --status

# 2. Aplicar migración inicial (crea tablas documents, usage_logs, chat_messages en cada esquema)
npx tsx src/lib/tenant/migration-manager.ts --run 001_initial_schema
```

**Qué hace:**
- Crea esquema `tenant_<slug>` por cada tenant que no lo tenga
- Crea tablas `documents`, `usage_logs`, `chat_messages` dentro de cada esquema
- Actualiza `schemaVersion` del tenant a `001_initial_schema`

### 1.3 Auditoría Anti-IDOR

Endpoints pendientes de revisión manual:

| Endpoint | Estado | Riesgo |
|----------|--------|--------|
| `api/v1/billing/*` | ⚠️ Sin auditar | Medio — datos de facturación |
| `api/v1/tenants/[slug]/users/[id]/route.ts` | ⚠️ Sin auditar | Alto — acceso a usuario específico |

Verificar que `requireTenantAccess()` está presente en estos endpoints.

### 1.4 Componente UI de "Cuota Agotada"

El `token-tracker.ts` ya bloquea llamadas cuando se excede el límite, pero falta el componente visual que:
- Muestre al usuario por qué su consulta fue rechazada
- Ofrezca enlace directo a la página de Billing

**Archivo pendiente:** `src/components/dashboard/quota-exhausted.tsx`

---

## 🟡 Fase 2: Tareas Pendientes

### 2.1 Activar Búsqueda Full-Text Search (FTS)

Ejecutar la migración que añade las columnas `tsvector` y los índices GIN:

```bash
npx tsx src/lib/tenant/migration-manager.ts --run 002_fts_search
```

**Qué hace:**
- Añade columna `search_vector` (tsvector) generada automáticamente en tablas `documents` y `chat_messages`
- Crea índices GIN para acelerar búsquedas FTS
- Los vectores se regeneran automáticamente al insertar/actualizar documentos

**Verificación:**
```sql
-- Conectarse a un tenant y verificar
SELECT search_vector FROM tenant_test.documents LIMIT 1;
-- Debe devolver un tsvector, no NULL
```

### 2.2 Probar Búsqueda Híbrida

Una vez activado FTS, probar que el pipeline híbrido funciona:

```bash
# Via API REST
curl -X POST http://localhost:3000/api/v1/rag/query \
  -H "Content-Type: application/json" \
  -H "Cookie: <session>" \
  -d '{"query": "normativa ambiental venezuela", "slug": "test"}'

# Verificar en la respuesta:
# "searchType": "hybrid_rrf"  → indica que FTS + Vector + RRF se usaron
# "chunksFiltered": N         → indica cuántos chunks filtró el re-ranker
```

### 2.3 Población de Chunks

Si hay documentos existentes que se subieron con el chunking viejo:
- No es necesario re-subirlos (el chunking mejorado aplica SOLO a documentos nuevos)
- Para re-indexar documentos antiguos, usar la UI de "Fragmentos" → botón "Re-indexar" en cada documento

---

## 📌 Resumen de Comandos

```bash
# === FASE 1 ===
# Aplicar cambios de esquema Prisma
npx prisma db push

# Migrar esquemas por tenant (tablas aisladas)
npx tsx src/lib/tenant/migration-manager.ts --run 001_initial_schema

# Verificar estado
npx tsx src/lib/tenant/migration-manager.ts --status

# === FASE 2 ===
# Activar búsqueda Full-Text Search
npx tsx src/lib/tenant/migration-manager.ts --run 002_fts_search
```
