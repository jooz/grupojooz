# 🔍 Auditoría de Producción — Grupo Jooz SaaS B2G

**Fecha:** 2026-06-05  
**Comparación:** `AGENTS.md` (Blueprint) vs. Código Actual

---

## 📊 Resumen Ejecutivo

| Categoría | Estado | Completitud |
|---|---|---|
| Arquitectura Monorepo (Turborepo) | 🔴 No implementado | 0% |
| Multi-Tenancy (Esquemas PostgreSQL) | 🟡 Parcial | 45% |
| Autenticación y Roles | 🟡 Parcial | 55% |
| Motor RAG / IA | 🟢 Avanzado | 70% |
| Créditos / Billing / Stripe | 🟡 Parcial | 35% |
| Licenciamiento On-Premise | 🟡 Parcial | 50% |
| Feature Toggles | 🟡 Parcial | 40% |
| Middleware de Dominio (Next.js) | 🔴 Inexistente | 0% |
| Despliegue Docker / Hybrid | 🔴 Inexistente | 0% |
| UI/UX y Design System | 🟡 Parcial | 50% |
| API Móvil (React Native) | 🟡 Parcial | 30% |
| Testing y CI/CD | 🔴 Inexistente | 0% |
| Seguridad de Producción | 🔴 Crítico | 10% |

> [!CAUTION]
> **El proyecto NO está listo para producción.** Hay brechas críticas en seguridad, middleware, y arquitectura que deben resolverse antes de cualquier despliegue real.

---

## 1. 🏗️ Arquitectura Monorepo (Turborepo)

### Estado Actual
El proyecto es un **Next.js monolítico plano** — todo vive en una sola carpeta `src/` sin Turborepo.

### Lo que Falta

| # | Ítem | Prioridad | Descripción |
|---|---|---|---|
| 1.1 | Migrar a Turborepo | 🔴 Alta | No existe `turbo.json`, `pnpm-workspace.yaml`, ni estructura `apps/` + `packages/`. El blueprint lo define como obligatorio. |
| 1.2 | Separar paquetes compartidos | 🔴 Alta | `packages/db` (Prisma), `packages/ui` (Shadcn), `packages/config` (ESLint, TS), `packages/ai` (RAG engine). |
| 1.3 | App web separada | 🟡 Media | `apps/web` para el SaaS principal, `apps/admin` para Super Admin (opcional). |
| 1.4 | Shared types package | 🟡 Media | Los tipos en `src/types/index.ts` deberían vivir en `packages/types`. |

> [!IMPORTANT]
> La migración a Turborepo es estratégica pero **puede diferirse** si el equipo es pequeño. Sin embargo, rompe la directriz del AGENTS.md y dificulta escalar a apps móviles.

---

## 2. 🏢 Multi-Tenancy

### Lo que Existe ✅
- Modelo `Tenant` con slug, esquema, colores, módulos
- `multi-tenant.ts`: crear/eliminar esquemas PostgreSQL, seed de tablas
- `tenant-middleware.ts`: `SET search_path` dinámico, `withTenantSchema()` wrapper
- `SchemaMigration` tracking con versionado
- `feature-flags.ts`: `isModuleEnabled()`, `requireModule()`

### Lo que Falta

| # | Ítem | Prioridad | Descripción |
|---|---|---|---|
| 2.1 | **Middleware de Next.js (`middleware.ts`)** | 🔴 Crítica | **NO EXISTE** el archivo `middleware.ts` en la raíz. Sin esto, no hay resolución automática de tenant por dominio/subdominio. Es el corazón del multi-tenancy según el blueprint. |
| 2.2 | Resolución por subdominio dinámico | 🔴 Crítica | `[tenant].grupojooz.com` no funciona. No hay lógica para extraer el tenant del hostname en el Edge. |
| 2.3 | Resolución por dominio custom (CNAME) | 🔴 Crítica | No hay lookup de `customDomain` en la tabla `Tenant`. |
| 2.4 | Inyección de marca blanca | 🟡 Media | `branding-config.tsx` existe como componente admin, pero no hay inyección automática de CSS vars por tenant. |
| 2.5 | Pool de conexiones por tenant | 🟡 Media | `SET search_path` usa una sola conexión Prisma global — riesgo de **contaminación de esquema entre requests concurrentes**. En producción necesita `@prisma/client` con `$extends()` o connection pooling aislado (ej. PgBouncer transaction mode). |
| 2.6 | Seed completo de esquemas | 🟡 Media | `seedTenantSchema()` solo crea 3 tablas (documents, usage_logs, chat_messages) — faltan las demás (document_chunks, feedback, etc.). |

