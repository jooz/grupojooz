import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { redirect } from "next/navigation"
import { UsersTable } from "@/components/dashboard/users-table"

export default async function UsersPage({
  params,
}: {
  params: Promise<{ domain: string }>
}) {
  const { domain } = await params
  const session = await auth()
  if (!session?.user) redirect(`/app/${domain}/login`)

  const tenantId = session.user.tenantId
  if (!tenantId) redirect(`/app/${domain}/dashboard`)

  const total = await prisma.user.count({ where: { tenantId } })
  const userList = await prisma.user.findMany({
    where: { tenantId },
    orderBy: { createdAt: "desc" },
    take: 20,
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      image: true,
      createdAt: true,
    },
  })

  const users = userList.map((u) => ({
    ...u,
    createdAt: u.createdAt.toISOString(),
  }))

  return <UsersTable initialUsers={users} total={total} domain={domain} />
}
