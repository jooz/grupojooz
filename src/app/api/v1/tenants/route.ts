import { NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { PlanTier, SubscriptionStatus } from "@prisma/client"
import { z } from "zod"

const createSchema = z.object({
  name: z.string().min(1),
  slug: z.string().min(2).regex(/^[a-z0-9-]+$/),
  subdomain: z.string().optional(),
  modulesEnabled: z.array(z.string()).optional(),
})

export async function GET() {
  const session = await auth()
  if (!session?.user || session.user.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const tenants = await prisma.tenant.findMany({
    include: {
      _count: { select: { users: true, documents: true } },
      subscriptions: true,
    },
    orderBy: { createdAt: "desc" },
  })

  return NextResponse.json(tenants)
}

export async function POST(request: Request) {
  const session = await auth()
  if (!session?.user || session.user.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const body = await request.json()
  const parsed = createSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 })
  }

  const { generateSchemaName } = await import("@/lib/tenant/multi-tenant")
  const schemaName = generateSchemaName(parsed.data.slug)

  const tenant = await prisma.tenant.create({
    data: {
      name: parsed.data.name,
      slug: parsed.data.slug,
      subdomain: parsed.data.subdomain ?? parsed.data.slug,
      schema: schemaName,
      modulesEnabled: JSON.stringify(parsed.data.modulesEnabled ?? ["gov", "rag"]),
    },
  })

  await prisma.subscription.create({
    data: {
      tenantId: tenant.id,
      plan: PlanTier.FREE,
      status: SubscriptionStatus.TRIAL,
      monthlyTokenLimit: 100000,
      trialEndsAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
    },
  })

  return NextResponse.json(tenant, { status: 201 })
}
