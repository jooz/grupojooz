import { NextRequest, NextResponse } from "next/server"
import { validateMobileAuth, revokeRefreshToken } from "@/lib/jwt"
import { apiRateLimiter, addRateLimitHeaders } from "@/lib/rate-limit"

export async function POST(request: NextRequest) {
  // Rate limiting
  const rateLimitResult = await apiRateLimiter(request)
  if (!rateLimitResult.success && rateLimitResult.response) {
    return rateLimitResult.response
  }

  const payload = await validateMobileAuth(request)
  if (!payload) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  await revokeRefreshToken(payload.userId)

  const response = NextResponse.json({ success: true })
  addRateLimitHeaders(response, rateLimitResult.info)
  return response
}