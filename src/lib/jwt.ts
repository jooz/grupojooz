import jwt from "jsonwebtoken"
import { prisma } from "@/lib/prisma"
import { hashPassword } from "@/lib/auth"
import { getTenantByDomain } from "@/lib/tenant/tenant"

const JWT_SECRET = process.env.JWT_SECRET ?? process.env.AUTH_SECRET
const JWT_EXPIRES_IN = "30d"
const JWT_REFRESH_EXPIRES_IN = "90d"

export interface JWTPayload {
  userId: string
  tenantId: string
  tenantSlug: string
  role: string
  email: string
  type: "access" | "refresh"
}

export interface TokenPair {
  accessToken: string
  refreshToken: string
  expiresIn: number
}

/**
 * Genera un par de tokens JWT (access + refresh) para autenticación móvil.
 */
export async function generateMobileTokens(
  userId: string,
  tenantId: string,
  tenantSlug: string,
  role: string,
  email: string
): Promise<TokenPair> {
  const accessToken = jwt.sign(
    { userId, tenantId, tenantSlug, role, email, type: "access" } as JWTPayload,
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN }
  )

  const refreshToken = jwt.sign(
    { userId, tenantId, tenantSlug, role, email, type: "refresh" } as JWTPayload,
    JWT_SECRET,
    { expiresIn: JWT_REFRESH_EXPIRES_IN }
  )

  // Guardar refresh token en BD (hasheado)
  const refreshTokenHash = await hashPassword(refreshToken)
  await prisma.user.update({
    where: { id: userId },
    data: { refreshTokenHash },
  })

  return {
    accessToken,
    refreshToken,
    expiresIn: 30 * 24 * 60 * 60, // 30 días en segundos
  }
}

/**
 * Verifica un access token JWT.
 */
export function verifyAccessToken(token: string): JWTPayload | null {
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as JWTPayload
    if (decoded.type !== "access") return null
    return decoded
  } catch {
    return null
  }
}

/**
 * Verifica un refresh token JWT y genera nuevos tokens.
 */
export async function refreshAccessToken(refreshToken: string): Promise<TokenPair | null> {
  try {
    const decoded = jwt.verify(refreshToken, JWT_SECRET) as JWTPayload
    if (decoded.type !== "refresh") return null

    // Verificar que el refresh token coincida con el almacenado
    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: { refreshTokenHash: true, tenantId: true, role: true, email: true },
    })

    if (!user || !user.refreshTokenHash) return null

    const isValid = await comparePasswords(refreshToken, user.refreshTokenHash)
    if (!isValid) return null

    // Generar nuevos tokens
    return generateMobileTokens(
      decoded.userId,
      decoded.tenantId,
      decoded.tenantSlug,
      decoded.role,
      decoded.email
    )
  } catch {
    return null
  }
}

/**
 * Revoca el refresh token (logout).
 */
export async function revokeRefreshToken(userId: string): Promise<void> {
  await prisma.user.update({
    where: { id: userId },
    data: { refreshTokenHash: null },
  })
}

/**
 * Extrae el token del header Authorization.
 */
export function extractTokenFromHeader(authHeader: string | null): string | null {
  if (!authHeader || !authHeader.startsWith("Bearer ")) return null
  return authHeader.slice(7)
}

/**
 * Middleware para validar JWT en API routes móviles.
 */
export async function validateMobileAuth(request: Request): Promise<JWTPayload | null> {
  const authHeader = request.headers.get("authorization")
  const token = extractTokenFromHeader(authHeader)
  if (!token) return null

  const payload = verifyAccessToken(token)
  if (!payload) return null

  // Verificar que el tenant existe
  const tenant = await prisma.tenant.findUnique({
    where: { id: payload.tenantId },
    select: { id: true, status: true },
  })

  if (!tenant) return null

  return payload
}

// Import compare from bcryptjs
async function comparePasswords(password: string, hash: string): Promise<boolean> {
  const bcrypt = await import("bcryptjs")
  return bcrypt.default.compare(password, hash)
}