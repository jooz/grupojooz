/**
 * License Validator: Sistema Heartbeat con JWT para Licencias Docker
 *
 * En despliegues On-Premise, los contenedores Docker deben validar
 * periódicamente su licencia mediante un heartbeat firmado con JWT.
 *
 * Esquema:
 * 1. Al arrancar, el contenedor genera un heartbeat JWT con:
 *    - tenantId (identificador único)
 *    - timestamp (época actual)
 *    - hwId (fingerprint del hardware)
 * 2. El heartbeat se envía al servidor de licencias
 * 3. El servidor responde con un token firmado que incluye:
 *    - Licencia válida + fecha de expiración
 *    - Funcionalidades habilitadas
 * 4. El middleware verifica el token en cada llamada a la API
 */

import jwt from "jsonwebtoken"
import crypto from "crypto"
import { hostname, networkInterfaces } from "os"
import { readFileSync } from "fs"

// ============================================================
//  TIPOS
// ============================================================

export interface LicensePayload {
  tenantId: string
  tenantName: string
  plan: "free" | "starter" | "professional" | "enterprise" | "government"
  expiresAt: string // ISO date
  features: string[] // ["rag", "gov", "education", "commerce", "messaging"]
  maxUsers: number
  maxDocuments: number
  maxTokensPerMonth: number
}

export interface HeartbeatPayload {
  tenantId: string
  timestamp: number
  hwId: string
  version: string
}

export interface LicenseValidation {
  valid: boolean
  license?: LicensePayload
  error?: string
  remainingDays?: number
}

// ============================================================
//  CONSTANTES
// ============================================================

const LICENSE_SECRET = process.env.LICENSE_SECRET ?? "grupo-jooz-dev-secret"
const HEARTBEAT_INTERVAL_MS = 24 * 60 * 60 * 1000 // 24 horas
const GRACE_PERIOD_DAYS = 7

// ============================================================
//  HW FINGERPRINT
// ============================================================

/**
 * Genera un identificador único del hardware.
 * Útil para binding de licencias a servidores específicos.
 */
export function generateHwId(): string {
  const parts: string[] = []

  // Hostname
  try {
    parts.push(hostname())
  } catch {
    parts.push("unknown-host")
  }

  // MAC addresses
  try {
    const interfaces = networkInterfaces()
    for (const iface of Object.values(interfaces)) {
      if (iface) {
        for (const addr of iface) {
          if (addr.mac && addr.mac !== "00:00:00:00:00:00") {
            parts.push(addr.mac)
          }
        }
      }
    }
  } catch {
    // ignore
  }

  // Machine ID (Linux)
  try {
    const machineId = readFileSync("/etc/machine-id", "utf8").trim()
    parts.push(machineId)
  } catch {
    // ignore
  }

  const hash = crypto.createHash("sha256").update(parts.join(":")).digest("hex")
  return hash.slice(0, 16)
}

// ============================================================
//  HEARTBEAT
// ============================================================

/**
 * Genera un heartbeat JWT para enviar al servidor de licencias.
 */
export function generateHeartbeat(
  tenantId: string,
  version: string = process.env.APP_VERSION ?? "2.0.0"
): string {
  const payload: HeartbeatPayload = {
    tenantId,
    timestamp: Date.now(),
    hwId: generateHwId(),
    version,
  }

  return jwt.sign(payload, LICENSE_SECRET, { expiresIn: "1h" })
}

/**
 * Envía heartbeat al servidor de licencias y actualiza la licencia local.
 */
