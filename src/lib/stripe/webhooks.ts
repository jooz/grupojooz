import { headers } from "next/headers"
import { stripe } from "./client"
import { prisma } from "@/lib/prisma"
import type Stripe from "stripe"

const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET

export async function handleStripeWebhook(request: Request) {
  if (!webhookSecret) {
    throw new Error("STRIPE_WEBHOOK_SECRET is not configured")
  }

  const body = await request.text()
  const signature = headers().get("stripe-signature")

  if (!signature) {
    throw new Error("Missing stripe-signature header")
  }

  let event: Stripe.Event

  try {
    event = stripe.webhooks.constructEvent(body, signature, webhookSecret)
  } catch (err) {
    console.error("Webhook signature verification failed:", err)
    throw new Error("Webhook signature verification failed")
  }

  console.log(`[Stripe Webhook] Received event: ${event.type}`)

  try {
    switch (event.type) {
      case "checkout.session.completed":
        await handleCheckoutCompleted(event.data.object as Stripe.Checkout.Session)
        break

      case "customer.subscription.created":
      case "customer.subscription.updated":
        await handleSubscriptionUpdated(event.data.object as Stripe.Subscription)
        break

      case "customer.subscription.deleted":
        await handleSubscriptionDeleted(event.data.object as Stripe.Subscription)
        break

      case "invoice.payment_succeeded":
        await handlePaymentSucceeded(event.data.object as Stripe.Invoice)
        break

      case "invoice.payment_failed":
        await handlePaymentFailed(event.data.object as Stripe.Invoice)
        break

      default:
        console.log(`[Stripe Webhook] Unhandled event type: ${event.type}`)
    }

    return { received: true }
  } catch (error) {
    console.error(`[Stripe Webhook] Error handling ${event.type}:`, error)
    throw error
  }
}

async function handleCheckoutCompleted(session: Stripe.Checkout.Session) {
  const tenantId = session.metadata?.tenantId
  const plan = session.metadata?.plan

  if (!tenantId || !plan) {
    console.error("[Stripe] Missing metadata in checkout session")
    return
  }

  const subscription = await prisma.subscription.findUnique({
    where: { tenantId },
  })

  if (!subscription) {
    console.error(`[Stripe] Subscription not found for tenant: ${tenantId}`)
    return
  }

  const stripeSubscription = await stripe.subscriptions.retrieve(
    session.subscription as string
  )

  await prisma.subscription.update({
    where: { tenantId },
    data: {
      plan: plan.toUpperCase() as any,
      status: "ACTIVE",
      stripeSubscriptionId: stripeSubscription.id,
      stripeCustomerId: stripeSubscription.customer as string,
      currentPeriodStart: new Date(stripeSubscription.current_period_start * 1000),
      currentPeriodEnd: new Date(stripeSubscription.current_period_end * 1000),
      monthlyTokenLimit: getMonthlyTokenLimit(plan),
      tokensUsed: 0, // Reset tokens on new subscription
    },
  })

  console.log(`[Stripe] Subscription activated for tenant: ${tenantId}, plan: ${plan}`)
}

async function handleSubscriptionUpdated(stripeSubscription: Stripe.Subscription) {
  const tenantId = stripeSubscription.metadata?.tenantId
  const plan = stripeSubscription.metadata?.plan

  if (!tenantId) {
    console.error("[Stripe] Missing tenantId in subscription metadata")
    return
  }

  const statusMap: Record<Stripe.Subscription.Status, string> = {
    active: "ACTIVE",
    past_due: "PAST_DUE",
    canceled: "CANCELED",
    incomplete: "TRIAL",
    incomplete_expired: "EXPIRED",
    trialing: "TRIAL",
    unpaid: "PAST_DUE",
    paused: "PAST_DUE",
  }

  await prisma.subscription.update({
    where: { tenantId },
    data: {
      status: statusMap[stripeSubscription.status] ?? "ACTIVE",
      plan: (plan?.toUpperCase() as any) ?? undefined,
      currentPeriodStart: new Date(stripeSubscription.current_period_start * 1000),
      currentPeriodEnd: new Date(stripeSubscription.current_period_end * 1000),
      monthlyTokenLimit: plan ? getMonthlyTokenLimit(plan) : undefined,
    },
  })

  console.log(`[Stripe] Subscription updated for tenant: ${tenantId}, status: ${stripeSubscription.status}`)
}

async function handleSubscriptionDeleted(stripeSubscription: Stripe.Subscription) {
  const tenantId = stripeSubscription.metadata?.tenantId

  if (!tenantId) {
    console.error("[Stripe] Missing tenantId in deleted subscription metadata")
    return
  }

  await prisma.subscription.update({
    where: { tenantId },
    data: {
      status: "CANCELED",
      stripeSubscriptionId: null,
    },
  })

  console.log(`[Stripe] Subscription canceled for tenant: ${tenantId}`)
}

async function handlePaymentSucceeded(invoice: Stripe.Invoice) {
  const subscriptionId = invoice.subscription as string
  if (!subscriptionId) return

  const stripeSubscription = await stripe.subscriptions.retrieve(subscriptionId)
  const tenantId = stripeSubscription.metadata?.tenantId

  if (!tenantId) return

  await prisma.subscription.update({
    where: { tenantId },
    data: {
      status: "ACTIVE",
      currentPeriodStart: new Date(stripeSubscription.current_period_start * 1000),
      currentPeriodEnd: new Date(stripeSubscription.current_period_end * 1000),
    },
  })

  console.log(`[Stripe] Payment succeeded for tenant: ${tenantId}`)
}

async function handlePaymentFailed(invoice: Stripe.Invoice) {
  const subscriptionId = invoice.subscription as string
  if (!subscriptionId) return

  const stripeSubscription = await stripe.subscriptions.retrieve(subscriptionId)
  const tenantId = stripeSubscription.metadata?.tenantId

  if (!tenantId) return

  await prisma.subscription.update({
    where: { tenantId },
    data: {
      status: "PAST_DUE",
    },
  })

  console.log(`[Stripe] Payment failed for tenant: ${tenantId}`)
}

function getMonthlyTokenLimit(plan: string): number {
  const planKey = plan.toUpperCase() as keyof typeof import("./client").PLANS
  const { PLANS } = require("./client")
  return PLANS[planKey]?.monthlyTokens ?? 100000
}