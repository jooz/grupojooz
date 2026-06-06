# 🚀 Roadmap de Evolución: GrupoJooz Platform
Este documento detalla la transición de un MVP basado en patrones genéricos de LLM hacia una plataforma de RAG profesional, robusta y con identidad visual propia.

---

## 🔴 FASE 1: Estabilidad Crítica y Seguridad (El Cimiento)
*Objetivo: Eliminar los "puntos ciegos" técnicos que harían colapsar la app en producción.*

### 1.1 Orquestación de Esquemas (Multi-tenancy)
- [ ] **Problema:** Riesgo de desincronización de base de datos entre tenants.
- [ ] **Micro-tarea:** Crear un script de mantenimiento en `src/lib/tenant/migration-manager.ts` que itere sobre todos los `Tenant.schema` y aplique cambios de esquema de forma secuencial.
- [ ] **Solución:** Implementar un sistema de "Versionado de Esquema" para saber qué tenants están actualizados.

### 1.2 Blindaje de Seguridad (Anti-IDOR)
- [ ] **Problema:** Posible acceso cross-tenant mediante manipulación de IDs en la API.
- [ ] **Micro-tarea:** Implementar un Middleware de Validación de Tenant en todas las rutas `/api/v1/tenants/[slug]/*` que verifique que el usuario autenticado pertenece efectivamente a ese tenant.
- [ ] **Solución:** Validar la sesión contra el esquema activo antes de ejecutar cualquier query de Prisma.

### 1.3 Control de Costos y Cuotas Reactivo
- [ ] **Problema:** El `token-tracker` es pasivo; no evita el consumo excesivo en tiempo real.
- [ ] **Micro-tarea:** Implementar un interceptor en `src/lib/ai/token-tracker.ts` que bloquee la llamada a la API si el `hard_limit` ha sido alcanzado.
- [ ] **Solución:** Añadir estados de "Cuota Agotada" en el frontend con un flujo directo a la página de Billing.

---

## 🟡 FASE 2: Inteligencia de RAG Avanzada (Adiós al "Naive RAG")
*Objetivo: Que la IA deje de alucinar y encuentre datos exactos, no solo "similares".*

### 2.1 Búsqueda Híbrida (BM25 + Vector)
- [ ] **Problema:** El RAG falla en búsquedas de palabras clave exactas (códigos, nombres propios).
- [ ] **Micro-tarea:** Integrar búsqueda de texto completo (Full-Text Search) de Postgres junto a `pgvector`.
- [ ] **Solución:** Implementar un algoritmo de **Reciprocal Rank Fusion (RRF)** para combinar los resultados de búsqueda semántica y búsqueda léxica.

### 2.2 Pipeline de Re-Ranking
- [ ] **Problema:** El LLM recibe chunks irrelevantes que "se parecen" vectorialmente pero no responden la duda.
- [ ] **Micro-tarea:** Añadir un paso de `Cohere Re-rank` o un modelo de Cross-Encoder ligero después de la recuperación de chunks.
- [ ] **Solución:** Filtrar el Top-5 de chunks más relevantes antes de enviarlos al prompt final.

### 2.3 Curaduría de Conocimiento (Knowledge Management)
- [ ] **Problema:** No hay forma de corregir un chunk mal indexado sin borrar el PDF.
- [ ] **Micro-tarea:** Crear vista de "Fragmentos" en la UI donde el admin pueda ver los chunks generados y editar el texto manualmente.
- [ ] **Solución:** Permitir la edición de `DocumentChunk` directamente en la base de datos.

---

## 🔵 FASE 3: Identidad Visual y UX "Anti-LLM"
*Objetivo: Romper la estética de "Template de Vercel" y crear una experiencia de usuario única.*

### 3.1 Ruptura de Layout (Non-Standard UI)
- [ ] **Problema:** Sidebar lateral y Dashboard de tarjetas = Identidad Genérica.
- [ ] **Micro-tarea:** Rediseñar el App Shell. Probar un layout de "Panel Central" con navegación superior minimalista y menús contextuales flotantes.
- [ ] **Solución:** Eliminar el uso excesivo de `zinc` y `slate`. Definir una paleta de colores propia (Brand Identity) y aplicarla globalmente.

### 3.2 Interfaz Generativa (Generative UI)
- [ ] **Problema:** Respuestas del chat puramente textuales y aburridas.
- [ ] **Micro-tarea:** Implementar componentes dinámicos en la respuesta del chat (ej: si el bot analiza la cuota, que renderice un gráfico de barras real, no texto).
- [ ] **Solución:** Usar `streamUI` de Vercel AI SDK para enviar componentes React en lugar de Markdown.

### 3.3 Flujo de Onboarding Activo
- [ ] **Problema:** Dashboard vacío = Usuario confundido $\rightarrow$ Deserción.
- [ ] **Micro-tarea:** Crear un sistema de "Checklist de Configuración" (Ej: 1. Sube archivo $\rightarrow$ 2. Prueba chat $\rightarrow$ 3. Configura marca).
- [ ] **Solución:** Implementar estados vacíos (`Empty States`) con llamadas a la acción (CTA) claras y guiadas.

---

## 🟢 FASE 4: Escalabilidad y Producto Final
*Objetivo: Preparar la plataforma para el crecimiento real de usuarios.*

### 4.1 Optimización de Ingesta de Documentos
- [ ] **Problema:** La fragmentación de PDFs es básica y rompe tablas/estructuras.
- [ ] **Micro-tarea:** Integrar una librería de parsing avanzado (como `Unstructured.io` o `LlamaParse`) para mantener la estructura de tablas.
- [ ] **Solución:** Implementar "Recursive Character Splitting" basado en el contenido del documento.

### 4.2 Telemetría y Feedback Loop
- [ ] **Problema:** No sabemos si las respuestas del bot son útiles para el usuario.
- [ ] **Micro-tarea:** Añadir botones de 👍/👎 en cada respuesta del bot y un campo de "Corrección sugerida".
- [ ] **Solución:** Crear una tabla de `Feedback` para entrenar o ajustar los prompts del RAG basándose en errores reales.

### 4.3 Automatización de Deployment por Tenant
- [ ] **Problema:** El despliegue es global; cambios en el core pueden afectar a todos los tenants.
- [ ] **Micro-tarea:** Investigar la implementación de "Canary Releases" para tenants específicos.
- [ ] **Solución:** Permitir que ciertos tenants prueben versiones "Beta" de las funcionalidades de IA.
