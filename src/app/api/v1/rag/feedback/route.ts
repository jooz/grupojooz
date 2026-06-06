import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { requireTenantContext, denyResponse } from "@/lib/tenant/require-tenant"
import { z } from "zod"

const feedbackSchema = z.object({
  query: z.string().min(1),
  response: z.string().min(1),
  rating: z.number().int().min(-1).max(1),
  messageId: z.string().optional(),
  suggestedCorrection: z.string().optional(),
  sources: z.any().optional(),
})

/**
 * POST /api/v1/rag/feedback — Enviar feedback sobre una respuesta de IA
 */
export async function POST(request: Request) {
  const access = await requireTenantContext()
  if (!access.allowed) return denyResponse(access)

  const body = await request.json()
  const parsed = feedbackSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 })
  }

  const feedback = await prisma.aIFeedback.create({
    data: {
      tenantId: access.tenantId!,
      userId: access.userId,
      ...parsed.data,
      sources: parsed.data.sources ?? undefined,
    },
  })

  return NextResponse.json({ id: feedback.id }, { status: 201 })
}

/**
 * GET /api/v1/rag/feedback — Obtener feedback (admin)
 */
export async function GET(request: Request) {
  const access = await requireTenantContext()
  if (!access.allowed) return denyResponse(access)

  const { searchParams } = new URL(request.url)
  const page = parseInt(searchParams.get("page") ?? "1")
  const limit = parseInt(searchParams.get("limit") ?? "20")
  const rating = searchParams.get("rating") // "positive", "negative", "neutral"
  const startDate = searchParams.get("startDate")
  const endDate = searchParams.get("endDate")

  const where: Record<string, unknown> = {
    tenantId: access.tenantId,
  }

  if (rating === "positive") where.rating = 1
  else if (rating === "negative") where.rating = -1
  else if (rating === "neutral") where.rating = 0

  if (startDate || endDate) {
    where.createdAt = {}
    if (startDate) (where.createdAt as Record<string, unknown>).gte = new Date(startDate)
    if (endDate) (where.createdAt as Record<string, unknown>).lte = new Date(endDate)
  }

  const [feedback, total] = await Promise.all([
    prisma.aIFeedback.findMany({
      where: where as any,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        query: true,
        response: true,
        rating: true,
        suggestedCorrection: true,
        createdAt: true,
      },
    }),
    prisma.aIFeedback.count({ where: where as any }),
  ])

  return NextResponse.json({ feedback, total, page, limit })
}

/**
 * DELETE /api/v1/rag/feedback — Limpiar feedback antiguo (admin)
 */
export async function DELETE(request: Request) {
  const access = await requireTenantContext()
  if (!access.allowed) return denyResponse(access)

  const { searchParams } = new URL(request.url)
  const olderThan = searchParams.get("olderThan") // ISO date

  const where: Record<string, unknown> = {
    tenantId: access.tenantId,
  }

  if (olderThan) {
    where.createdAt = { lt: new Date(olderThan) }
  }

  const result = await prisma.aIFeedback.deleteMany({ where: where as any })

  return NextResponse.json({ deleted: result.count })
}