export async function sendHeartbeat(
  tenantId: string
): Promise<LicenseValidation> {
  const heartbeatToken = generateHeartbeat(tenantId)
  const licenseUrl = process.env.LICENSE_SERVER_URL ?? "https://license.grupojooz.com"

  try {
    const response = await fetch(`${licenseUrl}/api/v1/heartbeat`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${heartbeatToken}`,
      },
      body: JSON.stringify({
        tenantId,
        timestamp: Date.now(),
      }),
      signal: AbortSignal.timeout(10000),
    })

    if (!response.ok) {
      return {
        valid: false,
        error: `License server error: ${response.status}`,
      }
    }

    const data = await response.json()
    const licenseToken = data.licenseToken as string

    // Verificar y decodificar el token de licencia
    return verifyLicenseToken(licenseToken)
  } catch (err) {
    // Si no hay conexión, usar licencia cachead
    return validateCachedLicense(tenantId)
  }
}

// ============================================================
//  VALIDACIÓN DE LICENCIA
// ============================================================

/**
 * Verifica un token JWT de licencia.
 */
export function verifyLicenseToken(token: string): LicenseValidation {
  try {
    const decoded = jwt.verify(token, LICENSE_SECRET) as LicensePayload

    const expiresAt = new Date(decoded.expiresAt)
    const now = new Date()
    const remainingMs = expiresAt.getTime() - now.getTime()
    const remainingDays = Math.floor(remainingMs / (1000 * 60 * 60 * 24))

    if (remainingDays < 0) {
      return {
        valid: false,
        error: "License expired",
        remainingDays: 0,
      }
    }

    if (remainingDays <= GRACE_PERIOD_DAYS) {
      console.warn(
        `[License] License for ${decoded.tenantName} expires in ${remainingDays} days`
      )
    }

    return {
      valid: true,
      license: decoded,
      remainingDays,
    }
  } catch (err) {
    return {
      valid: false,
      error: err instanceof Error ? err.message : "Invalid license token",
    }
  }
}

// ============================================================
//  CACHE LOCAL DE LICENCIA
// ============================================================

interface CachedLicense {
  tenantId: string
  license: LicensePayload
  cachedAt: number
}

const licenseCache = new Map<string, CachedLicense>()

/**
 * Cachea la licencia localmente para periodos sin conexión.
 */
export function cacheLicense(tenantId: string, license: LicensePayload): void {
  licenseCache.set(tenantId, {
    tenantId,
    license,
    cachedAt: Date.now(),
  })
}

/**
 * Valida usando licencia cachead (modo offline).
 */
function validateCachedLicense(tenantId: string): LicenseValidation {
  const cached = licenseCache.get(tenantId)
  if (!cached) {
    return {
      valid: true, // Grace: permitir funcionar sin licencia por 7 días
      license: {
        tenantId,
        tenantName: "Development",
        plan: "enterprise",
        expiresAt: new Date(Date.now() + GRACE_PERIOD_DAYS * 86400000).toISOString(),
        features: ["rag", "gov", "education", "commerce", "messaging"],
        maxUsers: 100,
        maxDocuments: 10000,
        maxTokensPerMonth: 10000000,
      },
      remainingDays: GRACE_PERIOD_DAYS,
    }
  }

  const expiresAt = new Date(cached.license.expiresAt)
  const remainingMs = expiresAt.getTime() - Date.now()
  const remainingDays = Math.floor(remainingMs / (1000 * 60 * 60 * 24))

  return {
    valid: remainingDays > -GRACE_PERIOD_DAYS,
    license: cached.license,
    remainingDays: Math.max(0, remainingDays),
    error: remainingDays < 0 ? "Grace period" : undefined,
  }
}

/**
 * Inicia el heartbeat periódico.
 */
export function startHeartbeatLoop(
  tenantId: string,
  intervalMs: number = HEARTBEAT_INTERVAL_MS
): NodeJS.Timeout {
  // Primer heartbeat inmediato
  sendHeartbeat(tenantId).then((result) => {
    if (result.valid && result.license) {
      cacheLicense(tenantId, result.license)
      console.log(`[License] Heartbeat OK — ${result.remainingDays} days remaining`)
    } else {
      console.warn(`[License] Heartbeat: ${result.error}`)
    }
  })

  // Heartbeat periódico
  return setInterval(() => {
    sendHeartbeat(tenantId).then((result) => {
      if (result.valid && result.license) {
        cacheLicense(tenantId, result.license)
      }
    })
  }, intervalMs)
}

/**
 * Middleware: verifica que la licencia del tenant sea válida.
 */
export function requireValidLicense(tenantId: string): LicenseValidation {
  const cached = licenseCache.get(tenantId)
  if (!cached) {
    return { valid: true } // Grace: permitir sin cache
  }

  return verifyLicenseToken(
    jwt.sign(cached.license, LICENSE_SECRET, { expiresIn: "1h" })
  )
}
