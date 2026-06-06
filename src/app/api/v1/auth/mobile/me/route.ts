import { NextRequest, NextResponse } from "next/server"
import { validateMobileAuth } from "@/lib/jwt"
import { prisma } from "@/lib/prisma"
import { apiRateLimiter, addRateLimitHeaders } from "@/lib/rate-limit"

export async function GET(request: NextRequest) {
  // Rate limiting
  const rateLimitResult = await apiRateLimiter(request)
  if (!rateLimitResult.success && rateLimitResult.response) {
    return rateLimitResult.response
  }

  const payload = await validateMobileAuth(request)
  if (!payload) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const user = await prisma.user.findUnique({
    where: { id: payload.userId },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      tenantId: true,
      tenantSlug: true,
      createdAt: true,
    },
  })

  if (!user) {
    return NextResponse.json({ error: "User not found" }, { status: 404 })
  }

  const tenant = await prisma.tenant.findUnique({
    where: { id: user.tenantId },
    select: { id: true, name: true, slug: true, primaryColor: true, logoUrl: true },
  })

  const response = NextResponse.json({
    user: {
      ...user,
      tenant,
    },
  })

  addRateLimitHeaders(response, rateLimitResult.info)
  return response
}