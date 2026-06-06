import { NextRequest, NextResponse } from "next/server"

interface RateLimitConfig {
  windowMs: number
  maxRequests: number
  keyPrefix: string
}

interface RateLimitInfo {
  limit: number
  remaining: number
  reset: number
  retryAfter?: number
}

const memoryStore = new Map<string, { count: number; resetAt: number }>()

function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for")
  const realIp = request.headers.get("x-real-ip")
  const cfConnectingIp = request.headers.get("cf-connecting-ip")

  if (cfConnectingIp) return cfConnectingIp
  if (realIp) return realIp
  if (forwarded) return forwarded.split(",")[0].trim()
  return request.ip ?? "unknown"
}

function getKey(request: NextRequest, prefix: string, customKey?: string): string {
  if (customKey) return `${prefix}:${customKey}`
  const ip = getClientIp(request)
  const userAgent = request.headers.get("user-agent") ?? "unknown"
  return `${prefix}:${ip}:${Buffer.from(userAgent).toString("base64").slice(0, 16)}`
}

export function createRateLimiter(config: RateLimitConfig) {
  const { windowMs, maxRequests, keyPrefix } = config

  return async function rateLimit(
    request: NextRequest,
    customKey?: string
  ): Promise<{ success: boolean; info: RateLimitInfo; response?: NextResponse }> {
    const key = getKey(request, keyPrefix, customKey)
    const now = Date.now()

    let record = memoryStore.get(key)

    if (!record || now > record.resetAt) {
      record = { count: 0, resetAt: now + windowMs }
      memoryStore.set(key, record)
    }

    record.count++

    const remaining = Math.max(0, maxRequests - record.count)
    const reset = Math.ceil(record.resetAt / 1000)

    const info: RateLimitInfo = {
      limit: maxRequests,
      remaining,
      reset,
    }

    if (record.count > maxRequests) {
      info.retryAfter = Math.ceil((record.resetAt - now) / 1000)
      const response = NextResponse.json(
        {
          error: "Too Many Requests",
          message: `Rate limit exceeded. Try again in ${info.retryAfter} seconds.`,
        },
        { status: 429 }
      )
      response.headers.set("X-RateLimit-Limit", String(maxRequests))
      response.headers.set("X-RateLimit-Remaining", "0")
      response.headers.set("X-RateLimit-Reset", String(reset))
      response.headers.set("Retry-After", String(info.retryAfter))
      return { success: false, info, response }
    }

    return { success: true, info }
  }
}

export const authRateLimiter = createRateLimiter({
  windowMs: 60 * 1000, // 1 minuto
  maxRequests: 5, // 5 intentos por minuto
  keyPrefix: "auth",
})

export const apiRateLimiter = createRateLimiter({
  windowMs: 60 * 1000, // 1 minuto
  maxRequests: 60, // 60 requests por minuto
  keyPrefix: "api",
})

export const ragRateLimiter = createRateLimiter({
  windowMs: 60 * 1000, // 1 minuto
  maxRequests: 20, // 20 queries RAG por minuto
  keyPrefix: "rag",
})

export async function withRateLimit(
  request: NextRequest,
  limiter: ReturnType<typeof createRateLimiter>,
  customKey?: string
): Promise<NextResponse | null> {
  const result = await limiter(request, customKey)

  if (!result.success && result.response) {
    return result.response
  }

  return null
}

export function addRateLimitHeaders(response: NextResponse, info: RateLimitInfo): void {
  response.headers.set("X-RateLimit-Limit", String(info.limit))
  response.headers.set("X-RateLimit-Remaining", String(info.remaining))
  response.headers.set("X-RateLimit-Reset", String(info.reset))
  if (info.retryAfter) {
    response.headers.set("Retry-After", String(info.retryAfter))
  }
}

export function cleanupRateLimitStore(): void {
  const now = Date.now()
  for (const [key, record] of memoryStore.entries()) {
    if (now > record.resetAt) {
      memoryStore.delete(key)
    }
  }
}

setInterval(cleanupRateLimitStore, 60 * 1000)