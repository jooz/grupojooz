"use client"

import { createContext, useContext, useState, type ReactNode } from "react"

interface MobileSidebarContextType {
  mobileOpen: boolean
  setMobileOpen: (open: boolean) => void
  closeMobile: () => void
}

const MobileSidebarContext = createContext<MobileSidebarContextType>({
  mobileOpen: false,
  setMobileOpen: () => {},
  closeMobile: () => {},
})

export function MobileSidebarProvider({ children }: { children: ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false)
  return (
    <MobileSidebarContext.Provider value={{ mobileOpen, setMobileOpen, closeMobile: () => setMobileOpen(false) }}>
      {children}
    </MobileSidebarContext.Provider>
  )
}

export function useMobileSidebar() {
  return useContext(MobileSidebarContext)
}