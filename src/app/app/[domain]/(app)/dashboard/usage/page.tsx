import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { redirect } from "next/navigation"

export default async function UsagePage({
  params,
}: {
  params: Promise<{ domain: string }>
}) {
  const { domain } = await params
  const session = await auth()
  if (!session?.user) redirect(`/app/${domain}/login`)
  if (session.user.role !== "SUPER_ADMIN") redirect(`/app/${domain}/dashboard`)

  const logs = await prisma.usageLog.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
  })

  const userIds = [...new Set(logs.map((l) => l.userId).filter(Boolean))] as string[]
  const users = userIds.length > 0
    ? await prisma.user.findMany({ where: { id: { in: userIds } }, select: { id: true, name: true, email: true } })
    : []
  const userMap = new Map(users.map((u) => [u.id, u]))

  const totalTokens = logs.reduce((s, l) => s + l.totalTokens, 0)
  const totalCost = logs.reduce((s, l) => s + l.cost, 0)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-display-lg font-bold text-on-surface tracking-tight">Uso de Tokens</h1>
        <p className="text-body-lg text-detail-brushed-silver mt-1">Monitoreo global del consumo de IA</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-bento-gap">
        <div className="card-charcoal p-6">
          <p className="text-headline-lg text-primary-royal font-bold">{totalTokens.toLocaleString()}</p>
          <p className="text-body-sm text-outline">Total Tokens</p>
        </div>
        <div className="card-charcoal p-6">
          <p className="text-headline-lg text-accent-tech-blue font-bold">${totalCost.toFixed(4)}</p>
          <p className="text-body-sm text-outline">Costo Total</p>
        </div>
        <div className="card-charcoal p-6">
          <p className="text-headline-lg text-green-400 font-bold">{logs.length}</p>
          <p className="text-body-sm text-outline">Total Consultas</p>
        </div>
      </div>

      <div className="card-charcoal p-6">
        <h3 className="text-headline-md font-bold text-on-surface mb-4">Historial de Consultas</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-outline-variant/30">
                <th className="text-left py-3 px-2 text-outline font-medium">Usuario</th>
                <th className="text-left py-3 px-2 text-outline font-medium">Modelo</th>
                <th className="text-left py-3 px-2 text-outline font-medium">Módulo</th>
                <th className="text-right py-3 px-2 text-outline font-medium">Tokens</th>
                <th className="text-right py-3 px-2 text-outline font-medium">Costo</th>
                <th className="text-right py-3 px-2 text-outline font-medium">Fecha</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log) => (
                <tr key={log.id} className="border-b border-outline-variant/10 hover:bg-surface-container-highest/30">
                  <td className="py-3 px-2 text-on-surface">{userMap.get(log.userId ?? "")?.name ?? userMap.get(log.userId ?? "")?.email ?? log.userId ?? "—"}</td>
                  <td className="py-3 px-2 text-outline font-mono text-xs">{log.model}</td>
                  <td className="py-3 px-2">
                    <span className="px-2 py-0.5 rounded text-xs bg-primary-royal/10 text-primary-royal">
                      {log.module ?? "rag"}
                    </span>
                  </td>
                  <td className="py-3 px-2 text-right text-on-surface font-mono">{log.totalTokens.toLocaleString()}</td>
                  <td className="py-3 px-2 text-right text-outline font-mono">${log.cost.toFixed(6)}</td>
                  <td className="py-3 px-2 text-right text-outline text-xs">
                    {log.createdAt.toLocaleDateString("es-VE", {
                      day: "2-digit",
                      month: "2-digit",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </td>
                </tr>
              ))}
              {logs.length === 0 && (
                <tr>
                  <td colSpan={6} className="text-center py-12 text-outline">
                    No hay consultas registradas
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
