import { prisma } from "@/lib/prisma"
import { cache } from "react"
import type { TenantModules } from "@/types"

export const getTenantByDomain = cache(async (hostname: string) => {
  const tenant = await prisma.tenant.findFirst({
    where: {
      OR: [
        { customDomain: hostname },
        { domain: hostname },
        { subdomain: hostname },
        { subdomain: hostname.split(".")[0] },
      ],
    },
    include: {
      subscriptions: true,
    },
  })
  return tenant
})

export const getTenantBySlug = cache(async (slug: string) => {
  const tenant = await prisma.tenant.findUnique({
    where: { slug },
    include: { subscriptions: true },
  })
  return tenant
})

export const getTenantModules = cache(async (tenantId: string): Promise<TenantModules> => {
  const tenant = await prisma.tenant.findUnique({
    where: { id: tenantId },
    select: { modulesEnabled: true },
  })
  if (!tenant) {
    return { gov: false, education: false, commerce: false, rag: false, messaging: false }
  }
  const modules: string[] = JSON.parse(tenant.modulesEnabled)
  return {
    gov: modules.includes("gov"),
    education: modules.includes("education"),
    commerce: modules.includes("commerce"),
    rag: modules.includes("rag"),
    messaging: modules.includes("messaging"),
  }
})

export const checkTokenCredits = cache(async (tenantId: string, requiredTokens: number): Promise<boolean> => {
  const sub = await prisma.subscription.findUnique({
    where: { tenantId },
  })
  if (!sub) return false
  if (sub.status === "CANCELED" || sub.status === "EXPIRED") return false
  const remaining = sub.monthlyTokenLimit - sub.tokensUsed
  return remaining >= requiredTokens
})

export const recordUsage = async (
  tenantId: string,
  userId: string | undefined,
  model: string,
  promptTokens: number,
  completionTokens: number,
  operation: string,
  module?: string
) => {
  const totalTokens = promptTokens + completionTokens
  const costPer1K = model.includes("text-embedding-3-small")
    ? 0.00002
    : model.includes("gpt-4")
      ? 0.03
      : 0.002
  const cost = (totalTokens / 1000) * costPer1K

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

  return { totalTokens, cost }
}
