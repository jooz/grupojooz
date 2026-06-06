"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { signOut } from "next-auth/react"
import { useState } from "react"
import type { UserRole } from "@prisma/client"
import type { TenantModules } from "@/types"

interface TopNavProps {
  role: UserRole
  tenantName?: string
  tenantLogoUrl?: string | null
  modules: TenantModules
  tenantSlug?: string
}

const superAdminLinks = [
  { href: "/dashboard", label: "Dashboard", icon: "▦" },
  { href: "/dashboard/tenants", label: "Inquilinos", icon: "⬓" },
  { href: "/dashboard/usage", label: "Uso", icon: "⚡" },
  { href: "/dashboard/billing", label: "Facturación", icon: "₿" },
  { href: "/dashboard/settings", label: "Ajustes", icon: "⚙" },
]

const adminLinks = [
  { href: "/dashboard", label: "Dashboard", icon: "▦" },
  { href: "/dashboard/documents", label: "Docs", icon: "📄" },
  { href: "/dashboard/chunks", label: "Fragmentos", icon: "🧩" },
  { href: "/admin", label: "IA", icon: "🧠" },
  { href: "/dashboard/users", label: "Usuarios", icon: "👥" },
  { href: "/dashboard/settings", label: "Ajustes", icon: "⚙" },
]

export function TopNav({ role, tenantName, tenantLogoUrl, modules, tenantSlug }: TopNavProps) {
  const pathname = usePathname()
  const [mobileOpen, setMobileOpen] = useState(false)
  const isSuperAdmin = role === "SUPER_ADMIN"
  const links = isSuperAdmin ? superAdminLinks : adminLinks
  const basePath = tenantSlug ? `/app/${tenantSlug}` : "/app/root"

  const isActive = (href: string) => {
    const fullPath = `${basePath}${href}`
    return pathname === fullPath || pathname.startsWith(`${fullPath}/`)
  }

  return (
    <>
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-40 w-full bg-surface-container-lowest/90 backdrop-blur-xl border-b border-purple-900/20 shadow-lg shadow-black/10">
        <div className="flex items-center justify-between h-16 px-4 xl:px-8 max-w-full">
          {/* Left: Logo + Brand */}
          <div className="flex items-center gap-4 xl:gap-8">
            <Link href={basePath} className="flex items-center gap-3 group">
              <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-primary-royal to-purple-700 flex items-center justify-center shadow-lg shadow-primary-royal/20 group-hover:shadow-primary-royal/40 transition-shadow">
                <span className="text-white text-lg font-bold">GJ</span>
              </div>
              <div className="hidden sm:block">
                <h1 className="text-headline-sm text-on-surface font-bold tracking-tight leading-none">
                  Grupo Jooz
                </h1>
                <p className="font-label-caps text-[10px] text-on-surface-variant/60 leading-tight">
                  {tenantName ?? "Control Center"}
                </p>
              </div>
            </Link>

            {/* Desktop Navigation */}
            <nav className="hidden md:flex items-center gap-1 ml-2">
              {links.map((link) => (
                <Link
                  key={link.href}
                  href={`${basePath}${link.href}`}
                  className={`px-3 py-2 rounded-lg text-body-sm font-medium transition-all duration-200 flex items-center gap-2 ${
                    isActive(link.href)
                      ? "bg-primary-royal/15 text-primary-royal shadow-sm"
                      : "text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high/40"
                  }`}
                >
                  <span className="text-sm">{link.icon}</span>
                  <span>{link.label}</span>
                </Link>
              ))}
            </nav>
          </div>

          {/* Right: User Menu */}
          <div className="flex items-center gap-3">
            {/* Active modules indicator */}
            {!isSuperAdmin && Object.values(modules).some(Boolean) && (
              <div className="hidden lg:flex items-center gap-2 mr-2 px-3 py-1.5 rounded-full bg-surface-container-high/40 border border-purple-900/20">
                <span className="w-1.5 h-1.5 rounded-full bg-accent-tech-blue animate-pulse" />
                <span className="font-label-caps text-[10px] text-on-surface-variant">
                  {Object.entries(modules).filter(([, v]) => v).length} módulos activos
                </span>
              </div>
            )}

            <button className="p-2 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high/50 transition-colors">
              <span>🔔</span>
            </button>

            <div className="h-6 w-px bg-purple-900/20 mx-1" />

            <div className="flex items-center gap-3">
              <div className="text-right hidden lg:block">
                <p className="text-body-sm text-on-surface font-medium leading-tight">
                  {role === "SUPER_ADMIN" ? "Super Admin" : "Admin"}
                </p>
                <p className="font-label-caps text-[10px] text-on-surface-variant/60 leading-tight">
                  {tenantName ?? "System Owner"}
                </p>
              </div>
              <div className="relative group">
                <div className="w-9 h-9 rounded-full bg-gradient-to-br from-primary-royal to-purple-800 flex items-center justify-center text-white text-sm font-bold shadow-md shadow-primary-royal/20 cursor-pointer">
                  GJ
                </div>
                {/* Dropdown */}
                <div className="absolute right-0 top-full mt-2 w-48 bg-surface-container-high border border-purple-900/20 rounded-xl shadow-2xl shadow-black/40 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 overflow-hidden">
                  <div className="p-2 space-y-1">
                    <Link href={`${basePath}/dashboard/settings`} className="flex items-center gap-3 px-3 py-2 rounded-lg text-body-sm text-on-surface-variant hover:text-on-surface hover:bg-surface-container-highest/50 transition-colors">
                      <span>⚙</span> Ajustes
                    </Link>
                    <button
                      onClick={() => signOut()}
                      className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-body-sm text-red-400 hover:text-red-300 hover:bg-red-900/20 transition-colors"
                    >
                      <span>🚪</span> Cerrar Sesión
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Mobile menu toggle */}
            <button
              onClick={() => setMobileOpen(!mobileOpen)}
              className="md:hidden p-2 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high/50 transition-colors"
            >
              <span className="text-xl">{mobileOpen ? "✕" : "☰"}</span>
            </button>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {mobileOpen && (
          <div className="md:hidden border-t border-purple-900/20 bg-surface-container-lowest/95 backdrop-blur-xl">
            <nav className="p-4 space-y-1">
              {links.map((link) => (
                <Link
                  key={link.href}
                  href={`${basePath}${link.href}`}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl text-body-sm font-medium transition-all ${
                    isActive(link.href)
                      ? "bg-primary-royal/15 text-primary-royal"
                      : "text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high/40"
                  }`}
                >
                  <span>{link.icon}</span>
                  <span>{link.label}</span>
                </Link>
              ))}
              <div className="pt-4 mt-4 border-t border-purple-900/20">
                <button
                  onClick={() => signOut()}
                  className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-body-sm text-red-400 hover:text-red-300 hover:bg-red-900/20 transition-colors"
                >
                  <span>🚪</span> Cerrar Sesión
                </button>
              </div>
            </nav>
          </div>
        )}
      </header>
    </>
  )
}
