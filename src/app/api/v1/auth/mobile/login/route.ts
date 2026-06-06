import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { hashPassword, comparePasswords } from "@/lib/auth"
import { generateMobileTokens } from "@/lib/jwt"
import { z } from "zod"
import { apiRateLimiter, addRateLimitHeaders } from "@/lib/rate-limit"

const loginSchema = z.object({
  email: z.string().email("Email inválido"),
  password: z.string().min(1, "Contraseña requerida"),
  tenantSlug: z.string().optional(),
  tenantDomain: z.string().optional(),
})

export async function POST(request: NextRequest) {
  // Rate limiting
  const rateLimitResult = await apiRateLimiter(request)
  if (!rateLimitResult.success && rateLimitResult.response) {
    return rateLimitResult.response
  }

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 })
  }

  const parsed = loginSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 })
  }

  const { email, password, tenantSlug, tenantDomain } = parsed.data

  // Resolver tenant
  let tenant
  if (tenantDomain) {
    tenant = await prisma.tenant.findFirst({
      where: {
        OR: [
          { customDomain: tenantDomain },
          { domain: tenantDomain },
          { subdomain: tenantDomain },
        ],
      },
    })
  } else if (tenantSlug) {
    tenant = await prisma.tenant.findUnique({ where: { slug: tenantSlug } })
  } else {
    return NextResponse.json(
      { error: "tenantSlug or tenantDomain required" },
      { status: 400 }
    )
  }

  if (!tenant) {
    return NextResponse.json({ error: "Tenant not found" }, { status: 404 })
  }

  // Buscar usuario en el tenant
  const user = await prisma.user.findFirst({
    where: {
      email: email.toLowerCase(),
      tenantId: tenant.id,
    },
  })

  if (!user || !user.passwordHash) {
    return NextResponse.json({ error: "Invalid credentials" }, { status: 401 })
  }

  const isValid = await comparePasswords(password, user.passwordHash)
  if (!isValid) {
    return NextResponse.json({ error: "Invalid credentials" }, { status: 401 })
  }

  // Generar tokens móviles
  const tokens = await generateMobileTokens(
    user.id,
    tenant.id,
    tenant.slug,
    user.role,
    user.email ?? ""
  )

  const response = NextResponse.json({
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      tenantId: tenant.id,
      tenantSlug: tenant.slug,
      tenantName: tenant.name,
    },
    tokens,
  })

  addRateLimitHeaders(response, rateLimitResult.info)
  return response
}