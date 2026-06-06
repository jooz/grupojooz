import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"
import { auth } from "@/lib/auth"

const PUBLIC_PATHS = [
  "/",
  "/login",
  "/register",
]

export default async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl

  if (pathname === "/" || pathname.startsWith("/(marketing)")) {
    return NextResponse.next()
  }

  const isApiRoute = pathname.startsWith("/api/")
  const isAuthRoute = pathname.includes("/api/auth")
  const isPublicApi = pathname === "/api/auth/register"

  if (isApiRoute && !isAuthRoute) {
    const token = await auth()
    if (!token?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }
    return NextResponse.next()
  }

  if (isPublicApi) {
    return NextResponse.next()
  }

  const session = await auth()

  const isLoginPage = pathname.includes("/login")
  const isRegisterPage = pathname.includes("/register")

  if (!session?.user) {
    if (!isLoginPage && !isRegisterPage) {
      const domain = pathname.split("/")[2] ?? "root"
      return NextResponse.redirect(new URL(`/app/${domain}/login`, request.url))
    }
    return NextResponse.next()
  }

  if (isLoginPage || isRegisterPage) {
    const domain = pathname.split("/")[2] ?? "root"
    return NextResponse.redirect(new URL(`/app/${domain}/dashboard`, request.url))
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js)$|login|register).*)",
  ],
}
