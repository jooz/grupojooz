import { NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { hashPassword } from "@/lib/auth"
import { z } from "zod"
import { UserRole } from "@prisma/client"
import { guardTenantAccess, requireTenantContext } from "@/lib/tenant/require-tenant"

const createUserSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(8).optional(),
  role: z.nativeEnum(UserRole).optional(),
})

export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params

  // Anti-IDOR: verificar que el usuario pertenece a este tenant
  const guard = await guardTenantAccess(slug)
  if (guard) return guard

  const session = await auth()
  if (!session?.user?.tenantId) return NextResponse.json({ error: "No tenant context" }, { status: 400 })

  const { searchParams } = new URL(request.url)
  const page = parseInt(searchParams.get("page") ?? "1")
  const limit = parseInt(searchParams.get("limit") ?? "20")
  const search = searchParams.get("search") ?? ""

  const where = {
    tenantId: session.user.tenantId,
    ...(search
      ? {
          OR: [
            { name: { contains: search, mode: "insensitive" as const } },
            { email: { contains: search, mode: "insensitive" as const } },
          ],
        }
      : {}),
  }

  const [users, total] = await Promise.all([
    prisma.user.findMany({
      where,
      select: { id: true, name: true, email: true, role: true, image: true, createdAt: true },
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { createdAt: "desc" },
    }),
    prisma.user.count({ where }),
  ])

  return NextResponse.json({ users, total, page, limit })
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params

  // Anti-IDOR: verificar que el usuario pertenece a este tenant
  const guard = await guardTenantAccess(slug)
  if (guard) return guard

  const session = await auth()
  if (!session?.user?.tenantId) return NextResponse.json({ error: "No tenant context" }, { status: 400 })

  const isAdmin = session.user.role === "SUPER_ADMIN" || session.user.role === "ADMIN"
  if (!isAdmin) return NextResponse.json({ error: "Forbidden" }, { status: 403 })

  const body = await request.json()
  const parsed = createUserSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 })
  }

  const existing = await prisma.user.findUnique({ where: { email: parsed.data.email.toLowerCase() } })
  if (existing) {
    return NextResponse.json({ error: "Este correo ya está registrado" }, { status: 409 })
  }

  const user = await prisma.user.create({
    data: {
      name: parsed.data.name,
      email: parsed.data.email.toLowerCase(),
      passwordHash: parsed.data.password ? await hashPassword(parsed.data.password) : null,
      role: parsed.data.role ?? UserRole.EDITOR,
      tenantId: session.user.tenantId,
      emailVerified: parsed.data.password ? new Date() : null,
    },
    select: { id: true, name: true, email: true, role: true, createdAt: true },
  })

  return NextResponse.json(user, { status: 201 })
}
