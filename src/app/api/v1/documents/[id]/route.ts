import { NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { deleteDocumentChunks } from "@/lib/ai/rag-engine"
import { guardTenantAccess } from "@/lib/tenant/require-tenant"

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth()
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { id } = await params
  const document = await prisma.document.findUnique({
    where: { id },
    include: { tenant: { select: { id: true, slug: true } } },
  })
  if (!document) return NextResponse.json({ error: "Document not found" }, { status: 404 })

  // Anti-IDOR: verificar acceso al tenant del documento
  const guard = await guardTenantAccess(document.tenant.slug)
  if (guard) return guard

  return NextResponse.json({
    id: document.id, title: document.title, content: document.content,
    source: document.source, category: document.category, fileUrl: document.fileUrl,
    createdAt: document.createdAt,
  })
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth()
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { id } = await params
  const document = await prisma.document.findUnique({
    where: { id },
    include: { tenant: { select: { id: true, slug: true } } },
  })
  if (!document) return NextResponse.json({ error: "Document not found" }, { status: 404 })

  // Anti-IDOR: verificar acceso al tenant del documento
  const guard = await guardTenantAccess(document.tenant.slug)
  if (guard) return guard

  const body = await request.json()
  const { title, category, content } = body

  const updated = await prisma.document.update({
    where: { id },
    data: { title, category, content },
    select: { id: true, title: true, source: true, category: true, createdAt: true },
  })

  return NextResponse.json(updated)
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth()
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { id } = await params
  const document = await prisma.document.findUnique({
    where: { id },
    include: { tenant: { select: { id: true, slug: true } } },
  })
  if (!document) return NextResponse.json({ error: "Document not found" }, { status: 404 })

  // Anti-IDOR: verificar acceso al tenant del documento
  const guard = await guardTenantAccess(document.tenant.slug)
  if (guard) return guard

  await deleteDocumentChunks(id)
  return NextResponse.json({ success: true })
}
