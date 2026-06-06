import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

export async function GET() {
  const startTime = Date.now()

  try {
    // Verificar conexión a base de datos
    await prisma.$queryRaw`SELECT 1`

    const dbLatency = Date.now() - startTime

    // Verificar extensiones críticas
    const extensions = await prisma.$queryRaw<{ extname: string }[]>`
      SELECT extname FROM pg_extension WHERE extname IN ('vector', 'citext', 'uuid-ossp', 'pg_trgm')
    `

    const hasVector = extensions.some((e) => e.extname === "vector")
    const hasCitext = extensions.some((e) => e.extname === "citext")

    const checks = {
      database: "healthy",
      database_latency_ms: dbLatency,
      extensions: {
        vector: hasVector ? "enabled" : "missing",
        citext: hasCitext ? "enabled" : "missing",
        uuid_ossp: extensions.some((e) => e.extname === "uuid-ossp") ? "enabled" : "missing",
        pg_trgm: extensions.some((e) => e.extname === "pg_trgm") ? "enabled" : "missing",
      },
      memory: {
        used: Math.round(process.memoryUsage().heapUsed / 1024 / 1024),
        total: Math.round(process.memoryUsage().heapTotal / 1024 / 1024),
        external: Math.round(process.memoryUsage().external / 1024 / 1024),
      },
      uptime: process.uptime(),
      version: process.env.APP_VERSION ?? "unknown",
      environment: process.env.NODE_ENV ?? "development",
    }

    const allHealthy = hasVector && hasCitext && dbLatency < 1000

    return NextResponse.json(
      {
        status: allHealthy ? "healthy" : "degraded",
        timestamp: new Date().toISOString(),
        checks,
      },
      { status: allHealthy ? 200 : 503 }
    )
  } catch (error) {
    const latency = Date.now() - startTime

    return NextResponse.json(
      {
        status: "unhealthy",
        timestamp: new Date().toISOString(),
        error: error instanceof Error ? error.message : "Unknown error",
        latency_ms: latency,
      },
      { status: 503 }
    )
  }
}