import { NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

export async function GET() {
  const session = await auth()
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const isSuperAdmin = session.user.role === "SUPER_ADMIN"

  const usage = await prisma.usageLog.findMany({
    where: isSuperAdmin ? {} : { tenantId: session.user.tenantId! },
    orderBy: { createdAt: "desc" },
    take: 100,
    include: {
      tenant: { select: { name: true, slug: true } },
    },
  })

  const totals = isSuperAdmin
    ? await prisma.usageLog.groupBy({
        by: ["tenantId"],
        _sum: { totalTokens: true, cost: true },
        _count: { id: true },
      })
    : []

  return NextResponse.json({ usage, totals })
}
