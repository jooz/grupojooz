import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { processDocument, saveDocument } from "@/lib/document-processor"
import { ragRateLimiter, addRateLimitHeaders } from "@/lib/rate-limit"
import { checkHardLimit, deductTokens } from "@/lib/ai/token-tracker"

export async function POST(request: NextRequest) {
  const session = await auth()
  if (!session?.user?.tenantId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  // Rate limiting
  const rateLimitResult = await ragRateLimiter(request)
  if (!rateLimitResult.success && rateLimitResult.response) {
    return rateLimitResult.response
  }

  // Verificar módulo RAG habilitado
  const { isModuleEnabled } = await import("@/lib/tenant/feature-flags")
  const ragEnabled = await isModuleEnabled(session.user.tenantId, "rag")
  if (!ragEnabled) {
    return NextResponse.json(
      { error: "Module not enabled", message: "RAG module is not enabled for this tenant" },
      { status: 403 }
    )
  }

  try {
    const formData = await request.formData()
    const file = formData.get("file") as File
    const category = formData.get("category") as string | null
    const useOcr = formData.get("useOcr") === "true"

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 })
    }

    // Verificar límites de tokens
    const estimatedTokens = Math.ceil(file.size / 4) // Estimación rough
    const tokenCheck = await checkHardLimit(session.user.tenantId, estimatedTokens)
    if (!tokenCheck.allowed) {
      return NextResponse.json(
        { error: tokenCheck.reason ?? "Token limit exceeded" },
        { status: 402 }
      )
    }

    const buffer = Buffer.from(await file.arrayBuffer())

    const processedDoc = await processDocument(
      buffer,
      file.name,
      file.type,
      session.user.tenantSlug!,
      { useOcr }
    )

    const document = await saveDocument(
      session.user.tenantId,
      session.user.tenantSlug!,
      session.user.id!,
      processedDoc,
      category ?? undefined
    )

    // Descontar tokens por el procesamiento
    await deductTokens(
      session.user.tenantId,
      session.user.id!,
      "text-embedding-3-small",
      estimatedTokens,
      0,
      "document_upload",
      "rag"
    )

    const response = NextResponse.json({
      success: true,
      document: {
        id: document.id,
        title: document.title,
        category: document.category,
        metadata: document.metadata,
        chunksCount: processedDoc.chunks.length,
      },
    })

    addRateLimitHeaders(response, rateLimitResult.info)
    return response
  } catch (error) {
    console.error("[Document Upload] Error:", error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Upload failed" },
      { status: 500 }
    )
  }
}