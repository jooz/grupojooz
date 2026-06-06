import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { requireTenantContext, denyResponse } from "@/lib/tenant/require-tenant"
import {
  createGoldStandard,
  updateGoldStandard,
  deactivateGoldStandard,
  listGoldStandards,
  searchGoldStandards,
} from "@/lib/ai/gold-standard-engine"
import { z } from "zod"

const createSchema = z.object({
  query: z.string().min(3),
  response: z.string().min(3),
  category: z.string().optional(),
  sourceFeedbackId: z.string().optional(),
  sources: z.any().optional(),
})

const updateSchema = z.object({
  response: z.string().min(3).optional(),
  query: z.string().min(3).optional(),
  category: z.string().optional(),
  isActive: z.boolean().optional(),
  approvedBy: z.string().optional(),
})

/**
 * GET /api/v1/rag/gold — Listar Gold Standards (con filtros)
 */
export async function GET(request: Request) {
  const access = await requireTenantContext()
  if (!access.allowed) return denyResponse(access)

  const { searchParams } = new URL(request.url)
  const page = parseInt(searchParams.get("page") ?? "1")
  const limit = parseInt(searchParams.get("limit") ?? "20")
  const category = searchParams.get("category") ?? undefined
  const isActive = searchParams.get("isActive")
  const searchQuery = searchParams.get("search")

  // Si hay query de búsqueda, usar búsqueda semántica
  if (searchQuery && searchQuery.length > 3) {
    const result = await searchGoldStandards(access.tenantId!, searchQuery)
    return NextResponse.json({
      entries: result.entries,
      total: result.entries.length,
      page: 1,
      limit: 10,
      searchMode: "semantic",
    })
  }

  const result = await listGoldStandards(access.tenantId!, {
    category,
    isActive: isActive !== null ? isActive === "true" : undefined,
    page,
    limit,
  })

  return NextResponse.json(result)
}

/**
 * POST /api/v1/rag/gold — Crear Gold Standard manualmente o desde feedback
 */
export async function POST(request: Request) {
  const access = await requireTenantContext()
  if (!access.allowed) return denyResponse(access)

  const body = await request.json()
  const parsed = createSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 })
  }

  const gold = await createGoldStandard(access.tenantId!, parsed.data.query, parsed.data.response, {
    sources: parsed.data.sources,
    category: parsed.data.category,
    createdBy: access.userId,
    sourceFeedbackId: parsed.data.sourceFeedbackId,
  })

  return NextResponse.json(gold, { status: 201 })
}

/**
 * PATCH /api/v1/rag/gold — Actualizar Gold Standard
 */
export async function PATCH(request: Request) {
  const access = await requireTenantContext()
  if (!access.allowed) return denyResponse(access)

  const { searchParams } = new URL(request.url)
  const id = searchParams.get("id")
  if (!id) {
    return NextResponse.json({ error: "Gold ID required" }, { status: 400 })
  }

  // VERIFICACIÓN ESTRICTA DE PROPIEDAD (Anti-IDOR)
  const existing = await prisma.knowledgeBaseGold.findUnique({ 
    where: { id },
    select: { tenantId: true }
  })

  if (!existing || existing.tenantId !== access.tenantId) {
    console.error(`[SECURITY] Unauthorized attempt to access gold entry ${id} by tenant ${access.tenantId}`)
    return NextResponse.json({ error: "Resource not found or access denied" }, { status: 404 })
  }

  const body = await request.json()
  const parsed = updateSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 })
  }

  const updated = await updateGoldStandard(id, {
    ...parsed.data,
    approvedBys: parsed.data.approvedBy ?? access.userId,
  })

  return NextResponse.json(updated)
}

/**
 * DELETE /api/v1/rag/gold — Desactivar Gold Standard
 */
export async function DELETE(request: Request) {
  const access = await requireTenantContext()
  if (!access.allowed) return denyResponse(access)

  const { searchParams } = new URL(request.url)
  const id = searchParams.get("id")
  if (!id) {
    return NextResponse.json({ error: "Gold ID required" }, { status: 400 })
  }

  // VERIFICACIÓN ESTRICTA DE PROPIEDAD (Anti-IDOR)
  const existing = await prisma.knowledgeBaseGold.findUnique({ 
    where: { id },
    select: { tenantId: true }
  })

  if (!existing || existing.tenantId !== access.tenantId) {
    console.error(`[SECURITY] Unauthorized attempt to delete gold entry ${id} by tenant ${access.tenantId}`)
    return NextResponse.json({ error: "Resource not found or access denied" }, { status: 404 })
  }

  await deactivateGoldStandard(id)
  return NextResponse.json({ deleted: true })
}
