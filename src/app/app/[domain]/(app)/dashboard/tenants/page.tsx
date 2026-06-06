import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { redirect } from "next/navigation"
import { TenantsTable } from "@/components/dashboard/tenants-table"

export default async function TenantsPage({
  params,
}: {
  params: Promise<{ domain: string }>
}) {
  const { domain } = await params
  const session = await auth()
  if (!session?.user) redirect(`/app/${domain}/login`)
  if (session.user.role !== "SUPER_ADMIN") redirect(`/app/${domain}/dashboard`)

  const total = await prisma.tenant.count()
  const tenantList = await prisma.tenant.findMany({
    orderBy: { createdAt: "desc" },
    take: 20,
    include: {
      _count: { select: { users: true } },
      subscriptions: { select: { plan: true, status: true, tokensUsed: true, monthlyTokenLimit: true } },
    },
  })

  const tenants = tenantList.map((t) => ({
    ...t,
    createdAt: t.createdAt.toISOString(),
  }))

  return <TenantsTable initialTenants={tenants} total={total} />
}
