import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import { RAGChat } from "@/components/admin/rag-chat"

export default async function AdminPage({
  params,
}: {
  params: Promise<{ domain: string }>
}) {
  const { domain } = await params
  const session = await auth()
  if (!session?.user) redirect(`/app/${domain}/login`)

  return (
    <div className="h-full flex flex-col gap-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-display-lg text-on-surface font-bold tracking-tight">🧠 Consultas IA</h1>
          <p className="text-body-lg text-on-surface-variant mt-1">
            Motor RAG con búsqueda híbrida (FTS + Vector + Re-Ranking)
          </p>
        </div>
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-surface-container-high/40 border border-border-subtle">
          <span className="w-2 h-2 rounded-full bg-primary-royal animate-pulse-glow" />
          <span className="font-label-caps text-[10px] text-on-surface-variant">
            Búsqueda Híbrida Activa
          </span>
        </div>
      </div>

      {/* Chat Container */}
      <div className="flex-1 min-h-0">
        <RAGChat tenantSlug={domain} />
      </div>
    </div>
  )
}
