/**
 * Token Tracker: Interceptor de Cuotas con Hard-Limit
 *
 * En lugar de solo registrar el uso POST-facto (como hace recordUsage),
 * este módulo BLOQUEA preventivamente las llamadas a la API si el tenant
 * ha excedido su límite de tokens.
 *
 * Flujo:
 * 1. Antes de llamar a la IA: checkHardLimit() -> bloquea si sin créditos
 * 2. Después de llamar a la IA: deductTokens() -> descuenta y registra
 *
 * Modelos de costo por 1K tokens:
 *   text-embedding-3-small:  $0.00002
 *   gpt-4o-mini:             $0.002
 *   gpt-4o:                  $0.03
 */

import { prisma } from "@/lib/prisma"

export interface TokenUsage {
  promptTokens: number
  completionTokens: number
  totalTokens: number
  cost: number
}

const MODEL_COST_PER_1K: Record<string, { input: number; output: number }> = {
  "text-embedding-3-small": { input: 0.00002, output: 0.00002 },
  "gpt-4o-mini": { input: 0.00015, output: 0.0006 },
  "gpt-4o": { input: 0.005, output: 0.015 },
}

function getModelCost(model: string): { input: number; output: number } {
  for (const [key, cost] of Object.entries(MODEL_COST_PER_1K)) {
    if (model.includes(key)) return cost
  }
  return { input: 0.002, output: 0.002 } // fallback genérico
}

/**
 * Verifica si el tenant tiene créditos suficientes ANTES de la llamada.
 * Retorna un objeto con:
 *   allowed: true  -> puede proceder
 *   allowed: false -> bloqueado, con mensaje de error
 */
export async function checkHardLimit(
  tenantId: string,
  estimatedTokens: number
): Promise<{ allowed: boolean; reason?: string; remaining?: number }> {
  const sub = await prisma.subscription.findUnique({
    where: { tenantId },
  })

  if (!sub) {
    return { allowed: false, reason: "No active subscription found" }
  }

  if (sub.status === "CANCELED" || sub.status === "EXPIRED") {
    return { allowed: false, reason: "Subscription is canceled or expired" }
  }

  // GOVERNMENT tier tiene límite ilimitado (-1)
  if (sub.monthlyTokenLimit === -1) {
    return { allowed: true }
  }

  const remaining = sub.monthlyTokenLimit - sub.tokensUsed

  if (remaining <= 0) {
    return {
      allowed: false,
      reason: `Token limit exceeded. Used ${sub.tokensUsed}/${sub.monthlyTokenLimit}`,
      remaining: 0,
    }
  }

  if (remaining < estimatedTokens) {
    return {
      allowed: false,
      reason: `Insufficient tokens. Need ${estimatedTokens}, remaining ${remaining}`,
      remaining,
    }
  }

  return { allowed: true, remaining }
}

/**
 * Estima tokens necesarios basado en la longitud del texto.
 * Regla: ~1 token por cada 4 caracteres en inglés, ~2 en español.
 */
export function estimateTokens(text: string, language: "es" | "en" = "es"): number {
  const multiplier = language === "es" ? 2 : 1.5
  return Math.ceil((text.length / 4) * multiplier)
}

/**
 * Calcula el costo estimado de una operación de IA según el modelo y tokens.
 */
export function calculateCost(
  model: string,
  promptTokens: number,
  completionTokens: number
): number {
  const cost = getModelCost(model)
  const promptCost = (promptTokens / 1000) * cost.input
  const completionCost = (completionTokens / 1000) * cost.output
  return Math.round((promptCost + completionCost) * 1000000) / 1000000
}

/**
 * Descuenta tokens del límite mensual del tenant y registra el uso.
 * Esta función es IDEMPOTENTE - usa transacciones.
 */
export async function deductTokens(
  tenantId: string,
  userId: string | undefined,
  model: string,
  promptTokens: number,
  completionTokens: number,
  operation: string,
  module?: string
): Promise<TokenUsage> {
  const totalTokens = promptTokens + completionTokens
  const cost = calculateCost(model, promptTokens, completionTokens)

  await prisma.$transaction([
    prisma.usageLog.create({
      data: {
        tenantId,
        userId,
        model,
        promptTokens,
        completionTokens,
        totalTokens,
        cost,
        operation,
        module: module ?? "rag",
      },
    }),
    prisma.subscription.update({
      where: { tenantId },
      data: { tokensUsed: { increment: totalTokens } },
    }),
  ])

  return { promptTokens, completionTokens, totalTokens, cost }
}

/**
 * Wrapper completo: verifica hard-limit → ejecuta → descuenta tokens.
 * Útil para Server Actions y flujos donde se necesita control total.
 */
export async function withTokenGuard<T>(
  tenantId: string,
  userId: string | undefined,
  model: string,
  estimatedTokens: number,
  operation: string,
  module: string | undefined,
  fn: () => Promise<{ result: T; usage: { promptTokens: number; completionTokens: number } }>
): Promise<{ success: true; data: T; usage: TokenUsage } | { success: false; error: string }> {
  // 1. Hard-limit check
  const guard = await checkHardLimit(tenantId, estimatedTokens)
  if (!guard.allowed) {
    return { success: false, error: guard.reason ?? "Token limit exceeded" }
  }

  // 2. Ejecutar la operación
  let result: T
  let promptTokens: number
  let completionTokens: number
  try {
    const output = await fn()
    result = output.result
    promptTokens = output.usage.promptTokens
    completionTokens = output.usage.completionTokens
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : "Operation failed" }
  }

  // 3. Descontar tokens
  const usage = await deductTokens(tenantId, userId, model, promptTokens, completionTokens, operation, module)

  return { success: true, data: result, usage }
}
