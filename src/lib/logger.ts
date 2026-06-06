import pino from "pino"
import { prisma } from "@/lib/prisma"

const LOG_LEVEL = process.env.LOG_LEVEL ?? "info"
const IS_PRODUCTION = process.env.NODE_ENV === "production"

const prettyTransport = pino.transport({
  target: "pino-pretty",
  options: {
    colorize: true,
    translateTime: "HH:MM:ss Z",
    ignore: "pid,hostname",
  },
})

export const logger = pino(
  {
    level: LOG_LEVEL,
    base: {
      service: "grupojooz",
      version: process.env.APP_VERSION ?? "unknown",
      environment: process.env.NODE_ENV ?? "development",
    },
    formatters: {
      level: (label) => {
        return { level: label }
      },
    },
    timestamp: pino.stdTimeFunctions.isoTime,
  },
  IS_PRODUCTION ? undefined : prettyTransport
)

export function createTenantLogger(tenantId: string, tenantSlug: string) {
  return logger.child({
    tenantId,
    tenantSlug,
  })
}

export function createRequestLogger(
  requestId: string,
  tenantId?: string,
  tenantSlug?: string,
  userId?: string
) {
  return logger.child({
    requestId,
    tenantId,
    tenantSlug,
    userId,
  })
}

export interface LogContext {
  tenantId?: string
  tenantSlug?: string
  userId?: string
  requestId?: string
  module?: string
  operation?: string
  durationMs?: number
  metadata?: Record<string, unknown>
}

export function logInfo(message: string, context?: LogContext) {
  logger.info(context, message)
}

export function logWarn(message: string, context?: LogContext) {
  logger.warn(context, message)
}

export function logError(message: string, error: Error | unknown, context?: LogContext) {
  const err = error instanceof Error ? error : new Error(String(error))
  logger.error({ ...context, err: { message: err.message, stack: err.stack } }, message)
}

export function logDebug(message: string, context?: LogContext) {
  logger.debug(context, message)
}

export async function auditLog(
  action: string,
  resource: string,
  resourceId: string,
  tenantId: string,
  userId: string,
  metadata?: Record<string, unknown>
) {
  try {
    await prisma.usageLog.create({
      data: {
        tenantId,
        userId,
        model: "audit",
        promptTokens: 0,
        completionTokens: 0,
        totalTokens: 0,
        cost: 0,
        operation: action,
        module: "audit",
        metadata: {
          resource,
          resourceId,
          action,
          ...metadata,
        },
      },
    })
  } catch (error) {
    logger.error({ err: error, tenantId, userId, action }, "Failed to write audit log")
  }
}

export function measureTime<T>(fn: () => Promise<T>): Promise<{ result: T; durationMs: number }> {
  const start = process.hrtime.bigint()
  return fn().then((result) => {
    const end = process.hrtime.bigint()
    const durationMs = Number(end - start) / 1_000_000
    return { result, durationMs }
  })
}

export const childLogger = logger.child.bind(logger)

export default logger