> [!WARNING]
> El `SET search_path` con Prisma global es un **riesgo de seguridad grave** en producción. Dos requests concurrentes pueden leer datos del tenant incorrecto si comparten la misma conexión del pool.

---

## 3. 🔐 Autenticación y Roles

### Lo que Existe ✅
- NextAuth v5 con Credentials provider
- JWT strategy con `role`, `tenantId`, `tenantSlug` en token
- `PrismaAdapter` configurado
- Validación Zod del login
- `hashPassword()` con bcrypt (factor 12)
- Roles: `SUPER_ADMIN`, `ADMIN`, `EDITOR`, `CITIZEN`
- Pages configuradas (`/login`, `/register`)

### Lo que Falta

| # | Ítem | Prioridad | Descripción |
|---|---|---|---|
| 3.1 | OAuth providers | 🟡 Media | Solo Credentials — no hay Google, Microsoft, ni otros SSO. Para gobierno, SAML/OAuth institucional es clave. |
| 3.2 | Role-Based Access Control (RBAC) middleware | 🔴 Alta | No hay `requireRole('SUPER_ADMIN')` wrapper para proteger rutas/API. Cualquier usuario autenticado puede acceder a todo. |
| 3.3 | Route protection | 🔴 Alta | Sin `middleware.ts`, las rutas `/app/[domain]/(app)/admin/*` no están protegidas. |
| 3.4 | CSRF protection | 🟡 Media | NextAuth maneja parte, pero los Server Actions custom no validan CSRF. |
| 3.5 | Rate limiting en login | 🔴 Alta | Sin rate limiting, el endpoint de auth es vulnerable a brute force. |
| 3.6 | Password reset flow | 🟡 Media | No existe flujo de "olvidé mi contraseña" ni envío de emails. |
| 3.7 | Email verification | 🟡 Media | `emailVerified` existe en el schema pero no se usa. |
| 3.8 | Session invalidation | 🟡 Media | No hay forma de cerrar sesión en todos los dispositivos. |

---

## 4. 🧠 Motor RAG e IA

### Lo que Existe ✅
- `rag-engine.ts`: embedding con `text-embedding-3-small`, chunking, búsqueda vectorial
- `hybrid-search.ts`: FTS + Vector + RRF fusion
- `recursive-splitter.ts`: chunking recursivo preservando estructura
- `contextual-chunking.ts`: chunking contextual avanzado
- `re-ranker.ts`: re-ranking de resultados
- `rag-cache.ts`: cache de consultas RAG
- `gold-standard-engine.ts`: knowledge base gold standard
- `token-tracker.ts`: hard-limit, deduction, cost calculation
- `embedding-provider.ts`: provider abstraction
- Modelos de costo para `gpt-4o`, `gpt-4o-mini`, `text-embedding-3-small`
- API routes: `/api/v1/rag/query`, `/api/v1/rag/feedback`, `/api/v1/rag/gold`

### Lo que Falta

| # | Ítem | Prioridad | Descripción |
|---|---|---|---|
| 4.1 | **OCR de PDFs** | 🔴 Alta | El blueprint dice "Subida de PDF → OCR". No hay procesamiento de PDF. Necesita `pdf-parse`, `tesseract.js` o servicio OCR externo. |
| 4.2 | Upload de archivos (PDF/DOCX) | 🔴 Alta | No existe endpoint ni UI para subir archivos. Solo inserción manual de texto. |
| 4.3 | BYOK (Bring Your Own Key) | 🟡 Media | No hay soporte para claves API propias del cliente. Necesita encriptación simétrica en BD (AES-256). |
| 4.4 | Vercel AI SDK streaming | 🟡 Media | `ai` package instalado pero no hay streaming en la respuesta generativa. |
| 4.5 | Tool Calling / Structured Outputs | 🟡 Media | Vercel AI SDK 6 soporta esto pero no se usa. |
| 4.6 | `OPENAI_API_KEY` en `.env` | 🔴 Crítica | **No existe en `.env`**. El motor RAG no puede funcionar sin API key. |
| 4.7 | Embeddings batch processing | 🟡 Media | La indexación procesa chunks secuencialmente. Para documentos grandes, necesita batching con rate limiting. |

---

## 5. 💳 Créditos, Billing y Suscripciones

### Lo que Existe ✅
- Modelo `Subscription` con planes (FREE → GOVERNMENT), tokens, MRR
- `token-tracker.ts` con `checkHardLimit()`, `deductTokens()`, `withTokenGuard()`
- `license-guard.ts` con `withLicenseGuard()` (valida suscripción + tokens + licencia)
- `getBlockedUI()` para componentes de bloqueo frontend
- API routes: `/api/v1/billing/checkout`, `/api/v1/billing/subscription`
- Campos Stripe: `stripeCustomerId`, `stripeSubscriptionId`

