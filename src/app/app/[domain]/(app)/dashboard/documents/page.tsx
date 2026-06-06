import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { redirect } from "next/navigation"
import { DocumentsTable } from "@/components/dashboard/documents-table"

export default async function DocumentsPage({
  params,
}: {
  params: Promise<{ domain: string }>
}) {
  const { domain } = await params
  const session = await auth()
  if (!session?.user) redirect(`/app/${domain}/login`)

  const tenantId = session.user.tenantId
  if (!tenantId) redirect(`/app/${domain}/dashboard`)

  const count = await prisma.document.count({ where: { tenantId } })
  const docs = await prisma.document.findMany({
    where: { tenantId },
    orderBy: { createdAt: "desc" },
    take: 20,
    select: {
      id: true,
      title: true,
      content: true,
      source: true,
      category: true,
      fileUrl: true,
      createdAt: true,
    },
  })

  const documents = docs.map((d) => ({
    ...d,
    createdAt: d.createdAt.toISOString(),
  }))

  return <DocumentsTable initialDocs={documents} total={count} domain={domain} />
}
