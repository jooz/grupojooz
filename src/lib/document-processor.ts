import { createWorker } from "tesseract.js"
import pdfParse from "pdf-parse"
import { convert } from "mammoth"
import { prisma } from "@/lib/prisma"
import { recursiveSplitter } from "@/lib/ai/recursive-splitter"
import { generateEmbeddings } from "@/lib/ai/embedding-provider"
import { setTenantSchema } from "@/lib/tenant/tenant-middleware"

export interface ProcessedDocument {
  title: string
  content: string
  chunks: Array<{
    content: string
    embedding: number[]
    chunkIndex: number
  }>
  metadata: {
    pageCount?: number
    fileSize: number
    mimeType: string
    ocrUsed: boolean
  }
}

const MAX_FILE_SIZE = 50 * 1024 * 1024 // 50MB
const ALLOWED_MIME_TYPES = [
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "text/plain",
  "text/markdown",
]

export async function processDocument(
  file: Buffer,
  fileName: string,
  mimeType: string,
  tenantSlug: string,
  options: {
    useOcr?: boolean
    language?: string
    chunkSize?: number
    chunkOverlap?: number
  } = {}
): Promise<ProcessedDocument> {
  if (file.length > MAX_FILE_SIZE) {
    throw new Error(`File size exceeds maximum allowed size of ${MAX_FILE_SIZE / 1024 / 1024}MB`)
  }

  if (!ALLOWED_MIME_TYPES.includes(mimeType)) {
    throw new Error(`Unsupported file type: ${mimeType}`)
  }

  let content = ""
  let metadata: ProcessedDocument["metadata"] = {
    fileSize: file.length,
    mimeType,
    ocrUsed: false,
  }

  // Cambiar al esquema del tenant
  await setTenantSchema(tenantSlug)

  try {
    if (mimeType === "application/pdf") {
      const result = await processPdf(file, options.useOcr, options.language)
      content = result.text
      metadata.pageCount = result.pageCount
      metadata.ocrUsed = result.ocrUsed
    } else if (
      mimeType ===
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    ) {
      content = await processDocx(file)
    } else if (mimeType.startsWith("text/")) {
      content = file.toString("utf-8")
    }

    if (!content.trim()) {
      throw new Error("No text content extracted from document")
    }

    // Chunking
    const chunks = await recursiveSplitter(content, {
      chunkSize: options.chunkSize ?? 1000,
      chunkOverlap: options.chunkOverlap ?? 200,
    })

    // Generar embeddings
    const chunkTexts = chunks.map((c) => c.content)
    const embeddings = await generateEmbeddings(chunkTexts)

    const processedChunks = chunks.map((chunk, index) => ({
      content: chunk.content,
      embedding: embeddings[index],
      chunkIndex: index,
    }))

    return {
      title: fileName,
      content,
      chunks: processedChunks,
      metadata,
    }
  } finally {
    // Resetear a public schema
    await prisma.$executeRaw`SET search_path TO public`
  }
}

async function processPdf(
  file: Buffer,
  useOcr = false,
  language = "spa"
): Promise<{ text: string; pageCount: number; ocrUsed: boolean }> {
  try {
    const data = await pdfParse(file)

    if (data.text.trim().length > 100 || !useOcr) {
      return {
        text: data.text,
        pageCount: data.numpages,
        ocrUsed: false,
      }
    }
  } catch {
    // pdf-parse failed, try OCR
  }

  // OCR fallback
  if (useOcr) {
    const worker = await createWorker(language)
    const result = await worker.recognize(file)
    await worker.terminate()

    return {
      text: result.data.text,
      pageCount: 1, // Unknown with OCR
      ocrUsed: true,
    }
  }

  throw new Error("Could not extract text from PDF")
}

async function processDocx(file: Buffer): Promise<string> {
  const result = await convert({ buffer: file })
  return result.value
}

export async function saveDocument(
  tenantId: string,
  tenantSlug: string,
  userId: string,
  processedDoc: ProcessedDocument,
  category?: string
) {
  await setTenantSchema(tenantSlug)

  try {
    const document = await prisma.document.create({
      data: {
        tenantId,
        title: processedDoc.title,
        content: processedDoc.content,
        category,
        metadata: processedDoc.metadata,
      },
    })

    // Guardar chunks con embeddings
    for (const chunk of processedDoc.chunks) {
      await prisma.documentChunk.create({
        data: {
          documentId: document.id,
          chunkIndex: chunk.chunkIndex,
          content: chunk.content,
          vector: chunk.embedding,
        },
      })
    }

    return document
  } finally {
    await prisma.$executeRaw`SET search_path TO public`
  }
}

export async function deleteDocument(tenantSlug: string, documentId: string) {
  await setTenantSchema(tenantSlug)

  try {
    await prisma.document.delete({
      where: { id: documentId },
    })
  } finally {
    await prisma.$executeRaw`SET search_path TO public`
  }
}