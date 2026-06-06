import { NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { requireTenantContext, denyResponse } from "@/lib/tenant/require-tenant"
import { z } from "zod"

const updateChunkSchema = z.object({
  content: z.string().min(1),
})

export async function PATCH(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const access = await requireTenantContext()
  if (!access.allowed) return denyResponse(access)

  const { id } = await params

  // Verificar que el chunk pertenece al tenant
  const chunk = await prisma.documentChunk.findUnique({
    where: { id },
    include: { document: { select: { tenantId: true } } },
  })

  if (!chunk) {
    return NextResponse.json({ error: "Chunk not found" }, { status: 404 })
  }

  if (chunk.document.tenantId !== access.tenantId) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const body = await _request.json()
  const parsed = updateChunkSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 })
  }

  // Actualizar contenido
  const updated = await prisma.documentChunk.update({
    where: { id },
    data: { content: parsed.data.content },
    include: {
      document: {
        select: { id: true, title: true },
      },
    },
  })

  return NextResponse.json(updated)
}
