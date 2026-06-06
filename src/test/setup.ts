import { vi } from "vitest"
import { PrismaClient } from "@prisma/client"

vi.mock("@/lib/prisma", () => {
  const mockPrisma = {
    tenant: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      findFirst: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
    user: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      findFirst: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
    subscription: {
      findUnique: vi.fn(),
      findMany: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
    document: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
    documentChunk: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      delete: vi.fn(),
    },
    usageLog: {
      create: vi.fn(),
      findMany: vi.fn(),
    },
    schemaMigration: {
      findMany: vi.fn(),
      findFirst: vi.fn(),
      create: vi.fn(),
    },
    canaryRelease: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
    aiFeedback: {
      create: vi.fn(),
      findMany: vi.fn(),
    },
    knowledgeBaseGold: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
    $executeRaw: vi.fn(),
    $executeRawUnsafe: vi.fn(),
    $queryRaw: vi.fn(),
    $queryRawUnsafe: vi.fn(),
    $transaction: vi.fn((callback) => callback(mockPrisma)),
  }

  return { prisma: mockPrisma }
})

vi.mock("@/lib/auth", () => ({
  auth: vi.fn(),
  hashPassword: vi.fn(async (p: string) => `hashed_${p}`),
  comparePasswords: vi.fn(async (p: string, h: string) => h === `hashed_${p}`),
}))

vi.mock("next-auth", () => ({
  default: vi.fn(() => ({
    handlers: { GET: vi.fn(), POST: vi.fn() },
    signIn: vi.fn(),
    signOut: vi.fn(),
    auth: vi.fn(),
  })),
}))

vi.mock("bcryptjs", () => ({
  default: {
    hash: vi.fn(async (p: string) => `hashed_${p}`),
    compare: vi.fn(async (p: string, h: string) => h === `hashed_${p}`),
  },
}))

vi.mock("jsonwebtoken", () => ({
  default: {
    sign: vi.fn((payload) => `mock_jwt_${JSON.stringify(payload)}`),
    verify: vi.fn((token) => {
      if (token.startsWith("mock_jwt_")) {
        return JSON.parse(token.replace("mock_jwt_", ""))
      }
      throw new Error("Invalid token")
    }),
  },
}))

vi.mock("@/lib/rate-limit", () => ({
  authRateLimiter: vi.fn(async () => ({ success: true, info: { limit: 5, remaining: 4, reset: Date.now() } })),
  apiRateLimiter: vi.fn(async () => ({ success: true, info: { limit: 60, remaining: 59, reset: Date.now() } })),
  ragRateLimiter: vi.fn(async () => ({ success: true, info: { limit: 20, remaining: 19, reset: Date.now() } })),
  addRateLimitHeaders: vi.fn(),
  withRateLimit: vi.fn(async () => null),
}))

vi.mock("@/lib/tenant/feature-flags", () => ({
  isModuleEnabled: vi.fn(async () => true),
  requireModule: vi.fn(async () => {}),
}))

vi.mock("@/lib/tenant/tenant", () => ({
  getTenantByDomain: vi.fn(async () => ({
    id: "test-tenant-id",
    slug: "test-tenant",
    name: "Test Tenant",
    primaryColor: "#7e22ce",
    secondaryColor: "#3B82F6",
    modulesEnabled: '["gov","rag"]',
  })),
  getTenantBySlug: vi.fn(async () => ({
    id: "test-tenant-id",
    slug: "test-tenant",
    name: "Test Tenant",
    primaryColor: "#7e22ce",
    secondaryColor: "#3B82F6",
    modulesEnabled: '["gov","rag"]',
    subscriptions: [{ monthlyTokenLimit: 100000, tokensUsed: 0, status: "ACTIVE" }],
  })),
  getTenantModules: vi.fn(async () => ({
    gov: true,
    education: false,
    commerce: false,
    rag: true,
    messaging: false,
  })),
  checkTokenCredits: vi.fn(async () => true),
  recordUsage: vi.fn(async () => ({ totalTokens: 100, cost: 0.001 })),
}))

vi.mock("@/lib/tenant/require-tenant", () => ({
  requireTenantAccess: vi.fn(async () => ({ allowed: true, tenantId: "test-tenant-id" })),
  requireTenantContext: vi.fn(async () => ({ allowed: true, tenantId: "test-tenant-id" })),
  guardTenantAccess: vi.fn(async () => null),
}))

vi.mock("@/lib/tenant/require-role", () => ({
  requireRole: vi.fn(async () => ({ allowed: true, userRole: "ADMIN" })),
  requireSuperAdmin: vi.fn(async () => ({ allowed: true, userRole: "SUPER_ADMIN" })),
  requireAdminOrSuperAdmin: vi.fn(async () => ({ allowed: true, userRole: "ADMIN" })),
  denyRoleResponse: vi.fn(),
  guardRole: vi.fn(async () => null),
  assertRole: vi.fn(async () => {}),
}))

vi.mock("@/lib/ai/token-tracker", () => ({
  checkHardLimit: vi.fn(async () => ({ allowed: true })),
  deductTokens: vi.fn(async () => ({ promptTokens: 50, completionTokens: 50, totalTokens: 100, cost: 0.001 })),
  withTokenGuard: vi.fn(async (_, __, ___, ____, _____, fn) => {
    const result = await fn()
    return { success: true, data: result.result, usage: { promptTokens: 50, completionTokens: 50, totalTokens: 100, cost: 0.001 } }
  }),
  estimateTokens: vi.fn((text: string) => Math.ceil(text.length / 4)),
  calculateCost: vi.fn(() => 0.001),
}))

vi.mock("@/lib/ai/license-validator", () => ({
  generateHwId: vi.fn(() => "test-hw-id"),
  generateHeartbeat: vi.fn(() => "mock-heartbeat-token"),
  sendHeartbeat: vi.fn(async () => ({ valid: true, license: { tenantId: "test" }, remainingDays: 30 })),
  verifyLicenseToken: vi.fn(() => ({ valid: true, remainingDays: 30 })),
  cacheLicense: vi.fn(),
  validateCachedLicense: vi.fn(() => ({ valid: true, remainingDays: 30 })),
  startHeartbeatLoop: vi.fn(() => setInterval(() => {}, 1000)),
  requireValidLicense: vi.fn(() => ({ valid: true })),
}))

global.vi = vi

beforeEach(() => {
  vi.clearAllMocks()
})