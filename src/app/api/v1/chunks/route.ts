import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { requireTenantContext, denyResponse } from "@/lib/tenant/require-tenant"
import { reindexDocument } from "@/lib/ai/rag-engine"

// ============================================================
//  GET: Listar chunks de un documento
// ============================================================
export async function GET(request: Request) {
  const access = await requireTenantContext()
  if (!access.allowed) return denyResponse(access)

  const { searchParams } = new URL(request.url)
  const documentId = searchParams.get("documentId")
  const page = parseInt(searchParams.get("page") ?? "1")
  const limit = parseInt(searchParams.get("limit") ?? "50")
  const search = searchParams.get("search") ?? ""

  const where: Record<string, unknown> = {
    document: { tenantId: access.tenantId },
  }

  if (documentId) {
    where.documentId = documentId
  }

  if (search) {
    where.content = { contains: search, mode: "insensitive" }
  }

  const [chunks, total] = await Promise.all([
    prisma.documentChunk.findMany({
      where: where as any,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: [{ documentId: "asc" }, { chunkIndex: "asc" }],
      include: {
        document: {
          select: { id: true, title: true, source: true, category: true },
        },
      },
    }),
    prisma.documentChunk.count({ where: where as any }),
  ])

  return NextResponse.json({ chunks, total, page, limit })
}

// ============================================================
//  PUT: Re-indexar chunks de un documento
// ============================================================
export async function PUT(request: Request) {
  const access = await requireTenantContext()
  if (!access.allowed) return denyResponse(access)

  const body = await request.json()
  const { documentId } = body as { documentId: string }

  if (!documentId) {
    return NextResponse.json({ error: "documentId is required" }, { status: 400 })
  }

  // Verificar que el documento pertenece al tenant
  const doc = await prisma.document.findUnique({
    where: { id: documentId },
    select: { tenantId: true },
  })

  if (!doc) {
    return NextResponse.json({ error: "Document not found" }, { status: 404 })
  }

  if (doc.tenantId !== access.tenantId) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  try {
    const result = await reindexDocument(documentId)
    return NextResponse.json(result)
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Reindex failed" },
      { status: 500 }
    )
  }
}
