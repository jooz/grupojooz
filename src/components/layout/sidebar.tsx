"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { signOut } from "next-auth/react"
import type { UserRole } from "@prisma/client"
import type { TenantModules } from "@/types"

interface SidebarProps {
  role: UserRole
  tenantName?: string
  tenantLogoUrl?: string | null
  modules: TenantModules
  tenantSlug?: string
}

const superAdminLinks = [
  { href: "/dashboard", label: "Dashboard", icon: "▦" },
  { href: "/dashboard/tenants", label: "Inquilinos", icon: "⬓" },
  { href: "/dashboard/usage", label: "Uso de Tokens", icon: "⚡" },
  { href: "/dashboard/billing", label: "Facturación", icon: "₿" },
  { href: "/dashboard/settings", label: "Configuración", icon: "⚙" },
]

const adminLinks = [
  { href: "/dashboard", label: "Dashboard", icon: "▦" },
  { href: "/dashboard/documents", label: "Documentos", icon: "📄" },
  { href: "/dashboard/chunks", label: "Fragmentos", icon: "🧩" },
  { href: "/admin", label: "Consultas IA", icon: "🧠" },
  { href: "/admin/corrections", label: "Curaduría", icon: "🔄" },
  { href: "/dashboard/users", label: "Usuarios", icon: "👥" },
  { href: "/dashboard/profitability", label: "Rentabilidad", icon: "💰" },
  { href: "/dashboard/settings", label: "Configuración", icon: "⚙" },
]

export function Sidebar({ role, tenantName, tenantLogoUrl, modules, tenantSlug }: SidebarProps) {
  const pathname = usePathname()
  const isSuperAdmin = role === "SUPER_ADMIN"
  const links = isSuperAdmin ? superAdminLinks : adminLinks
  const basePath = tenantSlug ? `/app/${tenantSlug}` : "/app/root"

  return (
    <nav className="hidden md:flex flex-col fixed left-0 top-0 h-full w-[280px] bg-surface-container-low border-r border-outline-variant/20 py-margin-sm space-y-2 z-40">
      <div className="px-gutter mb-margin-md flex flex-col gap-unit">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-lg bg-surface-container-highest flex items-center justify-center border border-detail-brushed-silver/20 overflow-hidden">
            {tenantLogoUrl ? (
              <img alt="Tenant Logo" className="w-8 h-8 object-contain" src={tenantLogoUrl} />
            ) : (
              <span className="text-detail-brushed-silver text-xl">⬡</span>
            )}
          </div>
          <div>
            <h1 className="font-bold text-detail-brushed-silver">{tenantName ?? "Admin Central"}</h1>
            <p className="font-label-caps text-label-caps text-detail-brushed-silver">Infrastructure Layer</p>
          </div>
        </div>
        <div className="bg-surface-container-highest/50 border border-outline-variant/30 rounded px-3 py-2 flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-accent-tech-blue animate-pulse" />
          <span className="font-label-caps text-label-caps text-detail-brushed-silver">System Status: Active</span>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-2 space-y-1">
        <div className="space-y-1">
          {links.map((link) => {
            const fullPath = `${basePath}${link.href}`
            const isActive = pathname === fullPath || pathname.startsWith(`${fullPath}/`)
            return (
              <Link
                key={link.href}
                href={fullPath}
                className={isActive ? "sidebar-link-active" : "sidebar-link"}
              >
                <span>{link.icon}</span>
                <span className="font-label-caps text-label-caps">{link.label}</span>
              </Link>
            )
          })}
        </div>

        {!isSuperAdmin && Object.values(modules).some(Boolean) && (
          <div className="pt-4 mt-4 border-t border-outline-variant/20">
            <p className="font-label-caps text-label-caps text-outline px-4 mb-2">Modules</p>
            {Object.entries(modules).map(([key, enabled]) => {
              if (!enabled) return null
              const labels: Record<string, string> = {
                gov: "Gobierno",
                education: "Educación",
                commerce: "Comercio",
                rag: "Motor RAG",
                messaging: "Mensajería",
              }
              return (
                <div key={key} className="flex items-center gap-3 px-4 py-2 text-on-surface-variant">
                  <span className="w-1.5 h-1.5 rounded-full bg-accent-tech-blue" />
                  <span className="font-label-caps text-label-caps">{labels[key] ?? key}</span>
                </div>
              )
            })}
          </div>
        )}
      </div>

      <div className="px-2 pt-4 border-t border-outline-variant/20 mt-auto">
        <Link href="#" className="sidebar-link">
          <span>📖</span>
          <span className="font-label-caps text-label-caps">Documentation</span>
        </Link>
        <button onClick={() => signOut()} className="sidebar-link w-full text-error/80 hover:text-error">
          <span>🚪</span>
          <span className="font-label-caps text-label-caps">Cerrar Sesión</span>
        </button>
      </div>
    </nav>
  )
}