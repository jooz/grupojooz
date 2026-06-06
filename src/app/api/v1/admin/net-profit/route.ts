import { NextResponse } from "next/server"
import { requireTenantContext, denyResponse } from "@/lib/tenant/require-tenant"
import { prisma } from "@/lib/prisma"

/**
 * GET /api/v1/admin/net-profit — Net Profit real por tenant
 *
 * Calcula:
 *   Net Profit = MRR - (Costo Real de Tokens del período)
 *
 * Query params:
 *   period: "month" | "quarter" | "year" (default: month)
 */
export async function GET(request: Request) {
  const access = await requireTenantContext()
  if (!access.allowed) return denyResponse(access)

  const { searchParams } = new URL(request.url)
  const period = searchParams.get("period") ?? "month"

  // Definir rango de fechas
  const now = new Date()
  let startDate: Date
  switch (period) {
    case "quarter":
      startDate = new Date(now.getFullYear(), now.getMonth() - 3, 1)
      break
    case "year":
      startDate = new Date(now.getFullYear() - 1, now.getMonth(), 1)
      break
    case "month":
    default:
      startDate = new Date(now.getFullYear(), now.getMonth(), 1)
      break
  }

  const isSuperAdmin = access.role === "SUPER_ADMIN"

  // Si es SUPER_ADMIN, ver todos los tenants
  // Si es ADMIN normal, solo su tenant
  let tenants
  if (isSuperAdmin) {
    tenants = await prisma.tenant.findMany({
      select: {
        id: true,
        name: true,
        slug: true,
        subscriptions: {
          select: {
            plan: true,
            status: true,
            mrr: true,
            tokensUsed: true,
            monthlyTokenLimit: true,
          },
        },
      },
      orderBy: { name: "asc" },
    })
  } else {
    // Solo el tenant del admin
    const tenant = await prisma.tenant.findUnique({
      where: { id: access.tenantId },
      select: {
        id: true,
        name: true,
        slug: true,
        subscriptions: {
          select: {
            plan: true,
            status: true,
            mrr: true,
            tokensUsed: true,
            monthlyTokenLimit: true,
          },
        },
      },
    })
    tenants = tenant ? [tenant] : []
  }

  // Calcular costos reales de tokens para cada tenant
  const result = await Promise.all(
    tenants.map(async (tenant) => {
      const sub = tenant.subscriptions[0]
      const mrr = sub?.mrr ?? 0

      // Obtener costo de tokens en el período
      const usageAgg = await prisma.usageLog.aggregate({
        where: {
          tenantId: tenant.id,
          createdAt: { gte: startDate },
        },
        _sum: {
          totalTokens: true,
          cost: true,
        },
      })

      const totalTokens = usageAgg._sum.totalTokens ?? 0
      const tokenCost = usageAgg._sum.cost ?? 0
      const netProfit = Math.round((mrr - tokenCost) * 100) / 100
      const margin = mrr > 0 ? Math.round((netProfit / mrr) * 100) : 0

      return {
        id: tenant.id,
        name: tenant.name,
        slug: tenant.slug,
        plan: sub?.plan ?? "FREE",
        status: sub?.status ?? "TRIAL",
        mrr,
        tokensUsed: totalTokens,
        tokenCost: Math.round(tokenCost * 100) / 100,
        netProfit,
        margin,
        tokenLimit: sub?.monthlyTokenLimit ?? 0,
        tokenUtilization: sub?.monthlyTokenLimit && sub.monthlyTokenLimit > 0
          ? Math.round((totalTokens / sub.monthlyTokenLimit) * 100)
          : 0,
      }
    })
  )

  // Totales
  const totalMRR = result.reduce((s, t) => s + t.mrr, 0)
  const totalTokenCost = result.reduce((s, t) => s + t.tokenCost, 0)
  const totalNetProfit = result.reduce((s, t) => s + t.netProfit, 0)

  return NextResponse.json({
    period,
    startDate: startDate.toISOString(),
    endDate: now.toISOString(),
    totals: {
      tenants: result.length,
      totalMRR: Math.round(totalMRR * 100) / 100,
      totalTokenCost: Math.round(totalTokenCost * 100) / 100,
      totalNetProfit: Math.round(totalNetProfit * 100) / 100,
      overallMargin: totalMRR > 0 ? Math.round((totalNetProfit / totalMRR) * 100) : 0,
    },
    tenants: result,
  })
}
