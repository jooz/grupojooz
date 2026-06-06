---
name: Sistema de Diseño Grupo Jooz
colors:
  surface: '#16111b'
  surface-dim: '#16111b'
  surface-bright: '#3d3741'
  surface-container-lowest: '#110c15'
  surface-container-low: '#1f1a23'
  surface-container: '#231e27'
  surface-container-high: '#2e2832'
  surface-container-highest: '#39323d'
  on-surface: '#eadfed'
  on-surface-variant: '#cfc2d6'
  inverse-surface: '#eadfed'
  inverse-on-surface: '#342e38'
  outline: '#988d9f'
  outline-variant: '#4c4354'
  surface-tint: '#ddb8ff'
  primary: '#ddb8ff'
  on-primary: '#490080'
  primary-container: '#7e22ce'
  on-primary-container: '#e4c5ff'
  inverse-primary: '#832ad3'
  secondary: '#b4c5ff'
  on-secondary: '#002a78'
  secondary-container: '#0053db'
  on-secondary-container: '#cdd7ff'
  tertiary: '#ffb877'
  on-tertiary: '#4c2700'
  tertiary-container: '#864a00'
  on-tertiary-container: '#ffc593'
  error: '#ffb4ab'
  on-error: '#690005'
  error-container: '#93000a'
  on-error-container: '#ffdad6'
  primary-fixed: '#f0dbff'
  primary-fixed-dim: '#ddb8ff'
  on-primary-fixed: '#2c0051'
  on-primary-fixed-variant: '#6800b4'
  secondary-fixed: '#dbe1ff'
  secondary-fixed-dim: '#b4c5ff'
  on-secondary-fixed: '#00174b'
  on-secondary-fixed-variant: '#003ea8'
  tertiary-fixed: '#ffdcc1'
  tertiary-fixed-dim: '#ffb877'
  on-tertiary-fixed: '#2e1500'
  on-tertiary-fixed-variant: '#6c3a00'
  background: '#16111b'
  on-background: '#eadfed'
  surface-variant: '#39323d'
  background-carbon: '#111827'
  surface-charcoal: '#1F2937'
  primary-royal: '#7E22CE'
  accent-tech-blue: '#3B82F6'
  detail-brushed-silver: '#CBD5E1'
  border-muted: '#4B5563'
  ai-glow: '#9333EA'
typography:
  display-lg:
    fontFamily: Inter
    fontSize: 48px
    fontWeight: '700'
    lineHeight: '1.1'
    letterSpacing: -0.02em
  headline-lg:
    fontFamily: Inter
    fontSize: 32px
    fontWeight: '600'
    lineHeight: '1.2'
  headline-md:
    fontFamily: Inter
    fontSize: 24px
    fontWeight: '600'
    lineHeight: '1.3'
  body-lg:
    fontFamily: Inter
    fontSize: 18px
    fontWeight: '400'
    lineHeight: '1.6'
  body-md:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '400'
    lineHeight: '1.5'
  body-sm:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '400'
    lineHeight: '1.5'
  label-caps:
    fontFamily: JetBrains Mono
    fontSize: 12px
    fontWeight: '600'
    lineHeight: '1.2'
    letterSpacing: 0.05em
  headline-lg-mobile:
    fontFamily: Inter
    fontSize: 28px
    fontWeight: '600'
    lineHeight: '1.2'
rounded:
  sm: 0.125rem
  DEFAULT: 0.25rem
  md: 0.375rem
  lg: 0.5rem
  xl: 0.75rem
  full: 9999px
spacing:
  unit: 4px
  gutter: 24px
  margin-sm: 16px
  margin-md: 32px
  margin-lg: 64px
  bento-gap: 20px
---

# Sistema de Diseño y Arquitectura UI/UX - Grupo Jooz

## 1. Visión General
**Grupo Jooz** es una plataforma SaaS B2G y B2B orientada a la modernización administrativa gubernamental e institucional. El diseño debe proyectar extrema autoridad, solidez tecnológica y confianza. La estética se aleja de los portales gubernamentales tradicionales, apostando por un estándar de software empresarial de alto nivel.

