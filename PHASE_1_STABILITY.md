# 🔴 FASE 1: Estabilidad Crítica y Seguridad
**Objetivo:** Eliminar puntos ciegos técnicos y asegurar el aislamiento de datos.

**Estado: ✅ IMPLEMENTADO (pendiente migración BD)**

---

## 1.1 Orquestación de Esquemas (Multi-tenancy Real)
- [x] **Crear `tenant-middleware.ts`** — Utilidad para cambiar el `search_path` de PostgreSQL dinámicamente según el tenant. Incluye `setTenantSchema()`, `resetToPublicSchema()`, `withTenantSchema()` (wrapper con restauración automática).
- [x] **Crear `migration-manager.ts`** — Script de migración en cascada para aplicar cambios de esquema a TODOS los tenants. Ejecutable vía CLI: `npx tsx src/lib/tenant/migration-manager.ts --status`
- [x] **Actualizar `schema.prisma`** — Añadido campo `schemaVersion` (default "000") a Tenant y nuevo modelo `SchemaMigration` para tracking de migraciones.
- [x] **Actualizar `multi-tenant.ts`** — Añadido versionado de esquema: `getLatestSchemaVersion()`, `updateTenantSchemaVersion()`, `getTenantMigrationStatus()`.

> ⚠️ **Pendiente manual:** Ejecutar `npx prisma db push` o `npx prisma migrate dev` para aplicar los cambios de esquema.

---

## 1.2 Blindaje de Seguridad (Anti-IDOR)
- [x] **Crear `require-tenant.ts`** — Utilidad de validación Anti-IDOR con funciones:
  - `requireTenantAccess(slug?)` — Verifica que el usuario pertenece al tenant especificado. SUPER_ADMIN tiene acceso total.
  - `guardTenantAccess(slug?)` — Middleware composable: retorna `NextResponse` de error o `null`.
  - `requireTenantContext()` — Verifica que el usuario tiene un tenantId válido.
- [x] **Actualizar rutas API protegidas:**
  - `api/v1/tenants/[slug]/route.ts` — PATCH/DELETE ahora validan acceso al tenant
  - `api/v1/tenants/[slug]/users/route.ts` — GET/POST ahora validan acceso al tenant
  - `api/v1/documents/route.ts` — GET/POST ahora usan `requireTenantContext()`
  - `api/v1/documents/[id]/route.ts` — GET/PATCH/DELETE ahora validan acceso al tenant del documento
  - `api/v1/rag/query/route.ts` — Validación de tenantSlug contra slug en request

> ⚠️ **Pendiente:** Auditoría manual de endpoints restantes — `api/v1/billing/*`, `api/v1/tenants/[slug]/users/[id]/route.ts`

---

## 1.3 Control de Costos y Cuotas Reactivo
- [x] **Crear `token-tracker.ts`** — Interceptor de cuotas con hard-limit:
  - `checkHardLimit()` — Bloquea ANTES de la llamada si el límite se excedió
  - `estimateTokens()` — Estima tokens según texto (español = multipl. 2)
  - `calculateCost()` — Calcula costo según modelo (soporta embedding, gpt-4o-mini, gpt-4o)
  - `deductTokens()` — Descuenta y registra en transacción atómica
  - `withTokenGuard()` — Wrapper completo: verifica → ejecuta → descuenta
- [x] **Actualizar `rag/query/route.ts`** — Ahora usa `checkHardLimit()` preventivo antes de la llamada y `deductTokens()` post-ejecución.

> ⚠️ **Futuro:** Crear componente UI de "Cuota Agotada" con enlace directo a Billing.

---

## 📋 Resumen de Archivos Creados/Modificados

| Archivo | Acción |
|---|---|
| `src/lib/tenant/tenant-middleware.ts` | ✅ NUEVO — search_path dinámico |
| `src/lib/tenant/migration-manager.ts` | ✅ NUEVO — migraciones en cascada |
| `src/lib/tenant/require-tenant.ts` | ✅ NUEVO — validación Anti-IDOR |
| `src/lib/ai/token-tracker.ts` | ✅ NUEVO — hard-limit de tokens |
| `prisma/schema.prisma` | ✅ MODIFICADO — schemaVersion + SchemaMigration |
| `src/lib/tenant/multi-tenant.ts` | ✅ MODIFICADO — versionado de esquemas |
| `src/app/api/v1/tenants/[slug]/route.ts` | ✅ MODIFICADO — Anti-IDOR |
| `src/app/api/v1/tenants/[slug]/users/route.ts` | ✅ MODIFICADO — Anti-IDOR |
| `src/app/api/v1/documents/route.ts` | ✅ MODIFICADO — requireTenantContext |
| `src/app/api/v1/documents/[id]/route.ts` | ✅ MODIFICADO — Anti-IDOR |
| `src/app/api/v1/rag/query/route.ts` | ✅ MODIFICADO — Token tracker + Anti-IDOR |

---

## 🔜 Próximo Paso Recomendado

Una vez aplicada la migración de BD (`npx prisma db push`), se recomienda:

1. Verificar `npx tsx src/lib/tenant/migration-manager.ts --status` para confirmar versionado
2. Ejecutar migración inicial: `npx tsx src/lib/tenant/migration-manager.ts --run 001_initial_schema`
3. Proceder con **PHASE_2_RAG.md** (búsqueda híbrida BM25 + vector)
