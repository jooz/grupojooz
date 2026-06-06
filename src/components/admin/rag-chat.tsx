"use client"

import { useState, useRef, useEffect } from "react"

interface Source {
  title: string
  content: string
  relevance: number
}

interface Message {
  id: string
  role: "user" | "assistant"
  content: string
  sources?: Source[]
  isStreaming?: boolean
}

const EXAMPLE_PROMPTS = [
  { label: "Extraer normativa ambiental", query: "¿Cuáles son las sanciones por incumplimiento ambiental?" },
  { label: "Resumir documentos", query: "Resume los puntos clave de la última gaceta publicada" },
  { label: "Búsqueda legal", query: "Busca resoluciones sobre contratación pública en 2025" },
]

export function RAGChat({ tenantSlug }: { tenantSlug: string }) {
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState("")
  const [streaming, setStreaming] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [feedbackState, setFeedbackState] = useState<Record<string, "positive" | "negative" | null>>({})
  const endRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages])

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      const form = e.currentTarget.form
      if (form) form.requestSubmit()
    }
    if (e.key === "ArrowUp" && input === "" && messages.length > 0) {
      const lastUser = [...messages].reverse().find((m) => m.role === "user")
      if (lastUser) setInput(lastUser.content)
    }
  }

  function adjustHeight() {
    const ta = textareaRef.current
    if (ta) {
      ta.style.height = "auto"
      ta.style.height = `${Math.min(ta.scrollHeight, 200)}px`
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!input.trim() || streaming) return

    const userMsg: Message = { id: crypto.randomUUID(), role: "user", content: input.trim() }
    setMessages((prev) => [...prev, userMsg])
    setInput("")
    setStreaming(true)
    setError(null)
    if (textareaRef.current) textareaRef.current.style.height = "auto"

    const assistantId = crypto.randomUUID()
    setMessages((prev) => [
      ...prev,
      { id: assistantId, role: "assistant", content: "", isStreaming: true },
    ])

    try {
      const response = await fetch("/api/v1/rag/query", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: userMsg.content, slug: tenantSlug }),
      })

      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.error ?? "Query failed")
      }

      const data = await response.json()
      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantId
            ? { ...m, content: data.answer ?? "", sources: data.sources ?? [], isStreaming: false }
            : m
        )
      )
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : "Query failed"
      setError(errMsg)
      setMessages((prev) => prev.filter((m) => m.id !== assistantId))
    } finally {
      setStreaming(false)
    }
  }

  // === FEEDBACK ===
  async function sendFeedback(
    messageId: string,
    query: string,
    response: string,
    rating: 1 | -1,
    sources?: Source[]
  ) {
    if (feedbackState[messageId]) return // Ya votó

    try {
      const res = await fetch("/api/v1/rag/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query,
          response,
          rating,
          messageId,
          sources: sources ?? [],
        }),
      })

      if (res.ok) {
        setFeedbackState((prev) => ({ ...prev, [messageId]: rating === 1 ? "positive" : "negative" }))
      }
    } catch {
      // Silencio — el feedback no debe bloquear la UX
    }
  }

  return (
    <div className="card-charcoal shadow-sm flex flex-col h-full overflow-hidden relative">
      <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-detail-brushed-silver/20 to-transparent" />

      <div className="px-6 py-4 border-b border-border-muted bg-surface-container-lowest/50 flex justify-between items-center">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded bg-primary-royal/20 border border-primary-royal/50 flex items-center justify-center">
            <span className="text-primary-royal text-lg">🧠</span>
          </div>
          <div>
            <h3 className="text-headline-md text-[18px] text-on-surface">Legal AI Assistant</h3>
            <p className="font-label-caps text-[10px] text-accent-tech-blue">Motor RAG · Búsqueda Vectorial</p>
          </div>
        </div>
        <button className="text-on-surface-variant hover:text-on-surface" aria-label="Menu">⋮</button>
      </div>

      <div className="flex-1 overflow-y-auto p-6 space-y-8 bg-background-carbon/30" style={{ minHeight: "400px" }}>
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full min-h-[300px] text-center space-y-6">
            <div className="w-16 h-16 rounded-2xl bg-primary-royal/10 border border-primary-royal/30 flex items-center justify-center">
              <span className="text-3xl">🔍</span>
            </div>
            <div>
              <h3 className="text-headline-md text-on-surface mb-2">Asistente Legal IA</h3>
              <p className="text-body-sm text-on-surface-variant max-w-md">
                Consulta gacetas oficiales, normas ambientales, contratos públicos y más. El motor RAG analiza tus documentos para respuestas precisas con citación de fuentes.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 max-w-2xl w-full">
              {EXAMPLE_PROMPTS.map((p) => (
                <button
                  key={p.label}
                  onClick={() => setInput(p.query)}
                  className="flex flex-col items-start gap-1 p-4 rounded-xl border border-border-muted bg-surface-charcoal/50 hover:border-accent-tech-blue/50 hover:bg-surface-charcoal transition-all text-left group"
                >
                  <span className="text-xs px-2 py-0.5 rounded bg-primary-royal/10 text-primary-royal font-label-caps">Sugerencia</span>
                  <span className="text-body-sm text-on-surface group-hover:text-primary-royal transition-colors">{p.label}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((msg) => (
          <div key={msg.id}>
            {msg.role === "user" ? (
              <div className="flex gap-4 max-w-[85%] ml-auto justify-end">
                <div className="bg-background-carbon border border-border-muted rounded-2xl rounded-tr-sm px-5 py-3 shadow-sm">
                  <p className="text-body-md text-on-surface whitespace-pre-wrap">{msg.content}</p>
                </div>
                <div className="w-8 h-8 rounded-full bg-surface-container-high border border-border-muted flex-shrink-0 flex items-center justify-center">
                  <span className="text-on-surface-variant text-sm">👤</span>
                </div>
              </div>
            ) : (
              <div className="flex gap-4 max-w-[90%]">
                <div className="w-8 h-8 rounded bg-primary-royal border border-primary-royal flex-shrink-0 flex items-center justify-center shadow-[0_0_10px_rgba(126,34,206,0.5)]">
                  <span className="text-white text-sm">{msg.isStreaming ? "⏳" : "✨"}</span>
                </div>
                <div className="flex-1 space-y-4">
                  <div className="text-on-surface text-body-md leading-relaxed whitespace-pre-wrap">
                    {msg.content}
                    {msg.isStreaming && <span className="inline-block w-2 h-4 ml-1 bg-primary-royal animate-pulse rounded-sm" />}
                  </div>
                  {!msg.isStreaming && msg.sources && msg.sources.length > 0 && (
                    <div className="mt-4 pt-4 border-t border-border-muted">
                      <p className="font-label-caps text-[10px] text-detail-brushed-silver mb-2">📚 Fuentes Citadas</p>
                      <div className="flex flex-wrap gap-2">
                        {msg.sources.map((s, i) => (
                          <div
                            key={i}
                            className="px-3 py-1.5 bg-background-carbon border border-detail-brushed-silver/30 rounded text-xs text-on-surface-variant hover:border-accent-tech-blue/50 cursor-pointer transition-colors flex items-center gap-2"
                            title={s.content}
                          >
                            <span className="font-bold text-detail-brushed-silver">[{i + 1}]</span>
                            {s.title}
                            <span className="text-outline">{Math.round(s.relevance * 100)}%</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  {/* FEEDBACK BUTTONS */}
                  {!msg.isStreaming && (
                    <div className="flex items-center gap-2 mt-2">
                      <button
                        onClick={() => {
                          const userMsg = messages[messages.indexOf(msg) - 1]
                          sendFeedback(msg.id, userMsg?.content ?? "", msg.content, 1, msg.sources)
                        }}
                        disabled={!!feedbackState[msg.id]}
                        className={`px-2.5 py-1 rounded-lg text-xs font-label-caps transition-all ${
                          feedbackState[msg.id] === "positive"
                            ? "bg-green-900/30 text-green-400 border border-green-500/40"
                            : "bg-surface-container-high/30 text-on-surface-variant border border-transparent hover:border-green-500/30 hover:text-green-400"
                        } disabled:opacity-50`}
                        title="Respuesta útil"
                      >
                        👍
                      </button>
                      <button
                        onClick={() => {
                          const userMsg = messages[messages.indexOf(msg) - 1]
                          sendFeedback(msg.id, userMsg?.content ?? "", msg.content, -1, msg.sources)
                        }}
                        disabled={!!feedbackState[msg.id]}
                        className={`px-2.5 py-1 rounded-lg text-xs font-label-caps transition-all ${
                          feedbackState[msg.id] === "negative"
                            ? "bg-red-900/30 text-red-400 border border-red-500/40"
                            : "bg-surface-container-high/30 text-on-surface-variant border border-transparent hover:border-red-500/30 hover:text-red-400"
                        } disabled:opacity-50`}
                        title="Respuesta incorrecta"
                      >
                        👎
                      </button>
                      <span className="text-[10px] text-on-surface-variant ml-1 opacity-60">
                        {feedbackState[msg.id] ? "Votado" : "¿Fue útil?"}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        ))}

        {error && (
          <div className="p-3 bg-error/10 border border-error/30 rounded-lg text-error text-body-sm flex items-center gap-2">
            <span>⚠</span>
            <span>{error}</span>
            <button onClick={() => setError(null)} className="ml-auto text-error/70 hover:text-error">✕</button>
          </div>
        )}
        <div ref={endRef} />
      </div>

      <form onSubmit={handleSubmit} className="p-4 border-t border-border-muted bg-surface-container-lowest">
        <div className="relative">
          <textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => { setInput(e.target.value); adjustHeight() }}
            onKeyDown={handleKeyDown}
            className="w-full bg-background-carbon border border-border-muted rounded-xl pl-4 pr-12 py-3 text-on-surface resize-none focus:outline-none focus:border-accent-tech-blue focus:ring-1 focus:ring-accent-tech-blue placeholder-outline-variant transition-all"
            placeholder="Consultar normativas, extraer datos o resumir documentos..."
            rows={1}
            disabled={streaming}
          />
          <button
            type="submit"
            disabled={streaming || !input.trim()}
            className="absolute right-2 bottom-2 w-8 h-8 flex items-center justify-center rounded-lg transition-all disabled:opacity-50"
            style={{ background: "linear-gradient(180deg, #7E22CE 0%, #6800b4 100%)" }}
          >
            <span className="text-white text-sm">{streaming ? "⏳" : "➤"}</span>
          </button>
        </div>
        <div className="flex justify-between items-center mt-2 px-1">
          <span className="font-label-caps text-[10px] text-outline-variant">🔐 Entorno Seguro y Aislado</span>
          <span className="font-label-caps text-[10px] text-outline-variant">Motor RAG Activo</span>
        </div>
      </form>
    </div>
  )
}