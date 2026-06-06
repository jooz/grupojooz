# 📘 PROJECT BLUEPRINT & CONTEXT: GRUPO JOOZ (SaaS B2G)

## 1. Visión General del Proyecto
**Nombre:** Grupo Jooz
**Nicho:** SaaS Institucional B2G (Business to Government), con alcance a sector educativo y comercial en Venezuela.
**Objetivo:** Modernización administrativa mediante una plataforma escalable, inteligente (IA integrada) y con soberanía de datos (despliegue híbrido).
**Filosofía de Código:** "Un Solo Repositorio, Múltiples Clientes" (Single Codebase).

---

## 2. Stack Tecnológico (The Power Stack)
- **Framework Core:** Next.js 16 (App Router) - Enfoque API-First.
- **Arquitectura de Repositorio:** Monorepo gestionado con Turborepo (separando `apps/` y `packages/`).
- **Base de Datos:** PostgreSQL.
- **ORM:** Prisma.
- **Vectores e IA:** Extensión `pgvector` para embeddings. Motor RAG.
- **IA SDK:** Vercel AI SDK 6 (Server Actions, Tool Calling, Structured Outputs con Zod).
- **Estilos y UI:** Tailwind CSS v4.
- **Librerías de Componentes:** Shadcn UI (estructura base), Magic UI / Aceternity UI (animaciones y landing).
- **Autenticación:** Clerk (o Auth.js como alternativa) con manejo de Organizaciones (Tenants).
- **Mensajería:** Integración APIs Twilio / WhatsApp Business.

---

## 3. Arquitectura Multi-Tenant y Dominios
La plataforma debe servir a múltiples instituciones garantizando el aislamiento absoluto de datos y la marca blanca.

- **Aislamiento de Datos (Database):** Esquemas separados en PostgreSQL. Cada institución opera en su propia "caja" de datos. Solo la tabla de control de usuarios y facturación/créditos reside en un esquema central compartido.
- **Gestión de Dominios (Vercel Platforms API):**
  - **Dominio Raíz:** `grupojooz.com` (Marketing y Super Admin).
  - **Subdominios Dinámicos:** `[tenant].grupojooz.com` (gestionado por Next.js Middleware).
  - **Dominios Propios:** Soporte para CNAME Flattening (ej. `alcaldia.com` o `admin.alcaldia.com`).
- **Marca Blanca:** El sistema inyecta dinámicamente el logo, paleta de colores y nombre de la institución basándose en el dominio detectado por el Middleware.

---

## 4. Despliegue Híbrido (Cloud vs. On-Premise)
El código debe estar preparado para funcionar en dos entornos sin alterar su base lógica:
1.  **Cloud (SaaS Puro):** Despliegue principal en Vercel (Edge Runtime, Fluid Compute para IA) + Base de datos Serverless (ej. Neon/Vercel Postgres).
2.  **On-Premise (Local):** Empaquetado en Docker (Docker Compose) para instituciones con servidores propios que requieran extrema privacidad.
    - *Nota Técnica:* Usar Next.js `output: 'standalone'` para optimizar la imagen de Docker.

---

## 5. Módulos y Lógica de Negocio (Feature Toggles)
No se crearán repositorios separados por cliente. Se usarán **Feature Toggles**. En la base de datos central, cada Tenant tendrá configurado a qué módulos tiene acceso.
- **Core:** Auth, roles, gestión visual, facturación.
- **Módulo Gobierno (Gob):** Gacetas Oficiales, decretos, reportes ciudadanos.
- **Módulo Educación (Edu):** Notas, matrículas, mensajería a representantes.
- **Módulo Agenda/Mensajería:** Directorio, envío masivo SMS/WhatsApp.
- **Módulo IA (Motor RAG):** Búsqueda legal profunda.

---

