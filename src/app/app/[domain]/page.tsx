import { redirect } from "next/navigation"

export default async function DomainPage({
  params,
}: {
  params: Promise<{ domain: string }>
}) {
  const { domain } = await params
  if (domain === "root") redirect("/app/root/dashboard")
  redirect(`/app/${domain}/dashboard`)
}
