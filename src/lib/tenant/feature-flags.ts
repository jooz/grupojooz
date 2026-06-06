import "server-only"
import { cache } from "react"
import { getTenantModules } from "./tenant"
import type { TenantModules } from "@/types"

export const isModuleEnabled = cache(
  async (tenantId: string, module: keyof TenantModules): Promise<boolean> => {
    const modules = await getTenantModules(tenantId)
    return modules[module]
  }
)

export const requireModule = cache(
  async (tenantId: string, module: keyof TenantModules): Promise<void> => {
    const enabled = await isModuleEnabled(tenantId, module)
    if (!enabled) {
      throw new Error(`MODULE_DISABLED: The module '${module}' is not enabled for this tenant`)
    }
  }
)
