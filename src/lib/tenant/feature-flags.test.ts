import { describe, it, expect, vi, beforeEach } from "vitest"
import { isModuleEnabled, requireModule } from "./feature-flags"
import { getTenantModules } from "./tenant"

vi.mock("./tenant", () => ({
  getTenantModules: vi.fn(),
}))

describe("Feature Flags", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe("isModuleEnabled", () => {
    it("should return true when module is enabled", async () => {
      vi.mocked(getTenantModules).mockResolvedValue({
        gov: true,
        education: false,
        commerce: false,
        rag: true,
        messaging: false,
      })

      const result = await isModuleEnabled("tenant-1", "gov")
      expect(result).toBe(true)
    })

    it("should return false when module is disabled", async () => {
      vi.mocked(getTenantModules).mockResolvedValue({
        gov: true,
        education: false,
        commerce: false,
        rag: true,
        messaging: false,
      })

      const result = await isModuleEnabled("tenant-1", "education")
      expect(result).toBe(false)
    })
  })

  describe("requireModule", () => {
    it("should not throw when module is enabled", async () => {
      vi.mocked(getTenantModules).mockResolvedValue({
        gov: true,
        education: false,
        commerce: false,
        rag: true,
        messaging: false,
      })

      await expect(requireModule("tenant-1", "gov")).resolves.not.toThrow()
    })

    it("should throw when module is disabled", async () => {
      vi.mocked(getTenantModules).mockResolvedValue({
        gov: true,
        education: false,
        commerce: false,
        rag: true,
        messaging: false,
      })

      await expect(requireModule("tenant-1", "education")).rejects.toThrow("MODULE_DISABLED")
    })
  })
})