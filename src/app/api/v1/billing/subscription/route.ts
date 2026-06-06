import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { createBillingPortalSession } from "@/lib/stripe/checkout"

export async function GET() {
  const session = await auth()
  if (!session?.user?.tenantId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const subscription = await prisma.subscription.findUnique({
    where: { tenantId: session.user.tenantId },
    include: { tenant: { select: { name: true, primaryColor: true } } },
  })

  if (!subscription) {
    return NextResponse.json({ error: "No subscription found" }, { status: 404 })
  }

  return NextResponse.json({
    plan: subscription.plan,
    status: subscription.status,
    monthlyTokenLimit: subscription.monthlyTokenLimit,
    tokensUsed: subscription.tokensUsed,
    tokensRemaining: Math.max(0, subscription.monthlyTokenLimit - subscription.tokensUsed),
    mrr: subscription.mrr,
    currentPeriodStart: subscription.currentPeriodStart,
    currentPeriodEnd: subscription.currentPeriodEnd,
    trialEndsAt: subscription.trialEndsAt,
    features: getPlanFeatures(subscription.plan),
  })
}

export async function PATCH(request: NextRequest) {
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

  const { action } = body as { action: string }

  if (action === "portal") {
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"
    const returnUrl = `${baseUrl}/app/${session.user.tenantSlug}/settings/billing`

    try {
      const portalSession = await createBillingPortalSession(
        session.user.tenantId,
        returnUrl
      )
      return NextResponse.json({ portalUrl: portalSession.url })
    } catch (error) {
      console.error("[Billing Portal] Error:", error)
      return NextResponse.json(
        { error: error instanceof Error ? error.message : "Failed to create portal session" },
        { status: 500 }
      )
    }
  }

  if (action === "cancel") {
    return NextResponse.json({ error: "Cancellation not implemented yet" }, { status: 501 })
  }

  return NextResponse.json({ error: "Invalid action" }, { status: 400 })
}

function getPlanFeatures(plan: string) {
  const features: Record<string, { tokens: number; modules: string[]; support: string; api: boolean }> = {
    FREE: { tokens: 100_000, modules: ["gov", "rag"], support: "community", api: false },
    STARTER: { tokens: 500_000, modules: ["gov", "rag", "messaging"], support: "email", api: true },
    PROFESSIONAL: { tokens: 2_000_000, modules: ["gov", "rag", "messaging", "education"], support: "priority", api: true },
    ENTERPRISE: { tokens: 10_000_000, modules: ["gov", "rag", "messaging", "education", "commerce"], support: "dedicated", api: true },
    GOVERNMENT: { tokens: -1, modules: ["gov", "rag", "messaging", "education", "commerce"], support: "dedicated", api: true },
  }
  return features[plan] ?? features.FREE
}