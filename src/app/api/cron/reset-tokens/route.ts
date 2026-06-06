import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"

const CRON_SECRET = process.env.CRON_SECRET

export async function GET(request: Request) {
  const authHeader = request.headers.get("authorization")
  const cronSecret = request.headers.get("x-cron-secret")

  // Verificar autenticación: ya sea via CRON_SECRET en header o via auth de usuario admin
  const isCronRequest = cronSecret === CRON_SECRET
  const isAdminRequest = async () => {
    const session = await auth()
    return session?.user?.role === "SUPER_ADMIN"
  }

  if (!isCronRequest && !(await isAdminRequest())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    const now = new Date()

    // Encontrar suscripciones que necesitan reset de tokens
    // Reset cuando currentPeriodEnd <= now (el período actual terminó)
    const subscriptionsToReset = await prisma.subscription.findMany({
      where: {
        currentPeriodEnd: {
          lte: now,
        },
        status: {
          in: ["ACTIVE", "TRIAL", "PAST_DUE"],
        },
      },
      select: {
        id: true,
        tenantId: true,
        plan: true,
        currentPeriodStart: true,
        currentPeriodEnd: true,
      },
    })

    let resetCount = 0
    const errors: Array<{ tenantId: string; error: string }> = []

    for (const sub of subscriptionsToReset) {
      try {
        // Calcular nuevo período
        const periodDuration = sub.currentPeriodEnd.getTime() - sub.currentPeriodStart.getTime()
        const newPeriodStart = new Date(sub.currentPeriodEnd.getTime())
        const newPeriodEnd = new Date(newPeriodStart.getTime() + periodDuration)

        await prisma.subscription.update({
          where: { id: sub.id },
          data: {
            tokensUsed: 0,
            currentPeriodStart: newPeriodStart,
            currentPeriodEnd: newPeriodEnd,
          },
        })

        resetCount++
        console.log(`[Cron] Tokens reset for tenant: ${sub.tenantId}, new period: ${newPeriodStart.toISOString()} - ${newPeriodEnd.toISOString()}`)
      } catch (error) {
        const errorMsg = error instanceof Error ? error.message : "Unknown error"
        errors.push({ tenantId: sub.tenantId, error: errorMsg })
        console.error(`[Cron] Failed to reset tokens for tenant ${sub.tenantId}:`, error)
      }
    }

    return NextResponse.json({
      success: true,
      resetCount,
      errors: errors.length > 0 ? errors : undefined,
      timestamp: now.toISOString(),
    })
  } catch (error) {
    console.error("[Cron] Token reset failed:", error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Cron job failed" },
      { status: 500 }
    )
  }
}

export async function POST(request: Request) {
  return GET(request)
}