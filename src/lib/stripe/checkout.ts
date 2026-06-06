import { stripe, PLANS, type PlanKey } from "./client"
import { prisma } from "@/lib/prisma"

export interface CreateCheckoutSessionParams {
  tenantId: string
  plan: PlanKey
  successUrl: string
  cancelUrl: string
  customerEmail?: string
}

/**
 * Crea una sesión de checkout de Stripe para suscripción.
 */
export async function createCheckoutSession({
  tenantId,
  plan,
  successUrl,
  cancelUrl,
  customerEmail,
}: CreateCheckoutSessionParams) {
  const planConfig = PLANS[plan]
  if (!planConfig.priceId) {
    throw new Error(`Plan ${plan} no tiene priceId configurado`)
  }

  // Obtener o crear cliente de Stripe
  const tenant = await prisma.tenant.findUnique({
    where: { id: tenantId },
    include: { subscriptions: true },
  })

  if (!tenant) {
    throw new Error("Tenant not found")
  }

  let customerId = tenant.subscriptions[0]?.stripeCustomerId

  if (!customerId) {
    const customer = await stripe.customers.create({
      email: customerEmail ?? tenant.name.toLowerCase().replace(/\s+/g, "") + "@tenant.local",
      name: tenant.name,
      metadata: {
        tenantId: tenant.id,
        tenantSlug: tenant.slug,
      },
    })
    customerId = customer.id

    await prisma.subscription.update({
      where: { tenantId },
      data: { stripeCustomerId: customerId },
    })
  }

  const session = await stripe.checkout.sessions.create({
    customer: customerId,
    mode: "subscription",
    payment_method_types: ["card"],
    line_items: [
      {
        price: planConfig.priceId,
        quantity: 1,
      },
    ],
    success_url: successUrl,
    cancel_url: cancelUrl,
    metadata: {
      tenantId,
      plan,
    },
    subscription_data: {
      metadata: {
        tenantId,
        plan,
      },
    },
    allow_promotion_codes: true,
    billing_address_collection: "required",
  })

  return session
}

/**
 * Crea una sesión del portal de facturación de Stripe.
 */
export async function createBillingPortalSession(
  tenantId: string,
  returnUrl: string
) {
  const subscription = await prisma.subscription.findUnique({
    where: { tenantId },
  })

  if (!subscription?.stripeCustomerId) {
    throw new Error("No Stripe customer found for this tenant")
  }

  const session = await stripe.billingPortal.sessions.create({
    customer: subscription.stripeCustomerId,
    return_url: returnUrl,
  })

  return session
}

/**
 * Obtiene la suscripción actual de un tenant desde Stripe.
 */
export async function getStripeSubscription(tenantId: string) {
  const subscription = await prisma.subscription.findUnique({
    where: { tenantId },
  })

  if (!subscription?.stripeSubscriptionId) {
    return null
  }

  return stripe.subscriptions.retrieve(subscription.stripeSubscriptionId)
}

/**
 * Cancela una suscripción en Stripe.
 */
export async function cancelStripeSubscription(tenantId: string) {
  const subscription = await prisma.subscription.findUnique({
    where: { tenantId },
  })

  if (!subscription?.stripeSubscriptionId) {
    throw new Error("No Stripe subscription found")
  }

  await stripe.subscriptions.cancel(subscription.stripeSubscriptionId)
}