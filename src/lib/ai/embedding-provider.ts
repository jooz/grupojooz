/**
 * Embedding Provider: Abstraction Layer para Modelos de Embedding
 *
 * Soporta múltiples proveedores:
 * - OpenAI (text-embedding-3-small, text-embedding-3-large)
 * - Ollama/LocalAI (modelos open-source locales)
 * - HuggingFace Inference API
 *
 * Esto permite que clientes On-Premise usen modelos locales
 * sin depender de APIs externas, manteniendo la soberanía de datos.
 */

import { openai } from "@ai-sdk/openai"
import { generateEmbedding as aiGenEmbedding } from "ai"

// ============================================================
//  TIPOS
// ============================================================

export type EmbeddingProvider = "openai" | "ollama" | "localai" | "huggingface"

export interface EmbeddingConfig {
  provider: EmbeddingProvider
  model: string
  /** Solo para Ollama/LocalAI: URL base de la API */
  baseUrl?: string
  /** Dimensión del vector de salida */
  dimensions: number
  /** API key (no necesario para Ollama local) */
  apiKey?: string
}

const DEFAULT_PROVIDER: EmbeddingConfig = {
  provider: "openai",
  model: "text-embedding-3-small",
  dimensions: 1536,
}

// ============================================================
//  CONFIGURACIÓN DINÁMICA
// ============================================================

let activeConfig: EmbeddingConfig = {
  ...DEFAULT_PROVIDER,
  apiKey: process.env.OPENAI_API_KEY,
}

/**
 * Cambia el proveedor de embeddings en caliente.
 * Útil para alternar entre OpenAI cloud y Ollama local según el tenant.
 */
export function setEmbeddingConfig(config: Partial<EmbeddingConfig>): void {
  activeConfig = { ...activeConfig, ...config }
}

/**
 * Obtiene la configuración actual de embeddings.
 */
export function getEmbeddingConfig(): EmbeddingConfig {
  return { ...activeConfig }
}

/**
 * Resuelve la configuración para un tenant específico.
 * Los tenants On-Premise pueden tener su propio proveedor local.
 */
export function getConfigForTenant(
  tenantId: string,
  tenantOverrides?: Partial<EmbeddingConfig>
): EmbeddingConfig {
  if (tenantOverrides) {
    return { ...DEFAULT_PROVIDER, ...tenantOverrides }
  }

  // Leer de variable de entorno por tenant (si existe)
  const envKey = `EMBEDDING_PROVIDER_${tenantId.toUpperCase().replace(/-/g, "_")}`
  const envProvider = process.env[envKey] as EmbeddingProvider | undefined

  if (envProvider) {
    return {
      provider: envProvider,
      model: process.env[`${envKey}_MODEL`] ?? DEFAULT_PROVIDER.model,
      baseUrl: process.env[`${envKey}_BASE_URL`],
      dimensions: parseInt(process.env[`${envKey}_DIMS`] ?? "1536"),
    }
  }

  return activeConfig
}

// ============================================================
//  EMBEDDING FUNCTION
// ============================================================

/**
 * Genera un embedding para el texto dado usando el proveedor activo.
 *
 * @param text - Texto a embeber
 * @param configOverride - Configuración opcional para sobreescribir la activa
 * @returns Array de números (vector)
 */
export async function generateEmbedding(
  text: string,
  configOverride?: EmbeddingConfig
): Promise<number[]> {
  const config = configOverride ?? activeConfig

  switch (config.provider) {
    case "openai":
      return generateOpenAIEmbedding(text, config)
    case "ollama":
    case "localai":
      return generateLocalEmbedding(text, config)
    case "huggingface":
      return generateHuggingFaceEmbedding(text, config)
    default:
      return generateOpenAIEmbedding(text, config)
  }
}

// ============================================================
//  PROVEEDOR: OpenAI
// ============================================================

async function generateOpenAIEmbedding(
  text: string,
  config: EmbeddingConfig
): Promise<number[]> {
  const { embedding } = await aiGenEmbedding({
    model: openai.embedding(config.model),
    value: text,
  })
  return embedding
}

// ============================================================
//  PROVEEDOR: Ollama / LocalAI
// ============================================================

async function generateLocalEmbedding(
  text: string,
  config: EmbeddingConfig
): Promise<number[]> {
  const baseUrl = config.baseUrl ?? process.env.OLLAMA_BASE_URL ?? "http://localhost:11434"

  try {
    const response = await fetch(`${baseUrl}/api/embeddings`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: config.model,
        prompt: text,
      }),
    })

    if (!response.ok) {
      throw new Error(`Ollama API error: ${response.status} ${response.statusText}`)
    }

    const data = await response.json()
    return data.embedding as number[]
  } catch (err) {
    console.error("[EmbeddingProvider] Ollama embedding failed:", err)
    console.warn("[EmbeddingProvider] Falling back to OpenAI...")

    // Fallback automático a OpenAI si Ollama no responde
    return generateOpenAIEmbedding(text, DEFAULT_PROVIDER)
  }
}

// ============================================================
//  PROVEEDOR: HuggingFace Inference API
// ============================================================

async function generateHuggingFaceEmbedding(
  text: string,
  config: EmbeddingConfig
): Promise<number[]> {
  const apiKey = config.apiKey ?? process.env.HUGGINGFACE_API_KEY
  if (!apiKey) {
    console.warn("[EmbeddingProvider] No HuggingFace API key, falling back to OpenAI")
    return generateOpenAIEmbedding(text, DEFAULT_PROVIDER)
  }

  try {
    const response = await fetch(
      `https://api-inference.huggingface.co/pipeline/feature-extraction/${config.model}`,
      {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          inputs: text,
          options: { wait_for_model: true },
        }),
      }
    )

    if (!response.ok) {
      throw new Error(`HuggingFace API error: ${response.status}`)
    }

    const data = await response.json()
    // HuggingFace devuelve [1, n_dims] o [n_dims]
    const embedding = Array.isArray(data[0]) ? data[0] : data
    return embedding as number[]
  } catch (err) {
    console.error("[EmbeddingProvider] HuggingFace embedding failed:", err)
    console.warn("[EmbeddingProvider] Falling back to OpenAI...")
    return generateOpenAIEmbedding(text, DEFAULT_PROVIDER)
  }
}

/**
 * Verifica que el proveedor local esté disponible.
 * Útil para el heartbeat de salud del sistema.
 */
export async function healthCheckLocalProvider(
  baseUrl?: string
): Promise<{ available: boolean; model?: string; error?: string }> {
  const url = baseUrl ?? process.env.OLLAMA_BASE_URL ?? "http://localhost:11434"

  try {
    const response = await fetch(`${url}/api/tags`, {
      signal: AbortSignal.timeout(5000),
    })

    if (!response.ok) {
      return { available: false, error: `HTTP ${response.status}` }
    }

    const data = await response.json()
    const models = (data.models ?? []).map((m: { name: string }) => m.name)

    return {
      available: true,
      model: models.length > 0 ? models[0] : undefined,
    }
  } catch (err) {
    return {
      available: false,
      error: err instanceof Error ? err.message : "Connection failed",
    }
  }
}