### Lo que Falta

| # | Ítem | Prioridad | Descripción |
|---|---|---|---|
| 5.1 | **Integración real con Stripe** | 🔴 Crítica | Los campos existen en el schema pero **no hay código Stripe**. Falta: checkout session, webhooks, portal de cliente, manejo de eventos. No está en `package.json`. |
| 5.2 | Webhook de Stripe | 🔴 Crítica | Sin webhook, no se actualizan suscripciones automáticamente. |
| 5.3 | Reset mensual de tokens | 🔴 Alta | `tokensUsed` nunca se resetea. Necesita un cron job o trigger en `currentPeriodStart`. |
| 5.4 | Página de pricing | 🟡 Media | El landing tiene link a "Pricing" pero la sección no existe. |
| 5.5 | Dashboard de billing para tenant | 🟡 Media | La ruta existe pero falta el componente de visualización de uso y upgrade. |
| 5.6 | Invoices/Facturas | 🟡 Media | Sin generación de facturas en PDF (relevante para gobierno). |

---

## 6. 📜 Licenciamiento On-Premise (Phone Home)

### Lo que Existe ✅
- `license-validator.ts`: heartbeat JWT, hw fingerprint, cache local
- `license-guard.ts`: integración con el guardia de licencia
- Grace period de 7 días
- `startHeartbeatLoop()` para heartbeats periódicos

### Lo que Falta

| # | Ítem | Prioridad | Descripción |
|---|---|---|---|
| 6.1 | Servidor de licencias | 🟡 Media | El código del cliente existe, pero **no hay servidor** que reciba heartbeats (`license.grupojooz.com`). |
| 6.2 | Bloqueo real de escritura | 🟡 Media | El blueprint dice "se bloquea el panel administrativo pero se mantiene lectura". Esto no está implementado — solo retorna error JSON. |
| 6.3 | Encriptación de claves | 🟡 Media | `LICENSE_SECRET` es hardcoded como fallback. Necesita rotación segura. |

---

## 7. 🚦 Feature Toggles

### Lo que Existe ✅
- `modulesEnabled` como JSON string en `Tenant` (`["gov","rag"]`)
- `feature-flags.ts` con `isModuleEnabled()` y `requireModule()`
- `canary-releases.ts` para releases graduales
- Modelo `CanaryRelease` en BD

### Lo que Falta

| # | Ítem | Prioridad | Descripción |
|---|---|---|---|
| 7.1 | UI de activación de módulos | 🟡 Media | `tenants-table.tsx` parece mostrar tenants, pero no hay UI para toggle de módulos por tenant. |
| 7.2 | Guard en rutas de frontend | 🔴 Alta | `requireModule()` existe pero **no se usa en ningún layout/page**. Un tenant sin módulo "education" aún puede acceder a esas rutas. |
| 7.3 | Guard en API routes | 🔴 Alta | Los endpoints de API no verifican feature flags antes de ejecutar. |
| 7.4 | Módulos faltantes | 🟡 Media | Solo "gov" y "rag" como defaults. No hay código para "education", "commerce", "messaging". |

---

## 8. 🌐 Middleware de Next.js (Punto Crítico)

> [!CAUTION]
> **Este es el componente más crítico que falta.** Sin `middleware.ts`, toda la arquitectura multi-tenant, la resolución de dominios, y la protección de rutas es inexistente.

### Lo que Falta

| # | Ítem | Prioridad | Descripción |
|---|---|---|---|
| 8.1 | `middleware.ts` en raíz del proyecto | 🔴 Bloqueante | Debe resolver tenant por: hostname → subdominio → customDomain. |
| 8.2 | Rewrites a `[domain]` routes | 🔴 Bloqueante | Mapear `alcaldia.grupojooz.com/dashboard` → `/app/alcaldia/dashboard`. |
| 8.3 | Headers de tenant | 🔴 Bloqueante | Inyectar `x-tenant-id`, `x-tenant-slug` en headers para que Server Components los lean. |
| 8.4 | Protección de rutas auth | 🔴 Bloqueante | Redirigir a login si no hay sesión en rutas protegidas. |
| 8.5 | Rate limiting básico | 🟡 Media | Al menos para endpoints de auth y API. |

---

## 9. 🐳 Despliegue Docker / Híbrido

### Lo que Falta

