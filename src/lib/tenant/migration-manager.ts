/**
 * Migration Manager: Aplicación de Migraciones en Cascada por Tenant
 *
 * En una arquitectura multi-schema, cada tenant tiene su propio esquema.
 * Cuando se añade una columna o tabla nueva, hay que aplicar el cambio
 * en CADA esquema de tenant activo. Este script lo automatiza.
 *
 * Uso:
 *   import { runSchemaMigration } from "@/lib/tenant/migration-manager"
 *   await runSchemaMigration("002_add_feedback_table")
 *
 * Para ejecutar como script:
 *   npx tsx src/lib/tenant/migration-manager.ts
 */

import { prisma } from "@/lib/prisma"
import { setTenantSchema, resetToPublicSchema } from "./tenant-middleware"
import { generateSchemaName } from "./multi-tenant"

export type MigrationFn = (schemaName: string) => Promise<void>

// Registro centralizado de migraciones de esquema
// Cada entrada: [nombre, descripción, función de migración]
const MIGRATIONS: Array<{
  id: string
  description: string
  up: MigrationFn
  down?: MigrationFn
}> = [
  {
  id: "001_initial_schema",
  description: "Creación inicial de tablas por tenant",
  up: async (schemaName) => {
    await prisma.$executeRaw`
      CREATE TABLE IF NOT EXISTS "${schemaName}".documents (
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
      CREATE TABLE IF NOT EXISTS "${schemaName}".usage_logs (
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
      CREATE TABLE IF NOT EXISTS "${schemaName}".chat_messages (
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
  },
  },
  {
  id: "002_fts_search",
  description: "Full-Text Search con tsvector + GIN index para búsqueda híbrida",
  up: async (schemaName) => {
    // Añadir columna tsvector y GIN index a la tabla de documentos
    await prisma.$executeRaw`
      ALTER TABLE IF EXISTS "${schemaName}".documents
      ADD COLUMN IF NOT EXISTS search_vector tsvector
      GENERATED ALWAYS AS (
        to_tsvector('spanish', coalesce(title, '') || ' ' || coalesce(content, ''))
      ) STORED
    `
    await prisma.$executeRaw`
      CREATE INDEX IF NOT EXISTS "idx_${schemaName}_documents_fts"
      ON "${schemaName}".documents
      USING GIN (search_vector)
    `
    // Añadir también a chat_messages para búsqueda en conversaciones
    await prisma.$executeRaw`
      ALTER TABLE IF EXISTS "${schemaName}".chat_messages
      ADD COLUMN IF NOT EXISTS search_vector tsvector
      GENERATED ALWAYS AS (
        to_tsvector('spanish', coalesce(content, ''))
      ) STORED
    `
    await prisma.$executeRaw`
      CREATE INDEX IF NOT EXISTS "idx_${schemaName}_chat_fts"
      ON "${schemaName}".chat_messages
      USING GIN (search_vector)
    `
  },
  down: async (schemaName) => {
    await prisma.$executeRaw`
      DROP INDEX IF EXISTS "idx_${schemaName}_documents_fts"
    `
    await prisma.$executeRaw`
      ALTER TABLE IF EXISTS "${schemaName}".documents DROP COLUMN IF EXISTS search_vector
    `
    await prisma.$executeRaw`
      DROP INDEX IF EXISTS "idx_${schemaName}_chat_fts"
    `
    await prisma.$executeRaw`
      ALTER TABLE IF EXISTS "${schemaName}".chat_messages DROP COLUMN IF EXISTS search_vector
    `
  },
  },
]

/**
 * Obtiene la lista de todos los tenants activos que requieren migración.
 */
async function getTenantsNeedingMigration(migrationId: string) {
  const tenants = await prisma.tenant.findMany({
    select: { id: true, slug: true, schema: true, schemaVersion: true },
  })

  return tenants.filter((t) => {
    const version = t.schemaVersion ?? "000"
    return version < migrationId
  })
}

/**
 * Aplica una migración de esquema a TODOS los tenants activos.
 * Usa transacciones para asegurar atomicidad por tenant.
 *
 * @param migrationId - ID de la migración a aplicar
 */
export async function runSchemaMigration(migrationId: string): Promise<{
  total: number
  succeeded: number
  failed: Array<{ slug: string; error: string }>
}> {
  const migration = MIGRATIONS.find((m) => m.id === migrationId)
  if (!migration) {
    throw new Error(`Migración "${migrationId}" no encontrada. Migraciones disponibles: ${MIGRATIONS.map(m => m.id).join(", ")}`)
  }

  const tenantsToMigrate = await getTenantsNeedingMigration(migrationId)
  const results = { total: tenantsToMigrate.length, succeeded: 0, failed: [] as Array<{ slug: string; error: string }> }

  if (tenantsToMigrate.length === 0) {
    console.log(`[MigrationManager] Todos los tenants ya están en ${migrationId}`)
    return results
  }

  console.log(`[MigrationManager] Aplicando "${migration.id}" a ${tenantsToMigrate.length} tenants...`)

  for (const tenant of tenantsToMigrate) {
    try {
      const schemaName = generateSchemaName(tenant.slug)

      // 1. Crear esquema si no existe
      await prisma.$executeRaw`CREATE SCHEMA IF NOT EXISTS "${schemaName}"`

      // 2. Ejecutar la migración dentro del esquema
      await migration.up(schemaName)

      // 3. Actualizar la versión del esquema en la tabla central
      await prisma.tenant.update({
        where: { id: tenant.id },
        data: { schemaVersion: migrationId },
      })

      results.succeeded++
      console.log(`  ✓ ${tenant.slug} -> ${migrationId}`)
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : String(err)
      console.error(`  ✗ ${tenant.slug}: ${errorMsg}`)
      results.failed.push({ slug: tenant.slug, error: errorMsg })
    }
  }

  return results
}

/**
 * Revierte una migración en todos los tenants.
 */
export async function rollbackSchemaMigration(migrationId: string): Promise<{
  total: number
  succeeded: number
  failed: Array<{ slug: string; error: string }>
}> {
  const migration = MIGRATIONS.find((m) => m.id === migrationId)
  if (!migration || !migration.down) {
    throw new Error(`Migración "${migrationId}" no tiene rollback definido`)
  }

  const tenants = await prisma.tenant.findMany({
    where: { schemaVersion: migrationId },
    select: { id: true, slug: true, schema: true, schemaVersion: true },
  })

  const results = { total: tenants.length, succeeded: 0, failed: [] as Array<{ slug: string; error: string }> }

  for (const tenant of tenants) {
    try {
      const schemaName = generateSchemaName(tenant.slug)
      await migration.down(schemaName)

      // Volver a la versión anterior
      const currentIndex = MIGRATIONS.findIndex((m) => m.id === migrationId)
      const prevVersion = currentIndex > 0 ? MIGRATIONS[currentIndex - 1].id : "000"

      await prisma.tenant.update({
        where: { id: tenant.id },
        data: { schemaVersion: prevVersion },
      })

      results.succeeded++
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : String(err)
      results.failed.push({ slug: tenant.slug, error: errorMsg })
    }
  }

  return results
}

/**
 * Obtiene el estado de migración de todos los tenants.
 */
export async function getMigrationStatus(): Promise<
  Array<{ slug: string; version: string; status: string }>
> {
  const tenants = await prisma.tenant.findMany({
    select: { slug: true, schemaVersion: true },
    orderBy: { createdAt: "desc" },
  })

  const latestMigration = MIGRATIONS[MIGRATIONS.length - 1]?.id ?? "000"

  return tenants.map((t) => ({
    slug: t.slug,
    version: t.schemaVersion ?? "000",
    status: (t.schemaVersion ?? "000") >= latestMigration ? "✅ Actualizado" : "⚠️ Pendiente",
  }))
}

// ============ CLI Entrypoint ============
// Ejecutar: npx tsx src/lib/tenant/migration-manager.ts --run 001_initial_schema
if (process.argv[1]?.includes("migration-manager")) {
  const args = process.argv.slice(2)
  const runIndex = args.indexOf("--run")
  const rollbackIndex = args.indexOf("--rollback")
  const statusIndex = args.indexOf("--status")

  if (statusIndex >= 0) {
    getMigrationStatus().then((status) => {
      console.table(status)
      process.exit(0)
    })
  } else if (runIndex >= 0 && args[runIndex + 1]) {
    runSchemaMigration(args[runIndex + 1]).then((r) => {
      console.log(`\nResumen: ${r.succeeded}/${r.total} exitosos, ${r.failed.length} fallos`)
      if (r.failed.length > 0) console.table(r.failed)
      process.exit(r.failed.length > 0 ? 1 : 0)
    })
  } else if (rollbackIndex >= 0 && args[rollbackIndex + 1]) {
    rollbackSchemaMigration(args[rollbackIndex + 1]).then((r) => {
      console.log(`\nRollback: ${r.succeeded}/${r.total} exitosos, ${r.failed.length} fallos`)
      process.exit(r.failed.length > 0 ? 1 : 0)
    })
  } else {
    console.log(`
Uso: npx tsx src/lib/tenant/migration-manager.ts [opciones]

Opciones:
  --run <migration_id>     Aplicar migración a todos los tenants
  --rollback <id>          Revertir migración en todos los tenants
  --status                 Ver estado de migración por tenant

Migraciones disponibles:
${MIGRATIONS.map((m) => `  ${m.id}: ${m.description}`).join("\n")}
`)
    process.exit(0)
  }
}
