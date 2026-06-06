import { auth } from "@/lib/auth"
import { NextResponse } from "next/server"
import type { UserRole } from "@prisma/client"

export type RequiredRole = UserRole | UserRole[]

export interface RoleCheckResult {
  allowed: boolean
  userRole: UserRole | null
  requiredRole: RequiredRole
  error?: string
  statusCode?: number
}

/**
 * Verifica si el usuario tiene el rol requerido.
 *
 * Jerarquía de roles (de mayor a menor privilegio):
 * SUPER_ADMIN > ADMIN > EDITOR > CITIZEN
 *
 * @param requiredRole - Rol o array de roles permitidos
 * @param session - Sesión de NextAuth (opcional, se obtiene si no se provee)
 */
export async function requireRole(
  requiredRole: RequiredRole,
  session?: { user?: { role?: string } } | null
): Promise<RoleCheckResult> {
  if (!session) {
    session = await auth()
  }

  if (!session?.user?.role) {
    return {
      allowed: false,
      userRole: null,
      requiredRole,
      error: "Unauthorized: No active session",
      statusCode: 401,
    }
  }

  const userRole = session.user.role as UserRole
  const roles = Array.isArray(requiredRole) ? requiredRole : [requiredRole]

  const roleHierarchy: Record<UserRole, number> = {
    SUPER_ADMIN: 4,
    ADMIN: 3,
    EDITOR: 2,
    CITIZEN: 1,
  }

  const userLevel = roleHierarchy[userRole] ?? 0
  const hasAccess = roles.some((role) => roleHierarchy[role] <= userLevel)

  if (!hasAccess) {
    return {
      allowed: false,
      userRole,
      requiredRole,
      error: `Forbidden: Requires role ${Array.isArray(requiredRole) ? requiredRole.join(" or ") : requiredRole}`,
      statusCode: 403,
    }
  }

  return {
    allowed: true,
    userRole,
    requiredRole,
  }
}

/**
 * Versión simplificada que solo verifica si es SUPER_ADMIN.
 */
export async function requireSuperAdmin(
  session?: { user?: { role?: string } } | null
): Promise<RoleCheckResult> {
  return requireRole("SUPER_ADMIN", session)
}

/**
 * Verifica si el usuario es ADMIN o SUPER_ADMIN (para gestión de tenant).
 */
export async function requireAdminOrSuperAdmin(
  session?: { user?: { role?: string } } | null
): Promise<RoleCheckResult> {
  return requireRole(["ADMIN", "SUPER_ADMIN"], session)
}

/**
 * Convierte un RoleCheckResult en una respuesta HTTP.
 * Útil para retornos rápidos en API routes.
 */
export function denyRoleResponse(result: RoleCheckResult): NextResponse {
  return NextResponse.json(
    { error: result.error, requiredRole: result.requiredRole },
    { status: result.statusCode ?? 403 }
  )
}

/**
 * Middleware composable para proteger una API route handler con roles.
 * Retorna la respuesta de error si no tiene el rol, o null si pasa la validación.
 *
 * Uso:
 *   const guard = await guardRole("ADMIN")
 *   if (guard) return guard
 */
export async function guardRole(
  requiredRole: RequiredRole
): Promise<NextResponse | null> {
  const result = await requireRole(requiredRole)
  if (!result.allowed) {
    return denyRoleResponse(result)
  }
  return null
}

/**
 * Hook para usar en Server Components que necesitan verificar roles.
 * Lanza un error si no tiene acceso (para usar con try/catch o error boundaries).
 */
export async function assertRole(requiredRole: RequiredRole): Promise<void> {
  const result = await requireRole(requiredRole)
  if (!result.allowed) {
    const error = new Error(result.error ?? "Forbidden") as Error & { statusCode: number }
    error.statusCode = result.statusCode ?? 403
    throw error
  }
}