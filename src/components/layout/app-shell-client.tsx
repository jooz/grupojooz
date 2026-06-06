"use client"

import { useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { signOut } from "next-auth/react"
import { Bell, Settings, Search, Menu, LogOut, X } from "lucide-react"
import type { UserRole } from "@prisma/client"
import type { TenantModules } from "@/types"
import { MobileSidebarProvider, useMobileSidebar } from "./mobile-sidebar-context"
import { Button } from "@/components/ui/button"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import type { ReactNode } from "react"

interface AppShellProps {
  children: ReactNode
  domain: string
  tenantId?: string
  tenantName?: string
  tenantLogoUrl?: string | null
  userName?: string | null
  userRole?: UserRole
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
  { href: "/dashboard/rag", label: "Consultas IA", icon: "🧠" },
  { href: "/dashboard/users", label: "Usuarios", icon: "👥" },
  { href: "/dashboard/settings", label: "Configuración", icon: "⚙" },
]

function SidebarNav({ links, basePath, pathname, onClick }: { links: typeof superAdminLinks; basePath: string; pathname: string; onClick?: () => void }) {
  return (
    <div className="space-y-1">
      {links.map((link) => {
        const fullPath = `${basePath}${link.href}`
        const isActive = pathname === fullPath || pathname.startsWith(`${fullPath}/`)
        return (
          <a
            key={link.href}
            href={fullPath}
            onClick={onClick}
            className={isActive ? "sidebar-link-active" : "sidebar-link"}
          >
            <span>{link.icon}</span>
            <span className="font-label-caps text-label-caps">{link.label}</span>
          </a>
        )
      })}
    </div>
  )
}

function DesktopSidebar({ tenantName, tenantLogoUrl, isSuperAdmin, links, basePath, pathname }: {
  tenantName?: string; tenantLogoUrl?: string | null; isSuperAdmin: boolean; links: typeof superAdminLinks; basePath: string; pathname: string
}) {
  const modules: TenantModules = { gov: true, rag: true, education: false, commerce: false, messaging: false }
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
        <SidebarNav links={links} basePath={basePath} pathname={pathname} />
        {!isSuperAdmin && Object.values(modules).some(Boolean) && (
          <div className="pt-4 mt-4 border-t border-outline-variant/20">
            <p className="font-label-caps text-label-caps text-outline px-4 mb-2">Modules</p>
            {Object.entries(modules).map(([key, enabled]) => {
              if (!enabled) return null
              const labels: Record<string, string> = { gov: "Gobierno", education: "Educación", commerce: "Comercio", rag: "Motor RAG", messaging: "Mensajería" }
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
          <LogOut className="w-4 h-4" />
          <span className="font-label-caps text-label-caps">Cerrar Sesión</span>
        </button>
      </div>
    </nav>
  )
}

function MobileSidebarContent({ tenantName, tenantLogoUrl, isSuperAdmin, links, basePath, pathname, onClose }: {
  tenantName?: string; tenantLogoUrl?: string | null; isSuperAdmin: boolean; links: typeof superAdminLinks; basePath: string; pathname: string; onClose: () => void
}) {
  return (
    <div className="flex flex-col h-full">
      <SheetHeader className="px-gutter py-margin-sm border-b border-outline-variant/20">
        <SheetTitle>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-surface-container-highest flex items-center justify-center border border-detail-brushed-silver/20 overflow-hidden">
              {tenantLogoUrl ? (
                <img alt="Tenant Logo" className="w-8 h-8 object-contain" src={tenantLogoUrl} />
              ) : (
                <span className="text-detail-brushed-silver text-xl">⬡</span>
              )}
            </div>
            <div>
              <p className="font-bold text-detail-brushed-silver">{tenantName ?? "Admin Central"}</p>
              <p className="font-label-caps text-label-caps text-detail-brushed-silver">Infrastructure Layer</p>
            </div>
          </div>
        </SheetTitle>
      </SheetHeader>
      <div className="flex-1 overflow-y-auto px-2 py-margin-sm space-y-1">
        <SidebarNav links={links} basePath={basePath} pathname={pathname} onClick={onClose} />
      </div>
      <div className="px-2 py-margin-sm border-t border-outline-variant/20">
        <button onClick={() => { onClose(); signOut() }} className="sidebar-link w-full text-error/80 hover:text-error">
          <LogOut className="w-4 h-4" />
          <span className="font-label-caps text-label-caps">Cerrar Sesión</span>
        </button>
      </div>
    </div>
  )
}

function NotificationDropdown() {
  const [open, setOpen] = useState(false)
  const notifications = [
    { id: "1", type: "warning" as const, title: "Tokens casi agotados", message: "Has consumido el 85% de tu límite mensual.", time: "Hace 2h", read: false },
    { id: "2", type: "success" as const, title: "Documentos indexados", message: "5 nuevos documentos fueron procesados.", time: "Hace 1d", read: false },
    { id: "3", type: "info" as const, title: "Nuevo usuario creado", message: "María González fue añadida.", time: "Hace 3d", read: true },
  ]
  const unread = notifications.filter((n) => !n.read).length
  const icons: Record<string, string> = { warning: "⚠", success: "✓", info: "ℹ" }
  return (
    <div className="relative">
      <button onClick={() => setOpen(!open)} className="p-2 text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high/50 rounded-full transition-colors relative">
        <Bell className="w-4 h-4" />
        {unread > 0 && <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-primary-royal text-white text-[10px] font-bold flex items-center justify-center">{unread}</span>}
      </button>
      {open && (
        <div className="absolute right-0 top-full mt-2 w-80 card-charcoal border border-outline-variant/50 shadow-xl z-50">
          <div className="flex items-center justify-between px-4 py-3 border-b border-outline-variant/30">
            <h3 className="text-body-sm font-bold text-on-surface">Notificaciones</h3>
            <button onClick={() => setOpen(false)} className="text-on-surface-variant hover:text-on-surface"><X className="w-4 h-4" /></button>
          </div>
          {notifications.map((n) => (
            <div key={n.id} className={`px-4 py-3 border-b border-outline-variant/10 hover:bg-surface-container-high/30 cursor-pointer ${!n.read ? "bg-surface-container-high/20" : ""}`} onClick={() => setOpen(false)}>
              <div className="flex items-start gap-3">
                <span className={`text-sm mt-0.5 ${n.type === "warning" ? "text-yellow-400" : n.type === "success" ? "text-green-400" : "text-accent-tech-blue"}`}>{icons[n.type]}</span>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-body-sm font-medium">{n.title}</p>
                    {!n.read && <span className="w-2 h-2 rounded-full bg-primary-royal flex-shrink-0" />}
                  </div>
                  <p className="text-body-xs text-on-surface-variant mt-0.5 truncate">{n.message}</p>
                  <p className="text-body-xs text-outline mt-1">{n.time}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function TopBar(props: Pick<AppShellProps, "domain" | "tenantName" | "userName" | "userRole">) {
  return (
    <div className="hidden md:flex justify-between items-center h-16 px-gutter w-full sticky top-0 z-30 bg-surface-container-lowest/80 backdrop-blur-md border-b border-outline-variant/30 shadow-sm">
      <div className="flex items-center gap-4">
        <h2 className="font-bold text-headline-md text-detail-brushed-silver tracking-tight">{props.tenantName ?? "Grupo Jooz Control Center"}</h2>
      </div>
      <div className="flex items-center gap-3">
        <button className="p-2 text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high/50 rounded-full transition-colors"><Search className="w-4 h-4" /></button>
        <NotificationDropdown />
        <button onClick={() => window.location.href = `/app/${props.domain}/dashboard/settings`} className="p-2 text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high/50 rounded-full transition-colors"><Settings className="w-4 h-4" /></button>
        <div className="h-6 w-px bg-outline-variant/50 mx-1" />
        <div className="flex items-center gap-3">
          <div className="text-right hidden lg:block">
            <p className="text-body-sm text-on-surface font-medium">{props.userName ?? "Admin"}</p>
            <p className="font-label-caps text-label-caps text-detail-brushed-silver">{props.userRole === "SUPER_ADMIN" ? "System Owner" : "Tenant Admin"}</p>
          </div>
          <div className="w-8 h-8 rounded-full bg-surface-container-highest border border-outline-variant flex items-center justify-center text-on-surface-variant text-sm font-bold">{props.userName?.charAt(0) ?? "A"}</div>
        </div>
      </div>
    </div>
  )
}

function MobileHeader(props: Pick<AppShellProps, "domain" | "tenantName" | "userName">) {
  const { setMobileOpen } = useMobileSidebar()
  return (
    <header className="md:hidden flex items-center justify-between w-full h-16 px-4 bg-surface-container-lowest border-b border-outline-variant/30 sticky top-0 z-50">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" className="h-9 w-9" onClick={() => setMobileOpen(true)}>
          <Menu className="w-5 h-5" />
        </Button>
        <h1 className="font-bold text-headline-md text-detail-brushed-silver tracking-tight">{props.tenantName ?? "Grupo Jooz"}</h1>
      </div>
      <div className="w-8 h-8 rounded-full bg-surface-container-highest border border-outline-variant flex items-center justify-center text-on-surface-variant text-sm font-bold">
        {props.userName?.charAt(0) ?? "A"}
      </div>
    </header>
  )
}

export function AppShellClient(props: AppShellProps) {
  const pathname = usePathname()
  const basePath = props.domain ? `/app/${props.domain}` : "/app/root"
  const isSuperAdmin = props.userRole === "SUPER_ADMIN"
  const links = isSuperAdmin ? superAdminLinks : adminLinks
  const { mobileOpen, setMobileOpen, closeMobile } = useMobileSidebar()

  return (
    <MobileSidebarProvider>
      <div className="min-h-screen flex bg-background-carbon text-on-surface">
        <DesktopSidebar tenantName={props.tenantName} tenantLogoUrl={props.tenantLogoUrl} isSuperAdmin={isSuperAdmin} links={links} basePath={basePath} pathname={pathname} />
        <main className="flex-1 flex flex-col min-w-0 md:ml-[280px]">
          <TopBar {...props} />
          <MobileHeader {...props} />
          <div className="flex-1 p-margin-sm md:p-gutter xl:p-margin-md max-w-[1600px] mx-auto w-full">
            {props.children}
          </div>
        </main>
        <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
          <SheetContent side="left" className="w-[280px] bg-surface-container-low border-outline-variant/20 p-0">
            <MobileSidebarContent {...props} isSuperAdmin={isSuperAdmin} links={links} basePath={basePath} pathname={pathname} onClose={closeMobile} />
          </SheetContent>
        </Sheet>
      </div>
    </MobileSidebarProvider>
  )
}