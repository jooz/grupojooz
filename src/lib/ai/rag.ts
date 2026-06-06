import "server-only"
import { openai } from "@ai-sdk/openai"
import { generateText } from "ai"
import { prisma } from "@/lib/prisma"
import { checkTokenCredits, recordUsage } from "@/lib/tenant/tenant"
import type { RAGResult } from "@/types"

const EMBEDDING_MODEL = "text-embedding-3-small"
const CHAT_MODEL = "gpt-4o-mini"

async function generateEmbedding(text: string): Promise<number[]> {
  const { embed } = await import("ai")
  const { embedding } = await embed({
    model: openai.embedding(EMBEDDING_MODEL),
    value: text,
  })
  return embedding
}

function cosineSimilarity(a: number[], b: number[]): number {
  let dot = 0, magA = 0, magB = 0
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i]
    magA += a[i] * a[i]
    magB += b[i] * b[i]
  }
  return dot / (Math.sqrt(magA) * Math.sqrt(magB))
}

export async function queryRAG(
  tenantId: string,
  query: string,
  userId?: string
): Promise<RAGResult> {
  const estimatedTokens = query.length * 2
  const hasCredits = await checkTokenCredits(tenantId, estimatedTokens + 500)
  if (!hasCredits) {
    throw new Error("INSUFFICIENT_CREDITS: Token limit exceeded for this billing period")
  }

  const queryEmbedding = await generateEmbedding(query)

  const documents = await prisma.document.findMany({
    where: { tenantId },
    select: { id: true, title: true, content: true, vector: true },
  })

  const ranked = documents
    .map((doc) => ({
      ...doc,
      relevance: doc.vector
        ? cosineSimilarity(queryEmbedding, doc.vector as unknown as number[])
        : 0,
    }))
    .sort((a, b) => b.relevance - a.relevance)
    .slice(0, 5)

  const context = ranked
    .filter((d) => d.relevance > 0.3)
    .map((d) => `[${d.title}]\n${d.content.slice(0, 1500)}`)
    .join("\n\n")

  const systemPrompt = `Eres un asistente legal experto del Grupo Jooz. Responde preguntas basándote SOLO en los documentos proporcionados. Si no hay información suficiente, indícalo claramente. Cita la fuente de cada afirmación incluyendo [Título del Documento] al final.`
  const userPrompt = context
    ? `Contexto documental:\n${context}\n\nPregunta: ${query}`
    : `No se encontraron documentos relevantes. Pregunta: ${query}`

  const { text, usage } = await generateText({
    model: openai(CHAT_MODEL),
    system: systemPrompt,
    prompt: userPrompt,
  })

  const inputTokens = usage.inputTokens ?? 0
  const outputTokens = usage.outputTokens ?? 0
  const totalTokens = usage.totalTokens ?? (inputTokens + outputTokens)

  await recordUsage(
    tenantId,
    userId,
    CHAT_MODEL,
    inputTokens,
    outputTokens,
    "rag_query"
  )

  return {
    answer: text,
    sources: ranked.map((d) => ({
      title: d.title,
      content: d.content.slice(0, 300),
      relevance: d.relevance,
    })),
    usage: {
      promptTokens: inputTokens,
      completionTokens: outputTokens,
      totalTokens,
      cost: (totalTokens / 1000) * 0.002,
    },
  }
}

export async function indexDocument(
  tenantId: string,
  title: string,
  content: string,
  source?: string,
  category?: string
) {
  const embedding = await generateEmbedding(content)

  await prisma.document.create({
    data: {
      tenantId,
      title,
      content,
      source,
      category,
      vector: embedding,
    },
  })
}
