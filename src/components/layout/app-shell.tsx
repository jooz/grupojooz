import { TopNav } from "./top-nav"
import { auth } from "@/lib/auth"
import { getTenantModules, getTenantBySlug } from "@/lib/tenant/tenant"
import { redirect } from "next/navigation"

interface AppShellProps {
  children: React.ReactNode
  domain: string
  tenantId?: string
}

export async function AppShell({ children, domain, tenantId }: AppShellProps) {
  const session = await auth()
  if (!session?.user) {
    redirect(`/app/${domain}/login`)
  }

  const tenant = domain !== "root" ? await getTenantBySlug(domain) : null
  const resolvedTenantId = tenantId ?? session.user.tenantId ?? tenant?.id ?? "root"

  const modules = await getTenantModules(resolvedTenantId)

  return (
    <div className="min-h-screen flex flex-col bg-background-carbon text-on-surface">
      {/* Top Navigation */}
      <TopNav
        role={session.user.role}
        tenantName={tenant?.name}
        tenantLogoUrl={tenant?.logoUrl}
        modules={modules}
        tenantSlug={domain}
      />

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col min-w-0">
        {/* Cinematic ambient glow */}
        <div className="fixed inset-0 pointer-events-none bg-grid-pattern noise-overlay" />

        <div className="flex-1 relative z-10 p-4 xl:p-8 max-w-[1600px] mx-auto w-full">
          {children}
        </div>

        {/* Footer minimal */}
        <footer className="relative z-10 border-t border-purple-900/10 py-3 px-4 xl:px-8">
          <div className="max-w-[1600px] mx-auto w-full flex items-center justify-between">
            <p className="font-label-caps text-[10px] text-on-surface-variant/40">
              Grupo Jooz Infrastructure Layer
            </p>
            <p className="font-label-caps text-[10px] text-on-surface-variant/40">
              v2.0 · Multi-Tenant RAG Engine
            </p>
          </div>
        </footer>
      </main>
    </div>
  )
}