---

## 2. Identidad Visual (Branding Core)
La identidad completa de la plataforma nace del concepto central de nuestro logo.

* **Concepto del Logo:** Un icono de nube estilizada que integra elegantemente las letras "G" y "J", conectadas por nodos de red (APIs). El texto acompaña con "Grupo Jooz" y el eslogan "Soluciones SaaS | Tecnología | Innovación".
* **Efecto Base:** "Brushed metal" (metal cepillado) en 3D con iluminación cinemática y bordes definidos.

### Paleta de Colores Oficial
La paleta se aplica sobre un entorno de Modo Oscuro nativo para maximizar el contraste y transmitir sofisticación.

| Color | Tipo | Uso en UI | Equivalencia Tailwind (Aprox) |
| :--- | :--- | :--- | :--- |
| **Carbón Oscuro (Dark Charcoal)** | Fondos (Base) | Fondos de página, Menús laterales, lienzos principales. | `bg-gray-900` / `#111827` |
| **Morado Profundo (Deep Royal Purple)** | Primario | CTAs, Botones principales, Fondos de tarjetas clave, Acentos de IA. | `bg-purple-700` / `text-purple-600` |
| **Azul Tecnológico (Tech Blue)** | Secundario | Estados activos, Nodos de red, Enlaces, Gráficos secundarios. | `bg-blue-600` / `text-blue-500` |
| **Plateado Cepillado (Brushed Silver)** | Detalles | Textos secundarios, Bordes de tarjetas (Cards), Líneas divisorias. | `text-slate-300` / `border-gray-500` |

* **Tipografía:** Sans-serif corporativa, limpia y moderna (Inter o SF Pro).

---

## 3. Stack Tecnológico Visual
El ecosistema frontend está diseñado para rendimiento y modularidad extrema:

* **Framework:** React 19 + Next.js 16 (App Router).
* **Estilos:** Tailwind CSS v4.
* **Componentes Funcionales:** Shadcn UI (basado en Radix UI).
* **Micro-interacciones y Animaciones:** Aceternity UI y Magic UI (para Landing Pages y efectos tecnológicos en nodos/redes).
* **Gráficos:** Recharts (utilizando los gradientes Morado/Azul para visualización de datos).

---

## 4. Arquitectura de Pantallas (Core Views)

### A. Landing Page Pública (Grupo Jooz)
* **Hero Section:** Impactante, sobre fondo Carbón Oscuro. Debe integrar iluminación cinemática sutil.
* **Layout:** Bento Grids (Aceternity UI) con bordes en Plateado Cepillado para mostrar los módulos: Nube Híbrida, Motor RAG, Marca Blanca y Mensajería.

### B. Pantalla de Autenticación (Login)
* **Visual:** Interfaz dividida. Gráficos abstractos conectivos (Azul Tech) contrastando con la zona de login funcional.
* **Marca Blanca:** Preparado para sustitución dinámica del logo según el subdominio del tenant.

### C. Dashboard del Super Administrador (SaaS Owner)
* **Objetivo:** Centro de mando de infraestructura.
* **Estética:** Paneles oscuros (Carbón), métricas financieras y de uso de tokens destacadas en Morado Profundo y Azul Tech.

### D. Panel Administrativo del Cliente (Tenant Admin - White Label)
* **Personalización:** Motor visual dinámico para que el cliente (ej. una Alcaldía) aplique sus propios colores y escudos, anulando la paleta "Grupo Jooz" en el entorno de sus usuarios finales.
* **Dashboard IA (Motor RAG):** Área de arrastrar y soltar (Drag & Drop) para gacetas, y una interfaz de chat estilo Vercel AI SDK para consultas legales con citas directas.

---

## 5. Accesibilidad y Usabilidad
* **Contraste:** Garantizar contraste WCAG AA, especialmente al superponer textos Plateados sobre fondos Carbón.
* **Feedback:** Notificaciones (Toasts) claras usando los colores de la paleta (ej. Azul Tech para información, Plateado para carga).