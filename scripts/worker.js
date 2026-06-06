#!/usr/bin/env node

/**
 * Worker script para tareas en background
 * Ejecuta: node scripts/worker.js
 * 
 * Tareas:
 * - Heartbeat de licencias On-Premise
 * - Limpieza de cache de rate limiting
 * - Procesamiento de colas de embedding
 * - Sincronización de métricas
 */

import { PrismaClient } from "@prisma/client"
import { startHeartbeatLoop } from "../src/lib/ai/license-validator"

const prisma = new PrismaClient()

async function main() {
  console.log("[Worker] Starting background worker...")

  // Obtener tenants con licencias On-Premise activas
  const tenants = await prisma.tenant.findMany({
    where: {
      subscriptions: {
        some: {
          plan: "GOVERNMENT",
          status: "ACTIVE",
        },
      },
    },
    select: { id: true, name: true, slug: true },
  })

  if (tenants.length > 0) {
    console.log(`[Worker] Found ${tenants.length} On-Premise tenants, starting heartbeat loops`)

    for (const tenant of tenants) {
      startHeartbeatLoop(tenant.id)
      console.log(`[Worker] Heartbeat started for tenant: ${tenant.name} (${tenant.slug})`)
    }
  } else {
    console.log("[Worker] No On-Premise tenants found, skipping license heartbeat")
  }

  // Limpiar rate limit store cada hora
  setInterval(() => {
    const now = Date.now()
    let cleaned = 0
    // Note: In a real implementation, you'd need to import the rate limit store
    // This is a placeholder for the cleanup logic
  }, 60 * 60 * 1000)

  console.log("[Worker] Background worker running. Press Ctrl+C to stop.")

  // Mantener el proceso vivo
  process.stdin.resume()
}

main()
  .catch((e) => {
    console.error("[Worker] Fatal error:", e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })

// Manejo de señales para shutdown graceful
process.on("SIGINT", async () => {
  console.log("[Worker] Received SIGINT, shutting down gracefully...")
  await prisma.$disconnect()
  process.exit(0)
})

process.on("SIGTERM", async () => {
  console.log("[Worker] Received SIGTERM, shutting down gracefully...")
  await prisma.$disconnect()
  process.exit(0)
})