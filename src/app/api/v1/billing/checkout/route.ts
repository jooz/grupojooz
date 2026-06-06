import { NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { z } from "zod"
import { PlanTier } from "@prisma/client"
import { createCheckoutSession, PLANS, type PlanKey } from "@/lib/stripe/checkout"

const checkoutSchema = z.object({
  plan: z.nativeEnum(PlanTier),
  interval: z.enum(["monthly", "annual"]).default("monthly"),
})

const PLAN_KEY_MAP: Record<string, PlanKey> = {
  STARTER: "STARTER",
  PROFESSIONAL: "PROFESSIONAL",
  ENTERPRISE: "ENTERPRISE",
  GOVERNMENT: "GOVERNMENT",
}

export async function POST(request: Request) {
  const session = await auth()
  if (!session?.user?.tenantId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
  if (session.user.role !== "ADMIN" && session.user.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 })
  }

  const parsed = checkoutSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 })
  }

  const planKey = PLAN_KEY_MAP[parsed.data.plan]
  if (!planKey || !PLANS[planKey].priceId) {
    return NextResponse.json({ error: "Plan not available or not configured" }, { status: 400 })
  }

  const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"
  const successUrl = `${baseUrl}/app/${session.user.tenantSlug}/settings/billing?success=true`
  const cancelUrl = `${baseUrl}/app/${session.user.tenantSlug}/settings/billing?canceled=true`

  try {
    const checkoutSession = await createCheckoutSession({
      tenantId: session.user.tenantId,
      plan: planKey,
      successUrl,
      cancelUrl,
      customerEmail: session.user.email ?? undefined,
    })

    return NextResponse.json({
      checkoutUrl: checkoutSession.url,
      sessionId: checkoutSession.id,
    })
  } catch (error) {
    console.error("[Checkout] Error creating session:", error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to create checkout session" },
      { status: 500 }
    )
  }
}