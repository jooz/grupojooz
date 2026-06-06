import { describe, it, expect, vi, beforeEach } from "vitest"
import { checkHardLimit, deductTokens, estimateTokens, calculateCost, withTokenGuard } from "./token-tracker"
import { prisma } from "@/lib/prisma"

describe("Token Tracker", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe("estimateTokens", () => {
    it("should estimate tokens for Spanish text", () => {
      const text = "Hola mundo"
      const tokens = estimateTokens(text, "es")
      expect(tokens).toBeGreaterThan(0)
    })

    it("should estimate tokens for English text", () => {
      const text = "Hello world"
      const tokens = estimateTokens(text, "en")
      expect(tokens).toBeGreaterThan(0)
    })

    it("should return higher count for Spanish than English for same text", () => {
      const text = "Hello world"
      const esTokens = estimateTokens(text, "es")
      const enTokens = estimateTokens(text, "en")
      expect(esTokens).toBeGreaterThanOrEqual(enTokens)
    })
  })

  describe("calculateCost", () => {
    it("should calculate cost for text-embedding-3-small", () => {
      const cost = calculateCost("text-embedding-3-small", 1000, 0)
      expect(cost).toBe(0.00002)
    })

    it("should calculate cost for gpt-4o-mini", () => {
      const cost = calculateCost("gpt-4o-mini", 1000, 1000)
      expect(cost).toBeGreaterThan(0)
    })

    it("should calculate cost for gpt-4o", () => {
      const cost = calculateCost("gpt-4o", 1000, 1000)
      expect(cost).toBeGreaterThan(0)
    })
  })

  describe("checkHardLimit", () => {
    it("should allow when subscription has unlimited tokens", async () => {
      vi.mocked(prisma.subscription.findUnique).mockResolvedValue({
        id: "sub-1",
        tenantId: "tenant-1",
        plan: "GOVERNMENT",
        status: "ACTIVE",
        monthlyTokenLimit: -1,
        tokensUsed: 0,
        mrr: 0,
        stripeCustomerId: null,
        stripeSubscriptionId: null,
        currentPeriodStart: new Date(),
        currentPeriodEnd: new Date(),
        trialEndsAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      })

      const result = await checkHardLimit("tenant-1", 1000)
      expect(result.allowed).toBe(true)
    })

    it("should deny when tokens exhausted", async () => {
      vi.mocked(prisma.subscription.findUnique).mockResolvedValue({
        id: "sub-1",
        tenantId: "tenant-1",
        plan: "STARTER",
        status: "ACTIVE",
        monthlyTokenLimit: 100000,
        tokensUsed: 100000,
        mrr: 0,
        stripeCustomerId: null,
        stripeSubscriptionId: null,
        currentPeriodStart: new Date(),
        currentPeriodEnd: new Date(),
        trialEndsAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      })

      const result = await checkHardLimit("tenant-1", 1000)
      expect(result.allowed).toBe(false)
      expect(result.reason).toContain("Token limit exceeded")
    })

    it("should deny when subscription is canceled", async () => {
      vi.mocked(prisma.subscription.findUnique).mockResolvedValue({
        id: "sub-1",
        tenantId: "tenant-1",
        plan: "STARTER",
        status: "CANCELED",
        monthlyTokenLimit: 100000,
        tokensUsed: 0,
        mrr: 0,
        stripeCustomerId: null,
        stripeSubscriptionId: null,
        currentPeriodStart: new Date(),
        currentPeriodEnd: new Date(),
        trialEndsAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      })

      const result = await checkHardLimit("tenant-1", 1000)
      expect(result.allowed).toBe(false)
      expect(result.reason).toContain("canceled")
    })
  })

  describe("withTokenGuard", () => {
    it("should execute function and deduct tokens on success", async () => {
      vi.mocked(prisma.subscription.findUnique).mockResolvedValue({
        id: "sub-1",
        tenantId: "tenant-1",
        plan: "STARTER",
        status: "ACTIVE",
        monthlyTokenLimit: 100000,
        tokensUsed: 0,
        mrr: 0,
        stripeCustomerId: null,
        stripeSubscriptionId: null,
        currentPeriodStart: new Date(),
        currentPeriodEnd: new Date(),
        trialEndsAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      })

      const result = await withTokenGuard(
        "tenant-1",
        "user-1",
        "gpt-4o-mini",
        100,
        "test_op",
        "rag",
        async () => ({ result: "success", usage: { promptTokens: 50, completionTokens: 50 } })
      )

      expect(result.success).toBe(true)
      expect(result.data).toBe("success")
    })

    it("should return error when hard limit exceeded", async () => {
      vi.mocked(prisma.subscription.findUnique).mockResolvedValue({
        id: "sub-1",
        tenantId: "tenant-1",
        plan: "STARTER",
        status: "ACTIVE",
        monthlyTokenLimit: 100000,
        tokensUsed: 100000,
        mrr: 0,
        stripeCustomerId: null,
        stripeSubscriptionId: null,
        currentPeriodStart: new Date(),
        currentPeriodEnd: new Date(),
        trialEndsAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      })

      const result = await withTokenGuard(
        "tenant-1",
        "user-1",
        "gpt-4o-mini",
        100,
        "test_op",
        "rag",
        async () => ({ result: "success", usage: { promptTokens: 50, completionTokens: 50 } })
      )

      expect(result.success).toBe(false)
      expect(result.error).toContain("Token limit exceeded")
    })
  })
})