| # | Ítem | Prioridad | Descripción |
|---|---|---|---|
| 9.1 | `Dockerfile` | 🔴 Alta | No existe. Necesita multi-stage build con `output: 'standalone'`. |
| 9.2 | `docker-compose.yml` | 🔴 Alta | Para On-Premise: Next.js + PostgreSQL + Redis (cache). |
| 9.3 | `output: 'standalone'` en `next.config.mjs` | 🔴 Alta | Requerido para imágenes Docker optimizadas. Falta. |
| 9.4 | `.dockerignore` | 🟡 Media | Para excluir node_modules, .next, etc. |
| 9.5 | Health check endpoint | 🟡 Media | `/api/health` para orquestadores (K8s, Docker). |
| 9.6 | Variables de entorno productivas | 🔴 Alta | `.env` tiene contraseña `123456` y secret `super-secret-key-change-in-production`. |

---

## 10. 🎨 UI/UX y Design System

### Lo que Existe ✅
- Design system completo en `globals.css` (599 líneas de tokens, utilidades, animaciones)
- Paleta corporativa Deep Purple / Chrome Silver bien definida
- Componentes Shadcn: 21 componentes UI (button, card, dialog, table, etc.)
- Layout shell: sidebar, top-nav, mobile support
- Dashboard components: charts, metrics, profitability
- Admin components: RAG chat, corrections panel, knowledge dropzone
- Landing page con grid bento y glows
- Tipografía: Plus Jakarta Sans, Space Grotesk, JetBrains Mono

### Lo que Falta

