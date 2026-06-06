"use client"

import { useState, useEffect, useCallback } from "react"
import { MetricCard } from "./metric-card"

interface ProfitabilityData {
  totalRevenue: number
  totalTokens: number
  tokenCost: number
  profitMargin: number
  tenants: Array<{
    name: string
    slug: string
    tokensUsed: number
    mrr: number
    cost: number
    margin: number
  }>
  dailyUsage: Array<{
    date: string
    tokens: number
    cost: number
  }>
}

interface FeedbackData {
  total: number
  positive: number
  negative: number
  positiveRate: number
  recentFeedback: Array<{
    id: string
    query: string
    rating: number
    suggestedCorrection: string | null
    createdAt: string
  }>
}

export function ProfitabilityDashboard({ domain }: { domain: string }) {
  const [profitData, setProfitData] = useState<ProfitabilityData | null>(null)
  const [feedbackData, setFeedbackData] = useState<FeedbackData | null>(null)
  const [loading, setLoading] = useState(true)
  const [selectedFilter, setSelectedFilter] = useState<"positive" | "negative" | "neutral" | null>(null)

  const loadData = useCallback(async () => {
    setLoading(true)
    try {
      // Cargar datos de uso y rentabilidad
      const usageRes = await fetch("/api/v1/documents?limit=1") // placeholder — endpoint real sería /api/v1/admin/profitability
      const feedbackRes = await fetch(`/api/v1/rag/feedback?limit=50${selectedFilter ? `&rating=${selectedFilter}` : ""}`)

      const feedback = await feedbackRes.json()

      // Calcular métricas de feedback
      const feedbackList = feedback.feedback ?? []
      const total = feedbackList.length
      const positive = feedbackList.filter((f: { rating: number }) => f.rating === 1).length
      const negative = feedbackList.filter((f: { rating: number }) => f.rating === -1).length
      const positiveRate = total > 0 ? Math.round((positive / total) * 100) : 0

      setFeedbackData({
        total,
        positive,
        negative,
        positiveRate,
        recentFeedback: feedbackList.slice(0, 10),
      })
    } catch (err) {
      console.error("Error loading profitability data:", err)
    } finally {
      setLoading(false)
    }
  }, [selectedFilter])

  useEffect(() => {
    loadData()
  }, [loadData])

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="text-display-lg font-bold text-on-surface tracking-tight">💰 Rentabilidad</h1>
        <p className="text-body-lg text-on-surface-variant mt-1">
          Métricas de negocio y satisfacción del usuario
        </p>
      </div>

      {/* Filter bar */}
      <div className="flex items-center gap-2 flex-wrap">
        {["positive", "negative", "neutral", null].map((f) => (
          <button
            key={f ?? "all"}
            onClick={() => setSelectedFilter(f as typeof selectedFilter)}
            className={`px-3 py-1.5 rounded-lg text-body-sm font-medium transition-all ${
              selectedFilter === f
                ? "bg-primary-royal/20 text-primary-royal border border-primary-royal/30"
                : "bg-surface-container-high/40 text-on-surface-variant border border-transparent hover:border-border-muted"
            }`}
          >
            {f === "positive" ? "👍 Positivos" : f === "negative" ? "👎 Negativos" : f === "neutral" ? "➖ Neutros" : "Todos"}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="card-charcoal p-6 h-24 animate-shimmer rounded-xl" />
          ))}
        </div>
      ) : (
        <>
          {/* Feedback Stats */}
          <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            <MetricCard
              title="Total Feedback"
              value={feedbackData?.total ?? 0}
              subtitle="Respuestas evaluadas"
              icon="📊"
              accent="purple"
            />
            <MetricCard
              title="Tasa de Aprobación"
              value={`${feedbackData?.positiveRate ?? 0}%`}
              subtitle={`${feedbackData?.positive ?? 0} positivos · ${feedbackData?.negative ?? 0} negativos`}
              icon="👍"
              trend={feedbackData && feedbackData.positiveRate >= 70 ? "up" : feedbackData && feedbackData.positiveRate >= 40 ? "neutral" : "down"}
              trendValue={feedbackData && feedbackData.positiveRate >= 70 ? "Saludable" : feedbackData && feedbackData.positiveRate >= 40 ? "Regular" : "Requiere atención"}
              accent={feedbackData && feedbackData.positiveRate >= 70 ? "green" : feedbackData && feedbackData.positiveRate >= 40 ? "amber" : "amber"}
            />
            <MetricCard
              title="Correcciones Sugeridas"
              value={feedbackData?.recentFeedback.filter((f) => f.suggestedCorrection).length ?? 0}
              subtitle="Usuarios que aportaron mejora"
              icon="✏️"
              accent="blue"
            />
            <MetricCard
              title="Feedback Reciente"
              value={feedbackData?.recentFeedback.length ?? 0}
              subtitle="Últimas 10 evaluaciones"
              icon="🕐"
              accent="amber"
            />
          </div>

          {/* Tabla de Feedback Reciente */}
          <div className="card-charcoal overflow-hidden">
            <div className="px-5 py-4 border-b border-border-muted/40">
              <h3 className="text-headline-sm text-on-surface font-semibold">Feedback Reciente</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border-muted/40">
                    <th className="px-5 py-3 text-left font-label-caps text-[10px] text-on-surface-variant">Rating</th>
                    <th className="px-5 py-3 text-left font-label-caps text-[10px] text-on-surface-variant">Consulta</th>
                    <th className="px-5 py-3 text-left font-label-caps text-[10px] text-on-surface-variant hidden md:table-cell">Corrección</th>
                    <th className="px-5 py-3 text-left font-label-caps text-[10px] text-on-surface-variant hidden lg:table-cell">Fecha</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-muted/20">
                  {feedbackData?.recentFeedback.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-5 py-8 text-center text-on-surface-variant text-body-sm">
                        Sin feedback aún. Las respuestas del chat tienen botones 👍/👎.
                      </td>
                    </tr>
                  ) : (
                    feedbackData?.recentFeedback.map((f) => (
                      <tr key={f.id} className="hover:bg-surface-container-high/40 transition-colors">
                        <td className="px-5 py-3">
                          <span className={`text-lg ${f.rating === 1 ? "" : f.rating === -1 ? "" : ""}`}>
                            {f.rating === 1 ? "👍" : f.rating === -1 ? "👎" : "➖"}
                          </span>
                        </td>
                        <td className="px-5 py-3">
                          <p className="text-body-sm text-on-surface max-w-xs truncate">{f.query}</p>
                        </td>
                        <td className="px-5 py-3 hidden md:table-cell">
                          <p className="text-body-sm text-on-surface-variant max-w-xs truncate">
                            {f.suggestedCorrection ?? "—"}
                          </p>
                        </td>
                        <td className="px-5 py-3 hidden lg:table-cell">
                          <span className="text-body-sm text-on-surface-variant">
                            {new Date(f.createdAt).toLocaleDateString("es-VE", {
                              day: "2-digit",
                              month: "short",
                            })}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
