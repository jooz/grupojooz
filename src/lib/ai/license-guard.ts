/**
 * LicenseGuard: Middleware de Bloqueo Dinámico
 *
 * Intercepta requests críticos para verificar:
 * 1. Licencia del tenant (Heartbeat - Fase 4)
 * 2. Hard-Limit de tokens (Token Tracker - Fase 1/5)
 *
 * Si alguna validación falla, el middleware retorna un error estructurado
 * que el frontend interpreta para redirigir a la página de billing/licencia.
 *
 * Uso: envolver endpoints de IA en withLicenseGuard()
 */

import { checkHardLimit, estimateTokens } from "./token-tracker"
import { prisma } from "@/lib/prisma"

// ============================================================
//  TIPOS
// ============================================================

export interface LicenseGuardResult {
  allowed: boolean
  status: "ok" | "no_subscription" | "expired" | "quota_exceeded" | "license_expired" | "grace_period"
  error?: string
  redirect?: string
  remaining?: number
}

export interface LicenseGuardOptions {
  /** Texto de la consulta para estimar tokens necesarios */
  queryText: string
  /** Modelo de IA a usar */
  model?: string
  /** Idioma para estimación de tokens */
  language?: "es" | "en"
  /** Contexto adicional a incluir (chunks) para estimación */
  contextSize?: number
}

// ============================================================
//  MIDDLEWARE PRINCIPAL
// ============================================================

/**
 * Valida que el tenant pueda usar la IA:
 * 1. Suscripción activa
 * 2. Hard-limit de tokens
 * 3. Licencia On-Premise (si aplica)
 * 4. Periodo de gracia
 */
export async function withLicenseGuard(
  tenantId: string,
  options: LicenseGuardOptions
): Promise<LicenseGuardResult> {
  const { queryText, model, language, contextSize } = options

  // === 1. Verificar suscripción ===
  const sub = await prisma.subscription.findUnique({
    where: { tenantId },
  })

  if (!sub) {
    return {
      allowed: false,
      status: "no_subscription",
      error: "No tienes una suscripción activa. Por favor, contrata un plan para continuar.",
      redirect: "/dashboard/billing",
    }
  }

  if (sub.status === "CANCELED" || sub.status === "EXPIRED") {
    return {
      allowed: false,
      status: "expired",
      error: "Tu suscripción ha expirado. Renueva tu plan para seguir usando la IA.",
      redirect: "/dashboard/billing",
    }
  }

  if (sub.status === "PAST_DUE") {
    return {
      allowed: false,
      status: "expired",
      error: "Tu pago está pendiente. Actualiza tu método de pago en Facturación.",
      redirect: "/dashboard/billing",
    }
  }

  // === 2. Verificar hard-limit de tokens ===
  // Estimar tokens: query + chunks de contexto
  const contextChars = contextSize ?? 2000
  const estimatedTokens = estimateTokens(queryText, language ?? "es") + estimateTokens(" ".repeat(contextChars), "en")
  const tokenGuard = await checkHardLimit(tenantId, estimatedTokens)

  if (!tokenGuard.allowed) {
    return {
      allowed: false,
      status: "quota_exceeded",
      error: tokenGuard.reason ?? "Has alcanzado tu límite de tokens mensual.",
      redirect: "/dashboard/billing",
      remaining: 0,
    }
  }

  // === 3. Verificar licencia On-Premise (si aplica) ===
  const licenseValidation = await validateOnPremiseLicense(tenantId)
  if (!licenseValidation.allowed) {
    return licenseValidation
  }

  return {
    allowed: true,
    status: "ok",
    remaining: tokenGuard.remaining,
  }
}

// ============================================================
//  VALIDACIÓN DE LICENCIA ON-PREMISE
// ============================================================

/**
 * Verifica la licencia del tenant en despliegues On-Premise.
 * Usa el heartbeat cacheado de la Fase 4.
 */
async function validateOnPremiseLicense(tenantId: string): Promise<LicenseGuardResult> {
  // Solo validar si LICENSE_SERVER_URL está configurado (On-Premise)
  if (!process.env.LICENSE_SERVER_URL) {
    return { allowed: true, status: "ok" } // Cloud mode, sin validación de licencia
  }

  try {
    const { requireValidLicense } = await import("./license-validator")

    const validation = requireValidLicense(tenantId)

    if (!validation.valid) {
      const isGraceExpired = validation.remainingDays !== undefined && validation.remainingDays < 0

      if (isGraceExpired) {
        return {
          allowed: false,
          status: "license_expired",
          error: "Tu licencia ha expirado. Contacta a soporte para renovar.",
          redirect: "/license-expired",
        }
      }

      return {
        allowed: true,
        status: "grace_period",
        error: `Tu licencia expira en ${validation.remainingDays} días.`,
        remaining: validation.remainingDays,
      }
    }
  } catch {
    // Si falla, continuar con modo cloud
  }

  return { allowed: true, status: "ok" }
}

// ============================================================
//  COMPONENTE DE ESTADO DE BLOQUEO
// ============================================================

/**
 * Genera el payload para que el frontend muestre componentes de bloqueo.
 * Se usa cuando withLicenseGuard() retorna allowed: false.
 */
export function getBlockedUI(result: LicenseGuardResult): {
  title: string
  message: string
  actionLabel: string
  actionHref: string
  variant: "warning" | "error" | "upgrade"
} {
  switch (result.status) {
    case "no_subscription":
      return {
        title: "💳 Sin Suscripción",
        message: "Necesitas un plan activo para usar el asistente IA. Elige el plan que mejor se adapte a tu institución.",
        actionLabel: "Ver Planes",
        actionHref: result.redirect ?? "/dashboard/billing",
        variant: "upgrade",
      }
    case "expired":
      return {
        title: "⏰ Suscripción Expirada",
        message: result.error ?? "Tu periodo de facturación ha terminado.",
        actionLabel: "Renovar Ahora",
        actionHref: result.redirect ?? "/dashboard/billing",
        variant: "error",
      }
    case "quota_exceeded":
      return {
        title: "📊 Cuota de Tokens Agotada",
        message: result.error ?? "Has alcanzado el límite mensual de consultas IA.",
        actionLabel: "Mejorar Plan",
        actionHref: result.redirect ?? "/dashboard/billing",
        variant: "upgrade",
      }
    case "license_expired":
      return {
        title: "🔒 Licencia Expirada",
        message: result.error ?? "La licencia de tu servidor On-Premise ha expirado.",
        actionLabel: "Contactar Soporte",
        actionHref: result.redirect ?? "/license-expired",
        variant: "error",
      }
    case "grace_period":
      return {
        title: "⚠️ Periodo de Gracia",
        message: result.error ?? "Tu licencia está por expirar. Renueva pronto para evitar interrupciones.",
        actionLabel: "Ir a Facturación",
        actionHref: "/dashboard/billing",
        variant: "warning",
      }
    default:
      return {
        title: "Acceso Restringido",
        message: "No puedes realizar esta acción en este momento.",
        actionLabel: "Contactar Soporte",
        actionHref: "/contact",
        variant: "error",
      }
  }
}