| # | Ítem | Prioridad | Descripción |
|---|---|---|---|
| 10.1 | **Landing page incompleta** | 🟡 Media | No hay secciones de Pricing, Testimonials, FAQ, CTA final. Los links del nav (#) no van a ningún lado. |
| 10.2 | Magic UI / Aceternity UI | 🟡 Media | El blueprint los exige para impacto visual. No están instalados ni usados. |
| 10.3 | Responsive testing | 🟡 Media | La landing y el dashboard necesitan QA en móvil. |
| 10.4 | Skeleton loaders | 🟡 Baja | `skeleton.tsx` existe pero `loading.tsx` es genérico. Necesita skeletons específicos por sección. |
| 10.5 | Empty states | 🟡 Baja | Sin datos, las tablas deben mostrar estados vacíos informativos. |
| 10.6 | Favicon e iconos | 🟡 Media | Se referencia `favicon.ico` pero no se confirma que exista en `/public`. |
| 10.7 | SEO pages | 🟡 Media | Metadata solo en root layout. Falta por página (dashboard, admin, etc.). |

---

## 11. 📱 API para Aplicaciones Móviles

### Lo que Existe ✅
- API v1 routes: `/api/v1/rag/*`, `/api/v1/documents/*`, `/api/v1/tenants/*`, `/api/v1/usage/*`, `/api/v1/billing/*`, `/api/v1/admin/*`, `/api/v1/chunks/*`

### Lo que Falta

| # | Ítem | Prioridad | Descripción |
|---|---|---|---|
| 11.1 | JWT auth para mobile | 🔴 Alta | El blueprint pide JWT para persistencia de sesión móvil. NextAuth usa cookies — necesita un endpoint `/api/v1/auth/token` que emita JWT Bearer. |
| 11.2 | Header `x-tenant-id` | 🟡 Media | Los endpoints no parsean tenant de headers — confían en sesión de cookies. |
| 11.3 | API documentation (OpenAPI/Swagger) | 🟡 Media | Sin documentación, los desarrolladores móviles no saben qué consumir. |
| 11.4 | API versioning robusta | 🟡 Media | `v1` existe pero sin estrategia de deprecación. |
| 11.5 | CORS configuration | 🔴 Alta | Sin configuración CORS, las apps móviles no pueden consumir la API. |

---

## 12. 🧪 Testing y CI/CD

### Lo que Falta

| # | Ítem | Prioridad | Descripción |
|---|---|---|---|
| 12.1 | Unit tests | 🔴 Alta | **Cero tests.** Ni siquiera está configurado un framework (Jest, Vitest). |
| 12.2 | Integration tests | 🔴 Alta | El motor RAG y el tenant isolation necesitan tests de integración. |
| 12.3 | E2E tests | 🟡 Media | Playwright o Cypress para flujos críticos (login, RAG query, tenant switch). |
| 12.4 | CI pipeline | 🔴 Alta | Sin GitHub Actions ni equivalente. |
| 12.5 | Linting/Formatting | 🟡 Media | `next lint` existe pero sin ESLint config custom. No hay Prettier. |
| 12.6 | Pre-commit hooks | 🟡 Media | Sin Husky ni lint-staged. |

---

## 13. 🔒 Seguridad de Producción

> [!CAUTION]
> Las siguientes son vulnerabilidades que **bloquean** cualquier despliegue a producción.

| # | Ítem | Prioridad | Descripción |
|---|---|---|---|
| 13.1 | `.env` con secretos hardcoded | 🔴 Bloqueante | `AUTH_SECRET="super-secret-key-change-in-production"`, DB password `123456`. |
| 13.2 | Sin `.env.example` | 🔴 Alta | Sin referencia de variables necesarias para otros devs. |
| 13.3 | SQL injection en `$executeRawUnsafe` | 🔴 Alta | Aunque hay sanitización regex, `$executeRawUnsafe` con interpolación de strings es riesgoso. Preferir `$executeRaw` con tagged template. |
| 13.4 | Sin rate limiting global | 🔴 Alta | La API es vulnerable a DDoS y abuso. |
| 13.5 | Sin CSP headers | 🟡 Media | Falta Content Security Policy en `next.config.mjs`. |
| 13.6 | Sin validación Zod en todos los endpoints | 🟡 Media | Solo el login valida con Zod. Los demás endpoints probablemente reciben datos sin validar. |
| 13.7 | `OPENAI_API_KEY` no protegida | 🔴 Alta | Sin key, sin servicio. Con key sin rate limiting, riesgo de facturación masiva. |
| 13.8 | Sin logging estructurado | 🟡 Media | Solo `console.log/warn`. Necesita Pino, Winston, o similar con contexto de tenant. |

---

## 14. 📦 Módulos de Negocio Faltantes

Según el blueprint, estos módulos debían existir:

| Módulo | Estado | Descripción |
|---|---|---|
| Gobierno (Gob) | 🔴 No existe | Gacetas Oficiales, decretos, reportes ciudadanos — sin tablas, sin API, sin UI. |
| Educación (Edu) | 🔴 No existe | Notas, matrículas, mensajería a representantes — nada implementado. |
| Agenda/Mensajería | 🔴 No existe | Directorio, envío masivo SMS/WhatsApp. Sin Twilio ni WhatsApp Business. |
| Motor RAG | 🟢 Existe | Implementado con búsqueda híbrida y re-ranking. |

---

## 🗺️ Roadmap Sugerido de Implementación

### Fase 0 — Fundaciones (1-2 semanas) 🔴
> Sin esto, nada más funciona correctamente.

1. Crear `middleware.ts` (resolución de tenant + protección de rutas)
2. Asegurar `.env` (secrets reales, `.env.example`)
3. Agregar `OPENAI_API_KEY` y `STRIPE_SECRET_KEY`
4. Fix SQL injection: migrar a `$executeRaw` tagged templates
5. Implementar RBAC middleware (`requireRole()`)
6. Configurar CORS

### Fase 1 — Core SaaS (2-3 semanas) 🟡
> Funcionalidad mínima para un piloto.

1. Integración Stripe (checkout, webhooks, portal)
2. Feature toggle guards en rutas y API
3. Upload de PDFs + OCR básico
4. Cron de reset mensual de tokens
5. Página de pricing
6. Password reset flow
7. Proteger tenant schema isolation (pgBouncer o Prisma extends)

### Fase 2 — Producción (2-3 semanas)
1. Dockerfile + docker-compose
2. `output: 'standalone'`
3. Health check endpoint
4. Logging estructurado
5. Rate limiting (upstash/ratelimit)
6. Unit + Integration tests básicos
7. CI/CD pipeline (GitHub Actions)

### Fase 3 — Módulos de Negocio (4-6 semanas)
1. Módulo Gobierno: gacetas, decretos, reportes
2. Módulo Educación: notas, matrículas
3. Mensajería: Twilio/WhatsApp
4. Magic UI / Aceternity para landing

### Fase 4 — Escala (2-4 semanas)
1. Migrar a Turborepo
2. API docs (OpenAPI)
3. JWT auth para mobile
4. Servidor de licencias
5. E2E tests completos

---

## 📈 Métricas de Cobertura

```
Blueprint Items Definidos:       ~65
Items Implementados (parcial):   ~25 (38%)
Items Funcionales para Prod:     ~15 (23%)
Items Bloqueantes sin resolver:  ~12
```

> [!TIP]
> **Quick Win más impactante:** Crear `middleware.ts`. Con ~100 líneas de código, desbloqueas multi-tenancy real, protección de rutas, y resolución de dominios — tres de las funcionalidades más críticas del blueprint.
