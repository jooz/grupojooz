import type { UserRole } from "@prisma/client"

export type { UserRole }

declare module "next-auth" {
  interface User {
    role: UserRole
    tenantId?: string | null
    tenantSlug?: string | null
  }

  interface Session {
    user: User & {
      id: string
      role: UserRole
      tenantId?: string | null
      tenantSlug?: string | null
    }
  }
}

export type ModuleKey = "gov" | "education" | "commerce" | "rag" | "messaging"

export interface TenantModules {
  gov: boolean
  education: boolean
  commerce: boolean
  rag: boolean
  messaging: boolean
}

export interface AICost {
  promptTokens: number
  completionTokens: number
  totalTokens: number
  cost: number
}

export interface RAGResult {
  answer: string
  sources: Array<{
    title: string
    content: string
    relevance: number
  }>
  usage: AICost
}
