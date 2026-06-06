import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"
import { auth } from "@/lib/auth"
import { getTenantByDomain } from "@/lib/tenant/tenant"
import { getTenantModules } from "@/lib/tenant/tenant"
import { requireTenantAccess } from "@/lib/tenant/require-tenant"
import { requireRole } from "@/lib/tenant/require-role"
import { authRateLimiter, apiRateLimiter, addRateLimitHeaders } from "@/lib/rate-limit"

const PUBLIC_PATHS = [
  "/login",
  "/register",
  "/api/auth",
  "/_next",
  "/favicon.ico",
  "/robots.txt",
  "/sitemap.xml",
]

const SUPER_ADMIN_PATHS = [
  "/admin",
  "/api/v1/admin",
  "/api/v1/tenants",
]

const PROTECTED_API_PATHS = [
  "/api/v1/rag",
  "/api/v1/documents",
  "/api/v1/chunks",
  "/api/v1/usage",
  "/api/v1/billing",
]

const ADMIN_ONLY_PATHS = [
  "/app/[domain]/admin",
  "/api/v1/admin",
  "/api/v1/tenants",
]

function isPublicPath(pathname: string): boolean {
  return PUBLIC_PATHS.some((p) => pathname.startsWith(p))
}

function isSuperAdminPath(pathname: string): boolean {
  return SUPER_ADMIN_PATHS.some((p) => pathname.startsWith(p))
}

function isProtectedApiPath(pathname: string): boolean {
  return PROTECTED_API_PATHS.some((p) => pathname.startsWith(p))
}

function isAdminOnlyPath(pathname: string): boolean {
  return ADMIN_ONLY_PATHS.some((p) => {
    const regex = new RegExp("^" + p.replace("[domain]", "[^/]+") + "($|/)")
    return regex.test(pathname)
  })
}

function isAuthPath(pathname: string): boolean {
  return pathname.startsWith("/api/auth/")
}

async function resolveTenant(hostname: string) {
  const tenant = await getTenantByDomain(hostname)
  return tenant
}

export async function middleware(request: NextRequest) {
  const { pathname, hostname } = request.nextUrl

  // Rate limiting para endpoints de auth
  if (isAuthPath(pathname)) {
    const rateLimitResult = await authRateLimiter(request)
    if (!rateLimitResult.success && rateLimitResult.response) {
      return rateLimitResult.response
    }
  }

  // Rate limiting general para API
  if (pathname.startsWith("/api/") && !isAuthPath(pathname)) {
    const rateLimitResult = await apiRateLimiter(request)
    if (!rateLimitResult.success && rateLimitResult.response) {
      return rateLimitResult.response
    }
  }

  if (isPublicPath(pathname)) {
    return NextResponse.next()
  }

  const session = await auth()

  if (!session?.user) {
    if (isProtectedApiPath(pathname)) {
      return NextResponse.json(
        { error: "Unauthorized", message: "Authentication required" },
        { status: 401 }
      )
    }

    const loginUrl = new URL("/login", request.url)
    loginUrl.searchParams.set("callbackUrl", pathname)
    return NextResponse.redirect(loginUrl)
  }

  const user = session.user
  const userRole = user.role as string
  const userTenantId = user.tenantId as string | null
  const userTenantSlug = user.tenantSlug as string | null

  // Check RBAC for admin-only paths
  if (isAdminOnlyPath(pathname) || isSuperAdminPath(pathname)) {
    const roleCheck = await requireRole(["ADMIN", "SUPER_ADMIN"], session)
    if (!roleCheck.allowed) {
      if (pathname.startsWith("/api/")) {
        return NextResponse.json(
          { error: roleCheck.error ?? "Forbidden" },
          { status: roleCheck.statusCode ?? 403 }
        )
      }
      return NextResponse.redirect(new URL("/app/dashboard", request.url))
    }
  }

  if (userRole === "SUPER_ADMIN") {
    const requestHeaders = new Headers(request.headers)
    requestHeaders.set("x-user-role", "SUPER_ADMIN")
    requestHeaders.set("x-user-id", user.id as string)

    if (pathname.startsWith("/api/")) {
      const tenantSlug = request.nextUrl.searchParams.get("tenant") ?? request.headers.get("x-tenant-slug")
      if (tenantSlug) {
        const tenant = await getTenantBySlug(tenantSlug)
        if (tenant) {
          requestHeaders.set("x-tenant-id", tenant.id)
          requestHeaders.set("x-tenant-slug", tenant.slug)
        }
      }
      return NextResponse.next({ request: { headers: requestHeaders } })
    }

    return NextResponse.next({ request: { headers: requestHeaders } })
  }

  if (!userTenantId) {
    if (isProtectedApiPath(pathname)) {
      return NextResponse.json(
        { error: "No tenant context", message: "User is not associated with any tenant" },
        { status: 400 }
      )
    }
    return NextResponse.redirect(new URL("/login", request.url))
  }

  const tenant = await getTenantBySlug(userTenantSlug ?? "")
  if (!tenant) {
    if (isProtectedApiPath(pathname)) {
      return NextResponse.json(
        { error: "Tenant not found", message: "Associated tenant does not exist" },
        { status: 404 }
      )
    }
    return NextResponse.redirect(new URL("/login", request.url))
  }

  const requestHeaders = new Headers(request.headers)
  requestHeaders.set("x-tenant-id", tenant.id)
  requestHeaders.set("x-tenant-slug", tenant.slug)
  requestHeaders.set("x-user-id", user.id as string)
  requestHeaders.set("x-user-role", userRole)

  if (isProtectedApiPath(pathname) || isSuperAdminPath(pathname)) {
    const access = await requireTenantAccess(userTenantSlug ?? undefined, session)
    if (!access.allowed) {
      return NextResponse.json(
        { error: access.error ?? "Forbidden" },
        { status: access.statusCode ?? 403 }
      )
    }
  }

  if (pathname.startsWith("/api/v1/")) {
    const module = pathname.split("/")[3]
    if (module && module !== "tenants" && module !== "admin" && module !== "billing" && module !== "usage") {
      const modules = await getTenantModules(tenant.id)
      const moduleMap: Record<string, keyof typeof modules> = {
        rag: "rag",
        gov: "gov",
        education: "education",
        commerce: "commerce",
        messaging: "messaging",
      }
      const moduleKey = moduleMap[module]
      if (moduleKey && !modules[moduleKey]) {
        return NextResponse.json(
          { error: "Module not enabled", message: `The module '${module}' is not enabled for this tenant` },
          { status: 403 }
        )
      }
    }
  }

  if (pathname.startsWith("/app/")) {
    const pathTenantSlug = pathname.split("/")[2]
    if (pathTenantSlug && pathTenantSlug !== tenant.slug) {
      return NextResponse.redirect(new URL(`/app/${tenant.slug}/dashboard`, request.url))
    }
  }

  const response = NextResponse.next({ request: { headers: requestHeaders } })

  response.headers.set("x-tenant-id", tenant.id)
  response.headers.set("x-tenant-slug", tenant.slug)
  response.headers.set("x-user-id", user.id as string)
  response.headers.set("x-user-role", userRole)

  return response
}

async function getTenantBySlug(slug: string) {
  const { prisma } = await import("@/lib/prisma")
  return prisma.tenant.findUnique({
    where: { slug },
    include: { subscriptions: true },
  })
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml|.*\\.png$).*)",
  ],
}