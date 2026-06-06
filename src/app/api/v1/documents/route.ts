import { NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { indexDocumentChunks } from "@/lib/ai/rag-engine"
import { requireTenantContext, denyResponse } from "@/lib/tenant/require-tenant"
import { z } from "zod"

const uploadSchema = z.object({
  title: z.string().min(1),
  content: z.string().min(1),
  source: z.string().optional(),
  category: z.string().optional(),
})

export async function POST(request: Request) {
  const access = await requireTenantContext()
  if (!access.allowed) return denyResponse(access)

  const body = await request.json()
  const parsed = uploadSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 })
  }

  const doc = await indexDocumentChunks(
    access.tenantId!,
    parsed.data.title,
    parsed.data.content,
    parsed.data.source,
    parsed.data.category
  )

  return NextResponse.json(doc, { status: 201 })
}

export async function GET(request: Request) {
  const access = await requireTenantContext()
  if (!access.allowed) return denyResponse(access)

  const { searchParams } = new URL(request.url)
  const category = searchParams.get("category")
  const page = parseInt(searchParams.get("page") ?? "1")
  const limit = parseInt(searchParams.get("limit") ?? "20")
  const search = searchParams.get("search") ?? ""

  const where = {
    tenantId: access.tenantId,
    ...(category ? { category } : {}),
    ...(search
      ? { title: { contains: search, mode: "insensitive" as const } }
      : {}),
  }

  const [documents, total] = await Promise.all([
    prisma.document.findMany({
      where,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { createdAt: "desc" },
      select: { id: true, title: true, source: true, category: true, createdAt: true },
    }),
    prisma.document.count({ where }),
  ])

  return NextResponse.json({ documents, total, page, limit })
}
