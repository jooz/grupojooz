import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { redirect } from "next/navigation"
import { Button } from "@/components/ui/button"
import { CreditCard, TrendingUp, Calendar } from "lucide-react"

export default async function BillingPage({
  params,
}: {
  params: Promise<{ domain: string }>
}) {
  const { domain } = await params
  const session = await auth()
  if (!session?.user) redirect(`/app/${domain}/login`)

  const tenantId = session.user.tenantId
  if (!tenantId) redirect(`/app/${domain}/dashboard`)

  const sub = await prisma.subscription.findUnique({
    where: { tenantId },
  })

  if (!sub) {
    return (
      <div className="max-w-2xl space-y-6">
        <h1 className="text-display-lg font-bold text-on-surface tracking-tight">Facturación</h1>
        <p className="text-body-lg text-detail-brushed-silver">Sin suscripción activa</p>
      </div>
    )
  }

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-display-lg font-bold text-on-surface tracking-tight">Facturación</h1>
        <p className="text-body-lg text-detail-brushed-silver mt-1">Detalles de tu suscripción y uso</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-bento-gap">
        <div className="card-charcoal p-6">
          <CreditCard className="w-5 h-5 text-primary-royal mb-3" />
          <p className="text-headline-md font-bold text-on-surface">{sub.plan}</p>
          <p className="text-xs text-outline">Plan Actual</p>
        </div>
        <div className="card-charcoal p-6">
          <TrendingUp className="w-5 h-5 text-accent-tech-blue mb-3" />
          <p className="text-headline-md font-bold text-on-surface">
            {sub.tokensUsed.toLocaleString()} / {sub.monthlyTokenLimit.toLocaleString()}
          </p>
          <p className="text-xs text-outline">Tokens del Mes</p>
        </div>
        <div className="card-charcoal p-6">
          <Calendar className="w-5 h-5 text-green-400 mb-3" />
          <p className="text-headline-md font-bold text-on-surface">
            {sub.currentPeriodEnd
              ? new Date(sub.currentPeriodEnd).toLocaleDateString("es-VE", { day: "2-digit", month: "short" })
              : "—"}
          </p>
          <p className="text-xs text-outline">Próxima Facturación</p>
        </div>
      </div>

      <div className="card-charcoal p-6 flex items-center justify-between">
        <div>
          <h3 className="text-headline-md font-bold text-on-surface">¿Necesitas más tokens?</h3>
          <p className="text-body-sm text-outline mt-1">Expande tu plan para mayor capacidad</p>
        </div>
        <Button variant="outline">Actualizar Plan</Button>
      </div>
    </div>
  )
}
