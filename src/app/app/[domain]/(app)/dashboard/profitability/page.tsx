import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import { ProfitabilityDashboard } from "@/components/dashboard/profitability-dashboard"

export default async function ProfitabilityPage({
  params,
}: {
  params: Promise<{ domain: string }>
}) {
  const { domain } = await params
  const session = await auth()
  if (!session?.user) redirect(`/app/${domain}/login`)

  return <ProfitabilityDashboard domain={domain} />
}
