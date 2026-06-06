import { NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { hashPassword } from "@/lib/auth"
import { z } from "zod"
import { UserRole } from "@prisma/client"
import { guardTenantAccess } from "@/lib/tenant/require-tenant"

const updateUserSchema = z.object({
  name: z.string().min(2).optional(),
  email: z.string().email().optional(),
  role: z.nativeEnum(UserRole).optional(),
  password: z.string().min(8).optional(),
})

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  // Anti-IDOR: validar acceso al tenant
  const guard = await guardTenantAccess((await params).slug)
  if (guard) return guard

  const session = await auth()
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { slug } = await params
  const tenant = await prisma.tenant.findUnique({ where: { slug } })
  if (!tenant) return NextResponse.json({ error: "Tenant not found" }, { status: 404 })

  const users = await prisma.user.findMany({
    where: { tenantId: tenant.id },
    select: { id: true, name: true, email: true, role: true, image: true, createdAt: true },
    orderBy: { createdAt: "desc" },
  })

  return NextResponse.json(users)
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ slug: string; id: string }> }
) {
  // Anti-IDOR: validar acceso al tenant
  const guard = await guardTenantAccess((await params).slug)
  if (guard) return guard

  const session = await auth()
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { slug, id } = await params
  const tenant = await prisma.tenant.findUnique({ where: { slug } })
  if (!tenant) return NextResponse.json({ error: "Tenant not found" }, { status: 404 })

  const user = await prisma.user.findUnique({ where: { id } })
  if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 })
  if (user.tenantId !== tenant.id) return NextResponse.json({ error: "Forbidden" }, { status: 403 })

  const body = await request.json()
  const parsed = updateUserSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 })
  }

  const { password, ...rest } = parsed.data

  const updated = await prisma.user.update({
    where: { id },
    data: {
      ...rest,
      email: parsed.data.email?.toLowerCase(),
      passwordHash: password ? await hashPassword(password) : undefined,
    },
    select: { id: true, name: true, email: true, role: true, createdAt: true },
  })

  return NextResponse.json(updated)
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ slug: string; id: string }> }
) {
  // Anti-IDOR: validar acceso al tenant
  const guard = await guardTenantAccess((await params).slug)
  if (guard) return guard

  const session = await auth()
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { slug, id } = await params

  if (session.user.id === id) {
    return NextResponse.json({ error: "No puede eliminarse a sí mismo" }, { status: 400 })
  }

  const tenant = await prisma.tenant.findUnique({ where: { slug } })
  if (!tenant) return NextResponse.json({ error: "Tenant not found" }, { status: 404 })

  const user = await prisma.user.findUnique({ where: { id } })
  if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 })
  if (user.tenantId !== tenant.id) return NextResponse.json({ error: "Forbidden" }, { status: 403 })

  await prisma.user.delete({ where: { id } })

  return NextResponse.json({ success: true })
}
