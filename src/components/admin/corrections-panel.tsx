"use client"

import { useState, useEffect, useCallback } from "react"
import { MetricCard } from "@/components/dashboard/metric-card"

interface GoldEntry {
  id: string
  query: string
  response: string
  category: string | null
  hitCount: number
  isActive: boolean
  createdAt: string
  sourceFeedbackId: string | null
}

interface FeedbackEntry {
  id: string
  query: string
  response: string
  rating: number
  suggestedCorrection: string | null
  createdAt: string
}

export function CorrectionsPanel({ domain }: { domain: string }) {
  const [tab, setTab] = useState<"pending" | "gold" | "feedback">("pending")
  const [feedbackList, setFeedbackList] = useState<FeedbackEntry[]>([])
  const [goldEntries, setGoldEntries] = useState<GoldEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editResponse, setEditResponse] = useState("")
  const [editQuery, setEditQuery] = useState("")
  const [editCategory, setEditCategory] = useState("general")
  const [notification, setNotification] = useState<{ type: "success" | "error"; message: string } | null>(null)
  const [searchQuery, setSearchQuery] = useState("")

  const loadData = useCallback(async () => {
    setLoading(true)
    try {
      if (tab === "pending" || tab === "feedback") {
        // Cargar feedback negativo
        const fbRes = await fetch(`/api/v1/rag/feedback?limit=50&rating=negative`)
        const fbData = await fbRes.json()
        setFeedbackList(fbData.feedback ?? [])
      }

      if (tab === "gold") {
        // Cargar gold standards
        const params = searchQuery ? `?search=${encodeURIComponent(searchQuery)}` : "?limit=50"
        const goldRes = await fetch(`/api/v1/rag/gold${params}`)
        const goldData = await goldRes.json()
        setGoldEntries(goldData.entries ?? [])
      }
    } catch (err) {
      console.error("Error loading corrections:", err)
    } finally {
      setLoading(false)
    }
  }, [tab, searchQuery])

  useEffect(() => {
    loadData()
  }, [loadData])

  const convertToGold = async (fb: FeedbackEntry) => {
    const response = fb.suggestedCorrection ?? editResponse

    if (!response || response.length < 3) {
      alert("Escribe una respuesta corregida antes de guardar")
      return
    }

    try {
      const res = await fetch("/api/v1/rag/gold", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: fb.query,
          response,
          category: "general",
          sourceFeedbackId: fb.id,
        }),
      })

      if (res.ok) {
        setNotification({ type: "success", message: "✅ Verdad Absoluta guardada. La IA usará esta respuesta en consultas similares." })
        setEditingId(null)
        setEditResponse("")
        loadData()
      } else {
        const err = await res.json()
        setNotification({ type: "error", message: `Error: ${err.error ?? "Unknown"}` })
      }
    } catch {
      setNotification({ type: "error", message: "Error de conexión" })
    }
  }

  const toggleGoldActive = async (entry: GoldEntry) => {
    try {
      const res = await fetch(`/api/v1/rag/gold?id=${entry.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !entry.isActive }),
      })
      if (res.ok) {
        setNotification({ type: "success", message: entry.isActive ? "❌ Desactivado" : "✅ Activado" })
        loadData()
      }
    } catch {
      setNotification({ type: "error", message: "Error al actualizar" })
    }
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-display-lg font-bold text-on-surface tracking-tight">🔄 Curaduría de Respuestas</h1>
        <p className="text-body-lg text-on-surface-variant mt-1">
          Convierte respuestas incorrectas en "Verdades Absolutas" para mejorar la IA
        </p>
      </div>

      {/* Notification Bar */}
      {notification && (
        <div
          className={`px-4 py-3 rounded-xl border flex items-center gap-3 ${
            notification.type === "success"
              ? "bg-green-900/20 border-green-500/30 text-green-300"
              : "bg-red-900/20 border-red-500/30 text-red-300"
          }`}
        >
          <span>{notification.message}</span>
          <button
            onClick={() => setNotification(null)}
            className="ml-auto text-on-surface-variant hover:text-on-surface"
          >
            ✕
          </button>
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-1 bg-surface-container-high/40 p-1 rounded-xl w-fit">
        <button
          onClick={() => setTab("pending")}
          className={`px-4 py-2 rounded-lg text-body-sm font-medium transition-all ${
            tab === "pending"
              ? "bg-primary-royal/20 text-primary-royal shadow-sm"
              : "text-on-surface-variant hover:text-on-surface"
          }`}
        >
          ⏳ Pendientes ({feedbackList.filter(f => !f.suggestedCorrection).length})
        </button>
        <button
          onClick={() => { setTab("gold"); setSearchQuery("") }}
          className={`px-4 py-2 rounded-lg text-body-sm font-medium transition-all ${
            tab === "gold"
              ? "bg-primary-royal/20 text-primary-royal shadow-sm"
              : "text-on-surface-variant hover:text-on-surface"
          }`}
        >
          🏆 Verdades Absolutas ({goldEntries.length})
        </button>
        <button
          onClick={() => setTab("feedback")}
          className={`px-4 py-2 rounded-lg text-body-sm font-medium transition-all ${
            tab === "feedback"
              ? "bg-primary-royal/20 text-primary-royal shadow-sm"
              : "text-on-surface-variant hover:text-on-surface"
          }`}
        >
          📊 Todo el Feedback
        </button>
      </div>

      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="card-charcoal p-6 h-32 animate-shimmer rounded-xl" />
          ))}
        </div>
      ) : tab === "gold" ? (
        <>
          {/* Search */}
          <div className="relative">
            <input
              type="text"
              placeholder="🔍 Buscar en Verdades Absolutas..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-background-carbon border border-border-muted rounded-xl px-4 py-3 text-on-surface focus:outline-none focus:border-accent-tech-blue placeholder-outline-variant"
            />
          </div>

          {/* Gold Standards List */}
          <div className="space-y-3">
            {goldEntries.length === 0 ? (
              <div className="card-charcoal p-8 text-center">
                <span className="text-4xl mb-4 block">🏆</span>
                <p className="text-on-surface-variant">No hay Verdades Absolutas aún.</p>
                <p className="text-on-surface-variant text-body-sm mt-1">
                  Cuando un feedback 👎 sea corregido, aparecerá aquí.
                </p>
              </div>
            ) : (
              goldEntries.map((entry) => (
                <div key={entry.id} className="card-charcoal p-5 border border-border-muted/40 hover:border-primary-royal/30 transition-all">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 space-y-3">
                      <div className="flex items-center gap-2">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-label-caps ${
                          entry.isActive
                            ? "bg-green-900/30 text-green-400 border border-green-500/30"
                            : "bg-surface-container-high/50 text-on-surface-variant border border-border-muted"
                        }`}>
                          {entry.isActive ? "✅ Activo" : "⏸ Inactivo"}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-primary-royal/10 text-primary-royal text-[10px] font-label-caps">
                          {entry.category ?? "general"}
                        </span>
                        <span className="text-[10px] text-on-surface-variant">
                          Usada {entry.hitCount} veces
                        </span>
                      </div>
                      <div>
                        <p className="font-label-caps text-[10px] text-on-surface-variant mb-1">📝 Consulta Original</p>
                        <p className="text-body-sm text-on-surface bg-background-carbon/50 p-3 rounded-lg border border-border-muted/30">{entry.query}</p>
                      </div>
                      <div>
                        <p className="font-label-caps text-[10px] text-on-surface-variant mb-1">✅ Respuesta Verificada</p>
                        <p className="text-body-sm text-on-surface-variant bg-green-950/20 p-3 rounded-lg border border-green-500/20">{entry.response}</p>
                      </div>
                    </div>
                    <div className="flex gap-2 flex-shrink-0">
                      <button
                        onClick={() => toggleGoldActive(entry)}
                        className={`px-2.5 py-1.5 rounded-lg text-xs font-label-caps transition-all ${
                          entry.isActive
                            ? "bg-surface-container-high/50 text-on-surface-variant hover:bg-red-900/30 hover:text-red-400"
                            : "bg-green-900/30 text-green-400 hover:bg-green-900/50"
                        }`}
                      >
                        {entry.isActive ? "❌ Desactivar" : "✅ Activar"}
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </>
      ) : (
        <>
          {/* Panel de Feedback Negativo (Pendientes) */}
          <div className="grid grid-cols-1 gap-4">
            {feedbackList.length === 0 ? (
              <div className="card-charcoal p-8 text-center">
                <span className="text-4xl mb-4 block">🎉</span>
                <p className="text-on-surface">¡No hay feedback negativo pendiente!</p>
                <p className="text-on-surface-variant text-body-sm mt-1">
                  Todas las respuestas han sido útiles o ya fueron corregidas.
                </p>
              </div>
            ) : (
              feedbackList.map((fb) => (
                <div key={fb.id} className="card-charcoal p-5 border border-border-muted/40 hover:border-red-500/20 transition-all">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 space-y-3">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded bg-red-900/30 text-red-400 text-[10px] font-label-caps border border-red-500/30">
                          👎 Feedback Negativo
                        </span>
                        <span className="text-[10px] text-on-surface-variant">
                          {new Date(fb.createdAt).toLocaleDateString("es-VE", {
                            day: "2-digit", month: "short", year: "numeric"
                          })}
                        </span>
                      </div>
                      <div>
                        <p className="font-label-caps text-[10px] text-on-surface-variant mb-1">💬 Consulta</p>
                        <p className="text-body-sm text-on-surface bg-background-carbon/50 p-3 rounded-lg border border-border-muted/30">{fb.query}</p>
                      </div>
                      <div>
                        <p className="font-label-caps text-[10px] text-on-surface-variant mb-1">🤖 Respuesta de la IA</p>
                        <p className="text-body-sm text-on-surface-variant bg-background-carbon/30 p-3 rounded-lg border border-border-muted/20">{fb.response}</p>
                      </div>

                      {/* Suggested Correction */}
                      {fb.suggestedCorrection && (
                        <div>
                          <p className="font-label-caps text-[10px] text-green-400 mb-1">✏️ Corrección Sugerida por Usuario</p>
                          <p className="text-body-sm text-green-300 bg-green-950/20 p-3 rounded-lg border border-green-500/20">{fb.suggestedCorrection}</p>
                        </div>
                      )}

                      {/* Editor */}
                      {editingId === fb.id && (
                        <div className="space-y-3 mt-2 p-4 bg-surface-container-high/40 rounded-xl border border-primary-royal/30">
                          <div>
                            <p className="font-label-caps text-[10px] text-primary-royal mb-1">🏆 Respuesta Correcta (Verdad Absoluta)</p>
                            <textarea
                              value={editResponse}
                              onChange={(e) => setEditResponse(e.target.value)}
                              className="w-full bg-background-carbon border border-border-muted rounded-lg px-3 py-2 text-on-surface resize-none focus:outline-none focus:border-accent-tech-blue"
                              rows={4}
                              placeholder="Escribe la respuesta que la IA DEBE dar para consultas similares..."
                            />
                          </div>
                          <div className="flex items-center gap-3">
                            <select
                              value={editCategory}
                              onChange={(e) => setEditCategory(e.target.value)}
                              className="bg-background-carbon border border-border-muted rounded-lg px-3 py-2 text-on-surface text-body-sm"
                            >
                              <option value="general">General</option>
                              <option value="legal">Legal</option>
                              <option value="administrativo">Administrativo</option>
                              <option value="gaceta">Gaceta</option>
                              <option value="educacion">Educación</option>
                            </select>
                            <button
                              onClick={() => convertToGold(fb)}
                              disabled={!editResponse || editResponse.length < 3}
                              className="px-4 py-2 rounded-lg bg-primary-royal text-white text-body-sm font-medium hover:bg-primary-royal/80 transition-all disabled:opacity-50"
                            >
                              💾 Guardar como Verdad Absoluta
                            </button>
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="flex gap-2 flex-shrink-0">
                      <button
                        onClick={() => {
                          setEditingId(editingId === fb.id ? null : fb.id)
                          setEditResponse(fb.suggestedCorrection ?? "")
                          setEditCategory("general")
                        }}
                        className={`px-3 py-1.5 rounded-lg text-xs font-label-caps transition-all ${
                          editingId === fb.id
                            ? "bg-primary-royal/20 text-primary-royal border border-primary-royal/30"
                            : "bg-surface-container-high/50 text-on-surface-variant border border-transparent hover:border-primary-royal/50 hover:text-primary-royal"
                        }`}
                      >
                        {editingId === fb.id ? "✕ Cerrar" : "✏️ Corregir"}
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </>
      )}
    </div>
  )
}
