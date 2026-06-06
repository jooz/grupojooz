import { NextRequest, NextResponse } from "next/server"
import { refreshAccessToken, extractTokenFromHeader } from "@/lib/jwt"
import { apiRateLimiter, addRateLimitHeaders } from "@/lib/rate-limit"

export async function POST(request: NextRequest) {
  // Rate limiting
  const rateLimitResult = await apiRateLimiter(request)
  if (!rateLimitResult.success && rateLimitResult.response) {
    return rateLimitResult.response
  }

  const refreshToken = extractTokenFromHeader(request.headers.get("authorization"))

  if (!refreshToken) {
    return NextResponse.json(
      { error: "Refresh token required" },
      { status: 400 }
    )
  }

  const tokens = await refreshAccessToken(refreshToken)

  if (!tokens) {
    return NextResponse.json(
      { error: "Invalid or expired refresh token" },
      { status: 401 }
    )
  }

  const response = NextResponse.json({ tokens })
  addRateLimitHeaders(response, rateLimitResult.info)
  return response
}