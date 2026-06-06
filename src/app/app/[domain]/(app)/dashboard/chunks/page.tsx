import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/prisma"
import { ChunksManager } from "@/components/dashboard/chunks-manager"

export default async function ChunksPage({
  params,
}: {
  params: Promise<{ domain: string }>
}) {
  const { domain } = await params
  const session = await auth()
  if (!session?.user) redirect(`/app/${domain}/login`)

  const tenantId = session.user.tenantId
  if (!tenantId) redirect(`/app/${domain}/dashboard`)

  // Cargar conteos para el breadcrumb
  const [docCount, chunkCount] = await Promise.all([
    prisma.document.count({ where: { tenantId } }),
    prisma.documentChunk.count({
      where: { document: { tenantId } },
    }),
  ])

  return (
    <div className="h-full flex flex-col p-6">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-body-sm text-on-surface-variant mb-6">
        <span>Dashboard</span>
        <span className="text-outline">/</span>
        <span className="text-detail-brushed-silver">Gestión de Fragmentos</span>
        <span className="text-outline ml-auto text-xs">
          {docCount} documentos · {chunkCount} fragmentos
        </span>
      </div>

      <ChunksManager domain={domain} />
    </div>
  )
}
