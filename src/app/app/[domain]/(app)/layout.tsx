import { AppShell } from "@/components/layout/app-shell"

export default async function AppLayout({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ domain: string }>
}) {
  const { domain } = await params
  return <AppShell domain={domain}>{children}</AppShell>
}
