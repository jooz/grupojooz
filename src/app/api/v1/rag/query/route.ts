import { NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { streamText } from "ai"
import { openai } from "@ai-sdk/openai"
import { searchChunks } from "@/lib/ai/rag-engine"
import { guardTenantAccess, requireTenantContext } from "@/lib/tenant/require-tenant"
import { estimateTokens, deductTokens } from "@/lib/ai/token-tracker"
import { rerank, filterByRelevance, rerankerToSources } from "@/lib/ai/re-ranker"
import { searchGoldStandards, formatGoldContext, incrementGoldHit } from "@/lib/ai/gold-standard-engine"
import { withLicenseGuard } from "@/lib/ai/license-guard"
import { withRAGCache, invalidateTenantCache } from "@/lib/ai/rag-cache"
import { z } from "zod"

const querySchema = z.object({
  query: z.string().min(1),
  slug: z.string().optional(),
  vectorOnly: z.boolean().optional(),
  topK: z.number().min(1).max(20).optional(),
  relevanceThreshold: z.number().min(0).max(1).optional(),
  noCache: z.boolean().optional(),
})

export async function POST(request: Request) {
  const session = await auth()
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 })
  }

  const parsed = querySchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: "Query is required" }, { status: 400 })
  }

  const {
    query,
    slug,
    vectorOnly = false,
    topK = 5,
    relevanceThreshold = 0.15,
    noCache = false,
  } = parsed.data

  let tenantId = session.user.tenantId
  let tenantSlug = session.user.tenantSlug

  if (!tenantId && slug) {
    const tenant = await prisma.tenant.findUnique({ where: { slug } })
    if (tenant) {
      tenantId = tenant.id
      tenantSlug = tenant.slug
    }
  }

  if (!tenantId) {
    return NextResponse.json({ error: "No tenant context found" }, { status: 400 })
  }

  if (tenantSlug && slug && tenantSlug !== slug) {
    return NextResponse.json({ error: "Forbidden: cross-tenant access denied" }, { status: 403 })
  }

  const licenseCheck = await withLicenseGuard(tenantId, {
    queryText: query,
    model: "gpt-4o-mini",
    language: "es",
    contextSize: 3000,
  })

  if (!licenseCheck.allowed) {
    return NextResponse.json(
      {
        error: licenseCheck.error,
        code: licenseCheck.status.toUpperCase(),
        redirect: licenseCheck.redirect,
        remaining: licenseCheck.remaining,
        fromCache: false,
      },
      { status: 403 }
    )
  }

  // FIX P0: Clave de cache expandida para evitar colisiones entre configuraciones distintas
  const cacheKeyParams = JSON.stringify({
    vectorOnly,
    topK,
    relevanceThreshold,
    model: "gpt-4o-mini"
  })

  if (!noCache) {
    const cached = await withRAGCache(
      `${tenantId}:${cacheKeyParams}`, // Key compuesta
      query,
      "gpt-4o-mini",
      async () => {
        return await executeRAGQuery(tenantId, query, session.user.id, {
          vectorOnly,
          topK,
          relevanceThreshold,
        })
      }
    )

    if (cached.fromCache) {
      return NextResponse.json({
        ...cached.data,
        fromCache: true,
        remaining: licenseCheck.remaining,
      })
    }

    return NextResponse.json({
      ...cached.data,
      fromCache: false,
      remaining: licenseCheck.remaining,
    })
  }

  const result = await executeRAGQuery(tenantId, query, session.user.id, {
    vectorOnly,
    topK,
    relevanceThreshold,
  })

  return NextResponse.json({
    ...result,
    fromCache: false,
    remaining: licenseCheck.remaining,
  })
}

async function executeRAGQuery(
  tenantId: string,
  query: string,
  userId: string | undefined,
  options: { vectorOnly: boolean; topK: number; relevanceThreshold: number }
) {
  const { vectorOnly, topK, relevanceThreshold } = options

  const goldResult = await searchGoldStandards(tenantId, query)
  const goldContext = formatGoldContext(goldResult.entries)

  if (goldResult.matched) {
    for (const entry of goldResult.entries) {
      await incrementGoldHit(entry.id).catch(() => {})
    }
  }

  const rawChunks = await searchChunks(tenantId, query, topK * 2, 0.3)
  const reRanked = rerank(query, rawChunks.map((c) => ({
    chunkId: c.id,
    documentId: c.documentId,
    title: c.title,
    content: c.content,
    originalScore: 1 - c.similarity,
  })))

  const relevantChunks = filterByRelevance(reRanked, relevanceThreshold)
  const topChunks = relevantChunks.slice(0, topK)

  const chunksContext = topChunks
    .map((c) => `[${c.title}] (Relevancia: ${Math.round(c.relevanceScore * 100)}%)\n${c.content.slice(0, 2000)}`)
    .join("\n\n")

  let fullContext = ""
  if (goldContext) {
    fullContext += "=== VERDADES ABSOLUTAS (Respuestas Verificadas) ===\n"
    fullContext += goldContext + "\n\n"
  }
  if (chunksContext) {
    fullContext += "=== DOCUMENTOS INDEXADOS ===\n"
    fullContext += chunksContext
  }

  const systemPrompt = `Eres un asistente legal experto del Grupo Jooz. Responde preguntas basándote en los documentos proporcionados y las Verdades Absolutas.

IMPORTANTE - Jerarquía de fuentes:
1. Las "VERDADES ABSOLUTAS" tienen la máxima prioridad. Si una verdad absoluta responde la pregunta, úsala como respuesta principal.
2. Si no hay verdad absoluta, usa los documentos indexados como fuente.
3. Si no hay información suficiente, indícalo claramente.

Siempre cita la fuente de cada afirmación incluyendo [Título del Documento] al final.`

  const userPrompt = fullContext
    ? `Contexto documental:\n${fullContext}\n\nPregunta: ${query}`
    : `No se encontraron documentos relevantes. Pregunta: ${query}`

  const model = openai("gpt-4o-mini")

  const result = streamText({
    model,
    system: systemPrompt,
    prompt: userPrompt,
  })

  const fullText = await result.text
  const usageObj = await result.usage
  const usage = {
    promptTokens: usageObj.inputTokens ?? 0,
    completionTokens: usageObj.outputTokens ?? 0,
    totalTokens: (usageObj.inputTokens ?? 0) + (usageObj.outputTokens ?? 0),
  }

  await deductTokens(
    tenantId,
    userId,
    "gpt-4o-mini",
    usage.promptTokens,
    usage.completionTokens,
    "rag_query",
    "rag"
  )

  const sources = rerankerToSources(topChunks.filter((c) => c.relevanceScore > 0))
  if (goldResult.matched) {
    for (const gold of goldResult.entries) {
      sources.push({
        title: `🏆 Verdad Absoluta (${gold.category ?? "general"})`,
        content: gold.response,
        relevance: gold.similarity,
      } satisfies typeof sources[number])
    }
  }

  const searchType = vectorOnly ? "vector" : "hybrid_rrf"
  const cost = (usage.totalTokens / 1000) * 0.002

  return {
    answer: fullText,
    sources,
    searchType,
    reRanked: reRanked.length,
    chunksFiltered: rawChunks.length - relevantChunks.length,
    goldStandardsUsed: goldResult.matched ? goldResult.entries.length : 0,
    usage: {
      promptTokens: usage.promptTokens,
      completionTokens: usage.completionTokens,
      totalTokens: usage.totalTokens,
      cost: Math.round(cost * 1000000) / 1000000,
    },
  }
}
