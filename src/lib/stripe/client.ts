import Stripe from "stripe"

if (!process.env.STRIPE_SECRET_KEY) {
  throw new Error("STRIPE_SECRET_KEY is not set in environment variables")
}

export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
  apiVersion: "2024-12-18.acacia",
  typescript: true,
  maxNetworkRetries: 3,
})

export const PLANS = {
  FREE: {
    name: "Free",
    priceId: null,
    monthlyTokens: 100000,
    features: ["Basic RAG", "100 documents", "Community support"],
  },
  STARTER: {
    name: "Starter",
    priceId: process.env.STRIPE_PRICE_STARTER ?? "price_starter_monthly",
    monthlyTokens: 1000000,
    features: ["Full RAG", "1000 documents", "Email support", "Custom domain"],
  },
  PROFESSIONAL: {
    name: "Professional",
    priceId: process.env.STRIPE_PRICE_PROFESSIONAL ?? "price_professional_monthly",
    monthlyTokens: 5000000,
    features: ["Full RAG + Gov module", "10000 documents", "Priority support", "Custom domain", "SSO"],
  },
  ENTERPRISE: {
    name: "Enterprise",
    priceId: process.env.STRIPE_PRICE_ENTERPRISE ?? "price_enterprise_monthly",
    monthlyTokens: -1, // Unlimited
    features: ["All modules", "Unlimited documents", "24/7 support", "Custom domain", "SSO", "On-premise option", "SLA"],
  },
  GOVERNMENT: {
    name: "Government",
    priceId: process.env.STRIPE_PRICE_GOVERNMENT ?? "price_government_monthly",
    monthlyTokens: -1, // Unlimited
    features: ["All modules", "Unlimited documents", "Gov module", "Legal compliance", "On-premise", "Dedicated support"],
  },
} as const

export type PlanKey = keyof typeof PLANS

export function getPlanFromPriceId(priceId: string): PlanKey | null {
  for (const [key, plan] of Object.entries(PLANS)) {
    if (plan.priceId === priceId) return key as PlanKey
  }
  return null
}

export function getMonthlyTokenLimit(plan: PlanKey): number {
  return PLANS[plan].monthlyTokens
}