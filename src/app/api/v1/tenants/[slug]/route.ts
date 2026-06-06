import { NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { z } from "zod"
import { guardTenantAccess } from "@/lib/tenant/require-tenant"

const updateTenantSchema = z.object({
  name: z.string().min(2).optional(),
  domain: z.string().url().nullable().optional(),
  subdomain: z.string().min(1).nullable().optional(),
  customDomain: z.string().nullable().optional(),
  logoUrl: z.string().nullable().optional(),
  primaryColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
  secondaryColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
  accentColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
  modulesEnabled: z.string().optional(),
})

export async function GET(request: Request) {
  const session = await auth()
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  if (session.user.role !== "SUPER_ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 })

  const { searchParams } = new URL(request.url)
  const page = parseInt(searchParams.get("page") ?? "1")
  const limit = parseInt(searchParams.get("limit") ?? "20")
  const search = searchParams.get("search") ?? ""

  const where = search
    ? {
        OR: [
          { name: { contains: search, mode: "insensitive" as const } },
          { slug: { contains: search, mode: "insensitive" as const } },
        ],
      }
    : {}

  const [tenants, total] = await Promise.all([
    prisma.tenant.findMany({
      where,
      include: {
        _count: { select: { users: true } },
        subscriptions: { take: 1, select: { plan: true, status: true, tokensUsed: true, monthlyTokenLimit: true } },
      },
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { createdAt: "desc" },
    }),
    prisma.tenant.count({ where }),
  ])

  return NextResponse.json({ tenants, total, page, limit })
}

export async function PATCH(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params

  // Anti-IDOR: verificar que el usuario pertenece a este tenant
  const guard = await guardTenantAccess(slug)
  if (guard) return guard

  const session = await auth()
  // Solo SUPER_ADMIN puede modificar la configuración del tenant
  if (session?.user?.role !== "SUPER_ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 })

  const body = await request.json()
  const parsed = updateTenantSchema.safeParse(body)
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 })

  const tenant = await prisma.tenant.findUnique({ where: { slug } })
  if (!tenant) return NextResponse.json({ error: "Tenant not found" }, { status: 404 })

  const updated = await prisma.tenant.update({
    where: { slug },
    data: parsed.data,
  })

  return NextResponse.json(updated)
}

export async function DELETE(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const session = await auth()
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  if (session.user.role !== "SUPER_ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 })

  const { slug } = await params

  // Anti-IDOR: validar que el tenant existe y que el SUPER_ADMIN tiene acceso
  const guard = await guardTenantAccess(slug)
  if (guard) return guard

  const tenant = await prisma.tenant.findUnique({ where: { slug } })
  if (!tenant) return NextResponse.json({ error: "Tenant not found" }, { status: 404 })

  if (tenant.slug === "grupojooz") {
    return NextResponse.json({ error: "Cannot delete super admin tenant" }, { status: 400 })
  }

  await prisma.tenant.delete({ where: { slug } })
  return NextResponse.json({ success: true })
}
