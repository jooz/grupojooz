import { NextRequest, NextResponse } from "next/server"

export interface CorsOptions {
  origin?: string | string[] | "*"
  methods?: string[]
  allowedHeaders?: string[]
  exposedHeaders?: string[]
  credentials?: boolean
  maxAge?: number
}

const DEFAULT_OPTIONS: CorsOptions = {
  origin: "*",
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: [
    "Content-Type",
    "Authorization",
    "X-Requested-With",
    "X-Tenant-ID",
    "X-Tenant-Slug",
    "X-User-ID",
    "X-User-Role",
  ],
  exposedHeaders: ["X-Request-ID"],
  credentials: true,
  maxAge: 86400,
}

function parseOrigin(origin: string | string[] | "*", requestOrigin: string | null): string {
  if (origin === "*") return "*"
  if (Array.isArray(origin)) {
    return origin.includes(requestOrigin ?? "") ? (requestOrigin ?? "*") : origin[0]
  }
  return origin === requestOrigin ? origin : "*"
}

export function cors(options: CorsOptions = {}): {
  handle: (request: NextRequest) => NextResponse | null
  headers: (request: NextRequest) => Headers
} {
  const opts = { ...DEFAULT_OPTIONS, ...options }

  const handle = (request: NextRequest): NextResponse | null => {
    const requestOrigin = request.headers.get("origin")
    const responseOrigin = parseOrigin(opts.origin ?? "*", requestOrigin)

    const headers = new Headers()
    headers.set("Access-Control-Allow-Origin", responseOrigin)
    headers.set("Access-Control-Allow-Methods", (opts.methods ?? []).join(", "))
    headers.set("Access-Control-Allow-Headers", (opts.allowedHeaders ?? []).join(", "))
    headers.set("Access-Control-Expose-Headers", (opts.exposedHeaders ?? []).join(", "))
    headers.set("Access-Control-Max-Age", String(opts.maxAge ?? 86400))

    if (opts.credentials) {
      headers.set("Access-Control-Allow-Credentials", "true")
    }

    if (request.method === "OPTIONS") {
      return new NextResponse(null, { status: 204, headers })
    }

    return null
  }

  const getHeaders = (request: NextRequest): Headers => {
    const requestOrigin = request.headers.get("origin")
    const responseOrigin = parseOrigin(opts.origin ?? "*", requestOrigin)

    const headers = new Headers()
    headers.set("Access-Control-Allow-Origin", responseOrigin)
    headers.set("Access-Control-Allow-Methods", (opts.methods ?? []).join(", "))
    headers.set("Access-Control-Allow-Headers", (opts.allowedHeaders ?? []).join(", "))
    headers.set("Access-Control-Expose-Headers", (opts.exposedHeaders ?? []).join(", "))
    headers.set("Access-Control-Max-Age", String(opts.maxAge ?? 86400))

    if (opts.credentials) {
      headers.set("Access-Control-Allow-Credentials", "true")
    }

    return headers
  }

  return { handle, headers: getHeaders }
}

export const apiCors = cors({
  origin: process.env.NODE_ENV === "production"
    ? [
        "https://grupojooz.com",
        "https://*.grupojooz.com",
        process.env.NEXT_PUBLIC_APP_URL,
      ].filter(Boolean) as string[]
    : "*",
  credentials: true,
})

export function withCors(
  handler: (request: NextRequest, context: { params: Promise<Record<string, string>> }) => Promise<NextResponse>
) {
  return async (
    request: NextRequest,
    context: { params: Promise<Record<string, string>> }
  ): Promise<NextResponse> => {
    const corsHandler = apiCors.handle(request)
    if (corsHandler) return corsHandler

    const response = await handler(request, context)

    const corsHeaders = apiCors.headers(request)
    corsHeaders.forEach((value, key) => {
      response.headers.set(key, value)
    })

    return response
  }
}