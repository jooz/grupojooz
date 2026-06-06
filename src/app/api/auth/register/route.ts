import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { hashPassword } from "@/lib/auth"
import { createTenantSchema, seedTenantSchema, generateSchemaName } from "@/lib/tenant/multi-tenant"
import { z } from "zod"
import { PlanTier, SubscriptionStatus, UserRole } from "@prisma/client"

const registerSchema = z.object({
  name: z.string().min(2, "El nombre debe tener al menos 2 caracteres"),
  email: z.string().email("Email inválido"),
  password: z.string().min(8, "La contraseña debe tener al menos 8 caracteres"),
  tenantName: z.string().min(2, "El nombre de la institución debe tener al menos 2 caracteres"),
  tenantSlug: z
    .string()
    .min(2, "El slug debe tener al menos 2 caracteres")
    .regex(/^[a-z0-9-]+$/, "Solo letras minúsculas, números y guiones"),
})

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const parsed = registerSchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Datos inválidos", fieldErrors: parsed.error.flatten().fieldErrors },
        { status: 400 }
      )
    }

    const { name, email, password, tenantName, tenantSlug } = parsed.data

    const existingUser = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
    })
    if (existingUser) {
      return NextResponse.json({ error: "Este correo ya está registrado" }, { status: 409 })
    }

    const existingTenant = await prisma.tenant.findUnique({ where: { slug: tenantSlug } })
    if (existingTenant) {
      return NextResponse.json(
        { error: "Este slug de institución ya está en uso. Elija otro." },
        { status: 409 }
      )
    }

    const passwordHash = await hashPassword(password)
    const schemaName = generateSchemaName(tenantSlug)

    const tenant = await prisma.tenant.create({
      data: {
        name: tenantName,
        slug: tenantSlug,
        schema: schemaName,
        subdomain: tenantSlug,
        modulesEnabled: JSON.stringify(["gov", "rag"]),
      },
    })

    try {
      await createTenantSchema(schemaName)
      await seedTenantSchema(schemaName, tenant.id)
    } catch (schemaErr) {
      await prisma.tenant.delete({ where: { id: tenant.id } })
      throw schemaErr
    }

    await prisma.subscription.create({
      data: {
        tenantId: tenant.id,
        plan: PlanTier.FREE,
        status: SubscriptionStatus.TRIAL,
        monthlyTokenLimit: 100000,
        trialEndsAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
      },
    })

    const user = await prisma.user.create({
      data: {
        name,
        email: email.toLowerCase(),
        passwordHash,
        role: UserRole.ADMIN,
        tenantId: tenant.id,
        emailVerified: new Date(),
      },
    })

    return NextResponse.json(
      {
        message: "Cuenta creada exitosamente",
        tenant: { id: tenant.id, name: tenant.name, slug: tenant.slug },
        user: { id: user.id, email: user.email, name: user.name },
      },
      { status: 201 }
    )
  } catch (err) {
    console.error("[REGISTER_ERROR]", err)
    return NextResponse.json({ error: "Error interno del servidor" }, { status: 500 })
  }
}