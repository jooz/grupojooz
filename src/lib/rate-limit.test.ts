import { describe, it, expect, vi, beforeEach } from "vitest"
import { createRateLimiter, authRateLimiter, apiRateLimiter, withRateLimit, addRateLimitHeaders } from "./rate-limit"
import { NextRequest, NextResponse } from "next/server"

function createMockRequest(headers: Record<string, string> = {}): NextRequest {
  const h = new Headers(headers)
  return new NextRequest("http://localhost:3000/api/test", { headers: h })
}

describe("Rate Limiter", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.useFakeTimers()
  })

  describe("createRateLimiter", () => {
    it("should allow requests under limit", async () => {
      const limiter = createRateLimiter({
        windowMs: 60000,
        maxRequests: 5,
        keyPrefix: "test",
      })

      const request = createMockRequest({ "x-forwarded-for": "192.168.1.1" })

      for (let i = 0; i < 5; i++) {
        const result = await limiter(request)
        expect(result.success).toBe(true)
        expect(result.info.remaining).toBe(4 - i)
      }
    })

    it("should deny requests over limit", async () => {
      const limiter = createRateLimiter({
        windowMs: 60000,
        maxRequests: 2,
        keyPrefix: "test",
      })

      const request = createMockRequest({ "x-forwarded-for": "192.168.1.2" })

      await limiter(request)
      await limiter(request)
      const result = await limiter(request)

      expect(result.success).toBe(false)
      expect(result.response).toBeInstanceOf(NextResponse)
      expect(result.response?.status).toBe(429)
    })

    it("should use custom key when provided", async () => {
      const limiter = createRateLimiter({
        windowMs: 60000,
        maxRequests: 1,
        keyPrefix: "test",
      })

      const request = createMockRequest({ "x-forwarded-for": "192.168.1.3" })

      const result1 = await limiter(request, "custom-key")
      expect(result1.success).toBe(true)

      const result2 = await limiter(request, "custom-key")
      expect(result2.success).toBe(false)
    })

    it("should reset after window expires", async () => {
      const limiter = createRateLimiter({
        windowMs: 1000,
        maxRequests: 1,
        keyPrefix: "test",
      })

      const request = createMockRequest({ "x-forwarded-for": "192.168.1.4" })

      await limiter(request)
      vi.advanceTimersByTime(1500)
      const result = await limiter(request)

      expect(result.success).toBe(true)
    })
  })

  describe("authRateLimiter", () => {
    it("should allow 5 requests per minute", async () => {
      const request = createMockRequest({ "x-forwarded-for": "192.168.1.5" })

      for (let i = 0; i < 5; i++) {
        const result = await authRateLimiter(request)
        expect(result.success).toBe(true)
      }

      const result = await authRateLimiter(request)
      expect(result.success).toBe(false)
    })
  })

  describe("apiRateLimiter", () => {
    it("should allow 60 requests per minute", async () => {
      const request = createMockRequest({ "x-forwarded-for": "192.168.1.6" })

      for (let i = 0; i < 60; i++) {
        const result = await apiRateLimiter(request)
        expect(result.success).toBe(true)
      }

      const result = await apiRateLimiter(request)
      expect(result.success).toBe(false)
    })
  })

  describe("addRateLimitHeaders", () => {
    it("should add rate limit headers to response", () => {
      const response = new NextResponse()
      addRateLimitHeaders(response, { limit: 100, remaining: 99, reset: 1234567890 })

      expect(response.headers.get("X-RateLimit-Limit")).toBe("100")
      expect(response.headers.get("X-RateLimit-Remaining")).toBe("99")
      expect(response.headers.get("X-RateLimit-Reset")).toBe("1234567890")
    })

    it("should add retry-after header when provided", () => {
      const response = new NextResponse()
      addRateLimitHeaders(response, { limit: 100, remaining: 0, reset: 1234567890, retryAfter: 60 })

      expect(response.headers.get("Retry-After")).toBe("60")
    })
  })

  describe("withRateLimit", () => {
    it("should return null when rate limit passes", async () => {
      const request = createMockRequest({ "x-forwarded-for": "192.168.1.7" })
      const result = await withRateLimit(request, apiRateLimiter)
      expect(result).toBeNull()
    })

    it("should return response when rate limit exceeded", async () => {
      const limiter = createRateLimiter({
        windowMs: 60000,
        maxRequests: 1,
        keyPrefix: "test",
      })

      const request = createMockRequest({ "x-forwarded-for": "192.168.1.8" })
      await limiter(request)
      const result = await withRateLimit(request, limiter)

      expect(result).toBeInstanceOf(NextResponse)
      expect(result?.status).toBe(429)
    })
  })
})