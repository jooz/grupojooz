import { prisma } from "@/lib/prisma"
import { cache } from "react"

export const getGlobalTenants = cache(async () => {
  return prisma.tenant.findMany({ orderBy: { createdAt: "desc" } })
})

export async function createTenantSchema(schemaName: string): Promise<void> {
  const safe = schemaName.replace(/[^a-zA-Z0-9_]/g, "_")
  await prisma.$executeRaw`CREATE SCHEMA IF NOT EXISTS "${safe}"`
}

export async function dropTenantSchema(schemaName: string): Promise<void> {
  const safe = schemaName.replace(/[^a-zA-Z0-9_]/g, "_")
  await prisma.$executeRaw`DROP SCHEMA IF EXISTS "${safe}" CASCADE`
}

export async function seedTenantSchema(schemaName: string, tenantId: string): Promise<void> {
  const safe = schemaName.replace(/[^a-zA-Z0-9_]/g, "_")

  await prisma.$executeRaw`
    CREATE TABLE IF NOT EXISTS "${safe}".documents (
      id TEXT PRIMARY KEY DEFAULT cuid(),
      tenant_id TEXT NOT NULL,
      title TEXT NOT NULL,
      content TEXT,
      source TEXT,
      category TEXT,
      file_url TEXT,
      metadata JSONB,
      created_at TIMESTAMPTZ DEFAULT now(),
      updated_at TIMESTAMPTZ DEFAULT now()
    )
  `

  await prisma.$executeRaw`
    CREATE TABLE IF NOT EXISTS "${safe}".usage_logs (
      id TEXT PRIMARY KEY DEFAULT cuid(),
      tenant_id TEXT NOT NULL,
      user_id TEXT,
      model TEXT DEFAULT 'text-embedding-3-small',
      prompt_tokens INT DEFAULT 0,
      completion_tokens INT DEFAULT 0,
      total_tokens INT DEFAULT 0,
      cost FLOAT DEFAULT 0,
      operation TEXT NOT NULL,
      module TEXT,
      metadata JSONB,
      created_at TIMESTAMPTZ DEFAULT now()
    )
  `

  await prisma.$executeRaw`
    CREATE TABLE IF NOT EXISTS "${safe}".chat_messages (
      id TEXT PRIMARY KEY DEFAULT cuid(),
      tenant_id TEXT NOT NULL,
      user_id TEXT,
      role TEXT NOT NULL,
      content TEXT NOT NULL,
      sources JSONB,
      tokens_used INT DEFAULT 0,
      created_at TIMESTAMPTZ DEFAULT now()
    )
  `
}

export function generateSchemaName(slug: string): string {
  return `tenant_${slug.replace(/-/g, "_")}`
}

/**
 * Obtiene el listado de todas las versiones de esquema disponibles.
 * Cada migración registrada incrementa la versión.
 * La versión "000" es el estado inicial (sin migraciones).
 */
export const getLatestSchemaVersion = cache(async (): Promise<string> => {
  const result = await prisma.schemaMigration.findFirst({
    orderBy: { appliedAt: "desc" },
    select: { migrationId: true },
  })
  return result?.migrationId ?? "000"
})

/**
 * Actualiza la versión del esquema de un tenant tras una migración exitosa.
 */
export async function updateTenantSchemaVersion(
  tenantId: string,
  migrationId: string,
  status: "success" | "failed" = "success",
  errorLog?: string
): Promise<void> {
  await prisma.$transaction([
    prisma.schemaMigration.create({
      data: {
        tenantId,
        migrationId,
        status,
        ...(errorLog ? { errorLog } : {}),
      },
    }),
    prisma.tenant.update({
      where: { id: tenantId },
      data: { schemaVersion: migrationId },
    }),
  ])
}

/**
 * Obtiene el estado de migración de un tenant específico.
 */
export async function getTenantMigrationStatus(tenantId: string) {
  const [tenant, migrations] = await Promise.all([
    prisma.tenant.findUnique({
      where: { id: tenantId },
      select: { schemaVersion: true, slug: true, schema: true },
    }),
    prisma.schemaMigration.findMany({
      where: { tenantId },
      orderBy: { appliedAt: "desc" },
      take: 10,
    }),
  ])
  return { tenant, migrations }
}