## 6. Motor RAG e Inteligencia Artificial
La IA no es un adorno, es el núcleo de la consulta ciudadana e institucional.
- **Flujo RAG:** Subida de PDF -> OCR (si es necesario) -> Chunking -> Generación de Embeddings (OpenAI/Cohere) -> Guardado en `pgvector`.
- **Ejecución:** Búsqueda por similitud de cosenos para devolver los fragmentos más relevantes y generar respuestas con citas exactas usando el Vercel AI SDK.
- **Seguridad BYOK:** Si un cliente usa sus propias claves API, deben estar encriptadas simétricamente en base de datos.

---

## 7. Gestión de Uso, Créditos LLM y Licenciamiento
Esta es la base de la rentabilidad del SaaS.
- **Tabla Central `ai_usage_logs`:** Debe registrar `tenant_id`, `module`, `tokens_used`, `cost_estimated` y `timestamp`.
- **Validación Middleware:** Antes de invocar a la IA, el sistema debe validar si el Tenant tiene créditos suficientes. Tras la llamada, debe descontar los tokens usados basándose en la metadata del modelo.
- **Licenciamiento "Phone Home" (Para On-Premise):** El contenedor Docker debe enviar un Heartbeat firmado con JWT al servidor central de Grupo Jooz. Si el contrato expira o la validación falla, se bloquea el panel administrativo pero se mantiene lectura de datos.

---

## 8. Directrices de Diseño UI/UX (DESIGN.md Reference)
La interfaz debe ser imponente, corporativa, seria y de extrema alta tecnología.
- **Modo Oscuro como Principal (Dark Mode Native):** Fondos pizarra/carbón oscuro (`#0f172a`, `#1e293b`).
- **Paleta de Acentos (Basada en el Logo Oficial):**
  - *Morado Profundo* (Sofisticación, IA).
  - *Azul Tecnológico / Teal* (Confianza, Seguridad).
  - *Plateado Cepillado* (Premium, Solidez).
- **Tipografía:** Sans-serif profesional, limpia (Inter, SF Pro o similar).
- **Reglas de Construcción UI (Sandwich Method):**
  1.  **Dashboard Super Admin:** Gráficas de consumo de tokens, rentabilidad, gestión de inquilinos (activación de Feature Toggles).
  2.  **Panel de Tenant (Marca Blanca):** Configuración visual, módulo RAG, gestión de roles.
  3.  **Vistas Densas:** Usar tablas empresariales limpias, sin saturar, con filtros en servidor y zebra-striping sutil.
- **No reinventar la rueda:** Utilizar los componentes de *Shadcn UI* para la funcionalidad y *Magic/Aceternity* para el impacto visual (Landing Page).

---

## 9. API para Aplicaciones Móviles (React Native)
El SaaS actúa como el "cerebro" centralizado.
- **Enfoque API-First:** Toda lógica de negocio debe ser consumible mediante endpoints JSON en `/app/api/`.
- **Aislamiento Móvil:** La app React Native pasará el `tenant_id` en las cabeceras o apuntará al subdominio correcto para que el backend conecte con el esquema aislado de PostgreSQL correspondiente.
- **Autenticación:** Uso de JWT para persistencia de sesión móvil.

---

## 10. Instrucciones Operativas para el Agente de IA
Como agente generador de código, debes adherirte estrictamente a lo siguiente al recibir tareas de este proyecto:
1. **Verificar el contexto:** Antes de crear un componente o endpoint, asegúrate de que soporta la arquitectura multi-tenant (¿De qué tenant provienen los datos?).
2. **Seguridad y Costos:** Todo endpoint que llame a LLMs debe estar envuelto en lógica de reducción y conteo de tokens.
3. **No romper la modularidad:** Respeta la estructura de `Turborepo`. Usa `Feature Toggles` en lugar de crear código duro específico para un cliente.
4. **Diseño consistente:** Solo utiliza clases de Tailwind que se alineen a la paleta corporativa oscura definida. Genera componentes funcionales completos en un solo paso ("One-step generation").
