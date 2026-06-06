import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import { CorrectionsPanel } from "@/components/admin/corrections-panel"

export default async function CorrectionsPage({
  params,
}: {
  params: Promise<{ domain: string }>
}) {
  const { domain } = await params
  const session = await auth()
  if (!session?.user) redirect(`/app/${domain}/login`)

  return <CorrectionsPanel domain={domain} />
}
