"use client"

import { createContext, useContext, ReactNode } from "react"
import type { Tenant } from "@prisma/client"

interface TenantContextValue {
  tenant: Tenant | null
}

const TenantContext = createContext<TenantContextValue>({ tenant: null })

export function TenantProvider({
  children,
  tenant,
}: {
  children: ReactNode
  tenant: Tenant | null
}) {
  return (
    <TenantContext.Provider value={{ tenant }}>
      {children}
    </TenantContext.Provider>
  )
}

export function useTenant() {
  return useContext(TenantContext)
}