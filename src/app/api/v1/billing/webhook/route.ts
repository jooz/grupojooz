import { NextRequest, NextResponse } from "next/server"
import { handleStripeWebhook } from "@/lib/stripe/webhooks"

export async function POST(request: NextRequest) {
  try {
    const result = await handleStripeWebhook(request)
    return NextResponse.json(result)
  } catch (error) {
    console.error("[Stripe Webhook] Error:", error)
    return NextResponse.json(
      { error: "Webhook handler failed" },
      { status: 400 }
    )
  }
}