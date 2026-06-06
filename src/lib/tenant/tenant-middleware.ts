/**
 * Middleware de Tenant: Aislamiento Real de Datos vía PostgreSQL search_path
 *
 * Este módulo es el corazón del multi-tenancy real.
 * Cada tenant opera en su propio esquema de PostgreSQL.
 * El search_path se cambia dinámicamente para que todas las queries
 * de Prisma apunten al esquema correcto sin modificar las consultas.
 *
 * Flujo:
 * 1. Se resuelve el tenant desde la sesión o el dominio
 * 2. Se ejecuta SET search_path TO tenant_{slug}, public
 * 3. Todas las queries subsecuentes operan sobre ese esquema
 */

import { prisma } from "@/lib/prisma"
import { generateSchemaName } from "./multi-tenant"

/**
 * Cambia el search_path de PostgreSQL al esquema del tenant.
 * Todas las queries de Prisma posteriores operarán sobre este esquema.
 *
 * @param tenantSlug - Slug del tenant (ej: "alcaldia-municipal")
 */
export async function setTenantSchema(tenantSlug: string): Promise<void> {
  const schemaName = generateSchemaName(tenantSlug)
  await prisma.$executeRaw`SET search_path TO "${schemaName}", public`
}

/**
 * Resetea el search_path al esquema público (usado en APIs sin tenant)
 */
export async function resetToPublicSchema(): Promise<void> {
  await prisma.$executeRaw`SET search_path TO public`
}

/**
 * Verifica que un esquema de tenant existe realmente en PostgreSQL.
 * Útil para validación antes de cambiar el search_path.
 */
export async function tenantSchemaExists(tenantSlug: string): Promise<boolean> {
  const schemaName = generateSchemaName(tenantSlug)
  const result = await prisma.$queryRaw<{ exists: boolean }[]>`
    SELECT EXISTS(SELECT 1 FROM information_schema.schemata WHERE schema_name = ${schemaName})
  `
  return result[0]?.exists ?? false
}

/**
 * Obtiene el nombre del esquema actualmente activo en la sesión de PostgreSQL.
 */
export async function getCurrentSchema(): Promise<string> {
  const result = await prisma.$queryRaw<{ current_schema: string }[]>`
    SELECT current_schema()
  `
  return result[0]?.current_schema ?? "public"
}

/**
 * Ejecuta una función dentro del contexto de un tenant.
 * Cambia el search_path, ejecuta el callback, y restaura el path original.
 *
 * @param tenantSlug - Slug del tenant
 * @param fn - Función asíncrona a ejecutar en el contexto del tenant
 * @returns Resultado de la función
 */
export async function withTenantSchema<T>(
  tenantSlug: string,
  fn: () => Promise<T>
): Promise<T> {
  const previousSchema = await getCurrentSchema()
  try {
    await setTenantSchema(tenantSlug)
    return await fn()
  } finally {
    // Restaurar el search_path original
    if (previousSchema !== "public") {
      await prisma.$executeRaw`SET search_path TO "${previousSchema}", public`
    } else {
      await prisma.$executeRaw`SET search_path TO public`
    }
  }
}
