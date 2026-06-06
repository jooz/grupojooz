/**
 * require-tenant: Utilidad de Validación Anti-IDOR
 *
 * Previene el acceso cross-tenant (IDOR - Insecure Direct Object Reference).
 * Verifica que el usuario autenticado pertenezca al tenant que solicita
 * en la URL o en los parámetros de la petición.
 *
 * Uso típico en API Routes:
 *   const session = await auth()
 *   const canAccess = await requireTenantAccess(session, slug)
 *   if (!canAccess.allowed) return canAccess.toResponse()
 */

import { auth } from "@/lib/auth"
import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import type { UserRole } from "@prisma/client"

export interface TenantAccessResult {
  allowed: boolean
  tenantId: string | null
  error?: string
  statusCode?: number
}

/**
 * Verifica que el usuario autenticado pueda acceder al tenant especificado.
 *
 * Reglas:
 * - SUPER_ADMIN puede acceder a cualquier tenant
 * - Usuarios normales solo pueden acceder a su propio tenant
 * - Usuarios sin tenantId no pueden acceder a ningún tenant específico
 *
 * @param session - Sesión de NextAuth (opcional, se obtiene si no se provee)
 * @param targetSlug - Slug del tenant al que se intenta acceder
 */
export async function requireTenantAccess(
  targetSlug?: string,
  session?: { user?: { id?: string; role?: string; tenantId?: string | null; tenantSlug?: string | null } } | null
): Promise<TenantAccessResult> {
  if (!session) {
    session = await auth()
  }

  if (!session?.user) {
    return { allowed: false, tenantId: null, error: "Unauthorized", statusCode: 401 }
  }

  const user = session.user

  // SUPER_ADMIN tiene acceso total
  if (user.role === "SUPER_ADMIN") {
    if (targetSlug) {
      const tenant = await prisma.tenant.findUnique({ where: { slug: targetSlug }, select: { id: true } })
      if (tenant) return { allowed: true, tenantId: tenant.id }
      return { allowed: false, tenantId: null, error: "Tenant not found", statusCode: 404 }
    }
    return { allowed: true, tenantId: null }
  }

  // Usuarios sin tenant asignado
  if (!user.tenantId) {
    return { allowed: false, tenantId: null, error: "No tenant context", statusCode: 400 }
  }

  // Si se especifica targetSlug, verificar que coincida con el del usuario
  if (targetSlug && user.tenantSlug !== targetSlug) {
    return { allowed: false, tenantId: user.tenantId, error: "Forbidden: cross-tenant access denied", statusCode: 403 }
  }

  return { allowed: true, tenantId: user.tenantId }
}

/**
 * Versión simplificada para rutas que solo verifican que el usuario
 * tenga un tenantId válido (sin comprobar contra un slug específico).
 */
export async function requireTenantContext(
  session?: { user?: { tenantId?: string | null } } | null
): Promise<TenantAccessResult> {
  if (!session) {
    session = await auth()
  }

  if (!session?.user?.tenantId) {
    return { allowed: false, tenantId: null, error: "No tenant context", statusCode: 401 }
  }

  return { allowed: true, tenantId: session.user.tenantId }
}

/**
 * Convierte un TenantAccessResult en una respuesta HTTP.
 * Útil para retornos rápidos en API routes.
 */
export function denyResponse(result: TenantAccessResult): NextResponse {
  return NextResponse.json({ error: result.error }, { status: result.statusCode ?? 403 })
}

/**
 * Middleware composable para proteger una API route handler.
 * Retorna la respuesta de error si no tiene acceso, o null si pasa la validación.
 *
 * Uso:
 *   const guard = await guardTenantAccess(params?.slug)
 *   if (guard) return guard
 */
export async function guardTenantAccess(
  slug?: string
): Promise<NextResponse | null> {
  const access = await requireTenantAccess(slug)
  if (!access.allowed) {
    return denyResponse(access)
  }
  return null
}
