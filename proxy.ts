import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt|api/auth).*)",
  ],
}

export function proxy(request: NextRequest) {
  const { hostname, pathname } = request.nextUrl

  const mainDomain = "grupojooz.com"
  const isMainDomain = hostname === mainDomain || hostname === `www.${mainDomain}` || hostname === "localhost"
  const isCustomDomain = !hostname.endsWith(mainDomain) && !hostname.includes("localhost")

  if (isMainDomain && pathname.startsWith("/app")) {
    request.nextUrl.pathname = pathname.replace("/app", "/app/root")
    return NextResponse.rewrite(request.nextUrl)
  }

  if (isCustomDomain && pathname.startsWith("/admin")) {
    request.nextUrl.pathname = `/app/${hostname}/admin${pathname.replace("/admin", "")}`
    return NextResponse.rewrite(request.nextUrl)
  }

  if (isCustomDomain) {
    request.nextUrl.pathname = `/app/${hostname}${pathname}`
    return NextResponse.rewrite(request.nextUrl)
  }

  const subdomain = hostname.replace(`.${mainDomain}`, "")
  if (subdomain !== hostname && subdomain !== "www") {
    const isAdminPath = pathname.startsWith("/admin")
    if (isAdminPath) {
      request.nextUrl.pathname = `/app/${subdomain}/admin${pathname.replace("/admin", "")}`
    } else {
      request.nextUrl.pathname = `/app/${subdomain}${pathname === "/" ? "" : pathname}`
    }
    return NextResponse.rewrite(request.nextUrl)
  }

  return NextResponse.next()
}
