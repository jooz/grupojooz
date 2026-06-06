import { describe, it, expect, vi, beforeEach } from "vitest"
import { generateMobileTokens, verifyAccessToken, refreshAccessToken, revokeRefreshToken, extractTokenFromHeader, validateMobileAuth } from "./jwt"
import { prisma } from "@/lib/prisma"

describe("JWT Auth", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe("generateMobileTokens", () => {
    it("should generate access and refresh tokens", async () => {
      vi.mocked(prisma.user.update).mockResolvedValue({} as any)

      const tokens = await generateMobileTokens(
        "user-1",
        "tenant-1",
        "test-tenant",
        "ADMIN",
        "test@example.com"
      )

      expect(tokens.accessToken).toBeDefined()
      expect(tokens.refreshToken).toBeDefined()
      expect(tokens.expiresIn).toBe(30 * 24 * 60 * 60)
      expect(prisma.user.update).toHaveBeenCalledWith({
        where: { id: "user-1" },
        data: { refreshTokenHash: expect.any(String) },
      })
    })
  })

  describe("verifyAccessToken", () => {
    it("should verify valid access token", async () => {
      vi.mocked(prisma.user.update).mockResolvedValue({} as any)

      const tokens = await generateMobileTokens(
        "user-1",
        "tenant-1",
        "test-tenant",
        "ADMIN",
        "test@example.com"
      )

      const payload = verifyAccessToken(tokens.accessToken)

      expect(payload).not.toBeNull()
      expect(payload?.userId).toBe("user-1")
      expect(payload?.tenantId).toBe("tenant-1")
      expect(payload?.role).toBe("ADMIN")
      expect(payload?.type).toBe("access")
    })

    it("should return null for invalid token", () => {
      const payload = verifyAccessToken("invalid-token")
      expect(payload).toBeNull()
    })

    it("should return null for refresh token", async () => {
      vi.mocked(prisma.user.update).mockResolvedValue({} as any)

      const tokens = await generateMobileTokens(
        "user-1",
        "tenant-1",
        "test-tenant",
        "ADMIN",
        "test@example.com"
      )

      const payload = verifyAccessToken(tokens.refreshToken)
      expect(payload).toBeNull()
    })
  })

  describe("refreshAccessToken", () => {
    it("should generate new tokens with valid refresh token", async () => {
      vi.mocked(prisma.user.update).mockResolvedValue({} as any)
      vi.mocked(prisma.user.findUnique).mockResolvedValue({
        id: "user-1",
        refreshTokenHash: "hashed_mock_jwt_...",
        tenantId: "tenant-1",
        role: "ADMIN",
        email: "test@example.com",
      } as any)

      const tokens = await generateMobileTokens(
        "user-1",
        "tenant-1",
        "test-tenant",
        "ADMIN",
        "test@example.com"
      )

      const newTokens = await refreshAccessToken(tokens.refreshToken)

      expect(newTokens).not.toBeNull()
      expect(newTokens?.accessToken).toBeDefined()
      expect(newTokens?.refreshToken).toBeDefined()
    })

    it("should return null for invalid refresh token", async () => {
      const newTokens = await refreshAccessToken("invalid-token")
      expect(newTokens).toBeNull()
    })
  })

  describe("revokeRefreshToken", () => {
    it("should set refreshTokenHash to null", async () => {
      vi.mocked(prisma.user.update).mockResolvedValue({} as any)

      await revokeRefreshToken("user-1")

      expect(prisma.user.update).toHaveBeenCalledWith({
        where: { id: "user-1" },
        data: { refreshTokenHash: null },
      })
    })
  })

  describe("extractTokenFromHeader", () => {
    it("should extract token from Bearer header", () => {
      const token = extractTokenFromHeader("Bearer abc123")
      expect(token).toBe("abc123")
    })

    it("should return null for missing header", () => {
      const token = extractTokenFromHeader(null)
      expect(token).toBeNull()
    })

    it("should return null for non-Bearer header", () => {
      const token = extractTokenFromHeader("Basic abc123")
      expect(token).toBeNull()
    })
  })

  describe("validateMobileAuth", () => {
    it("should return payload for valid token", async () => {
      vi.mocked(prisma.user.update).mockResolvedValue({} as any)
      vi.mocked(prisma.tenant.findUnique).mockResolvedValue({
        id: "tenant-1",
        status: "ACTIVE",
      } as any)

      const tokens = await generateMobileTokens(
        "user-1",
        "tenant-1",
        "test-tenant",
        "ADMIN",
        "test@example.com"
      )

      const request = new Request("http://localhost", {
        headers: { authorization: `Bearer ${tokens.accessToken}` },
      })

      const payload = await validateMobileAuth(request)

      expect(payload).not.toBeNull()
      expect(payload?.userId).toBe("user-1")
    })

    it("should return null for missing auth header", async () => {
      const request = new Request("http://localhost")
      const payload = await validateMobileAuth(request)
      expect(payload).toBeNull()
    })
  })
})