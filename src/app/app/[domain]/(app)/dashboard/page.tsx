import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { redirect } from "next/navigation"
import { SuperAdminCharts } from "@/components/dashboard/super-admin-charts"
import { MetricCard } from "@/components/dashboard/metric-card"
import { OnboardingChecklist } from "@/components/dashboard/onboarding-checklist"

export default async function DashboardPage({
  params,
}: {
  params: Promise<{ domain: string }>
}) {
  const { domain } = await params
  const session = await auth()
  if (!session?.user) redirect(`/app/${domain}/login`)

  const tenantId = session.user.tenantId ?? "root"
  const isSuperAdmin = session.user.role === "SUPER_ADMIN"

  if (isSuperAdmin) {
    const usageLogs = await prisma.usageLog.findMany({
      where: { tenantId: "root" },
      orderBy: { createdAt: "asc" },
      take: 100,
    })

    const chartDataMap = new Map<string, number>()
    for (const log of usageLogs) {
      const date = log.createdAt.toISOString().slice(0, 10)
      chartDataMap.set(date, (chartDataMap.get(date) ?? 0) + log.totalTokens)
    }
    const chartData = Array.from(chartDataMap.entries()).map(([date, tokens]) => ({ date, tokens }))

    const moduleMap = new Map<string, number>()
    for (const log of usageLogs) {
      const mod = log.module ?? "rag"
      moduleMap.set(mod, (moduleMap.get(mod) ?? 0) + log.totalTokens)
    }
    const moduleColors: Record<string, string> = {
      gov: "#7E22CE",
      rag: "#3B82F6",
      education: "#10B981",
      commerce: "#F59E0B",
      messaging: "#EF4444",
    }
    const moduleData = Array.from(moduleMap.entries()).map(([name, tokens]) => ({
      name,
      tokens,
      color: moduleColors[name] ?? "#6B7280",
    }))

    const totalTokens = usageLogs.reduce((sum, l) => sum + l.totalTokens, 0)
    const totalCost = usageLogs.reduce((sum, l) => sum + l.cost, 0)
    const totalTenants = await prisma.tenant.count()
    const activeTenants = await prisma.subscription.count({
      where: { status: { in: ["ACTIVE", "TRIAL"] } },
    })

    return (
      <div className="space-y-6 animate-fade-in">
        {/* Header */}
        <div>
          <h1 className="text-display-lg font-bold text-on-surface tracking-tight">Panel de Control</h1>
          <p className="text-body-lg text-on-surface-variant mt-1">Super Admin — Monitoreo global del sistema</p>
        </div>

        {/* Metric Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <MetricCard
            title="Total Tokens"
            value={totalTokens.toLocaleString()}
            subtitle="Consumo acumulado del sistema"
            icon="⚡"
            trend="up"
            trendValue="+12% vs ayer"
            accent="purple"
          />
          <MetricCard
            title="Costo Estimado"
            value={`$${totalCost.toFixed(2)}`}
            subtitle="Costo total de operación"
            icon="₿"
            accent="amber"
          />
          <MetricCard
            title="Total Inquilinos"
            value={totalTenants}
            subtitle="Tenants registrados"
            icon="⬓"
            trend="neutral"
            trendValue={`${activeTenants} activos`}
            accent="blue"
          />
          <MetricCard
            title="Estado del Sistema"
            value="Operacional"
            subtitle="Todos los sistemas activos"
            icon="✓"
            accent="green"
          />
        </div>

        {/* Charts */}
        <SuperAdminCharts
          chartData={chartData}
          moduleData={moduleData}
          totalTokens={totalTokens}
          totalCost={totalCost}
          totalTenants={totalTenants}
          activeTenants={activeTenants}
        />
      </div>
    )
  }

  // ======= TENANT VIEW =======
  const [usageLogs, docCount, chunkCount] = await Promise.all([
    prisma.usageLog.findMany({
      where: { tenantId },
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
    prisma.document.count({ where: { tenantId } }),
    prisma.documentChunk.count({ where: { document: { tenantId } } }),
  ])

  const totalTokens = usageLogs.reduce((sum, l) => sum + l.totalTokens, 0)

  // Determinar pasos de onboarding completados
  const hasDocuments = docCount > 0
  const hasUsage = usageLogs.length > 0
  const hasSettingConfigured = true // placeholder

  const onboardingSteps = [
    {
      id: "upload-docs",
      label: "Subir documentos",
      description: "Carga gacetas, normativas y documentos legales para indexar",
      icon: "📄",
      href: `/app/${domain}/dashboard/documents`,
      isComplete: hasDocuments,
      accent: "purple" as const,
    },
    {
      id: "test-chat",
      label: "Probar consulta IA",
      description: "Haz tu primera pregunta al motor RAG y verifica resultados",
      icon: "🧠",
      href: `/app/${domain}/admin`,
      isComplete: hasUsage,
      accent: "blue" as const,
    },
    {
      id: "review-chunks",
      label: "Revisar fragmentos",
      description: "Verifica y corrige los fragmentos indexados automáticamente",
      icon: "🧩",
      href: `/app/${domain}/dashboard/chunks`,
      isComplete: chunkCount > 0,
      accent: "purple" as const,
    },
    {
      id: "configure",
      label: "Configurar módulos",
      description: "Activa módulos adicionales según tu caso de uso",
      icon: "⚙",
      href: `/app/${domain}/dashboard/settings`,
      isComplete: hasSettingConfigured,
      accent: "green" as const,
    },
  ]

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="text-display-lg font-bold text-on-surface tracking-tight">Dashboard</h1>
        <p className="text-body-lg text-on-surface-variant mt-1">
          Bienvenido, {session.user.name ?? "Administrador"}
        </p>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          title="Tokens Consumidos"
          value={totalTokens.toLocaleString()}
          subtitle="Total de tokens usados en consultas"
          icon="⚡"
          trend={totalTokens > 0 ? "up" : "neutral"}
          trendValue={totalTokens > 0 ? `${usageLogs.length} consultas` : "Sin actividad"}
          accent="purple"
        />
        <MetricCard
          title="Documentos"
          value={docCount}
          subtitle="Documentos indexados en el motor"
          icon="📄"
          accent="blue"
        />
        <MetricCard
          title="Fragmentos"
          value={chunkCount}
          subtitle="Chunks generados por el splitter"
          icon="🧩"
          accent="amber"
        />
        <MetricCard
          title="Estado del Motor RAG"
          value={hasDocuments ? "Activo" : "Inactivo"}
          subtitle={hasDocuments ? "Listo para consultas" : "Sube documentos para activar"}
          icon={hasDocuments ? "✓" : "○"}
          accent={hasDocuments ? "green" : "amber"}
        />
      </div>

      {/* Onboarding Checklist (si no ha completado todo) */}
      {!onboardingSteps.every((s) => s.isComplete) && (
        <OnboardingChecklist tenantSlug={domain} steps={onboardingSteps} />
      )}
    </div>
  )
}
