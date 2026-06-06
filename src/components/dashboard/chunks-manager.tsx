"use client"

import { useState, useEffect, useCallback } from "react"
import { Dialog } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Textarea } from "@/components/ui/textarea"
import { toast } from "sonner"

interface Chunk {
  id: string
  chunkIndex: number
  content: string
  document: {
    id: string
    title: string
    source: string | null
    category: string | null
  }
}

interface Document {
  id: string
  title: string
  source: string | null
  category: string | null
  _count?: { chunks: number }
}

export function ChunksManager({ domain }: { domain: string }) {
  const [documents, setDocuments] = useState<Document[]>([])
  const [selectedDoc, setSelectedDoc] = useState<string | null>(null)
  const [chunks, setChunks] = useState<Chunk[]>([])
  const [loading, setLoading] = useState(true)
  const [editingChunk, setEditingChunk] = useState<Chunk | null>(null)
  const [editContent, setEditContent] = useState("")
  const [saving, setSaving] = useState(false)

  // Cargar documentos
  const loadDocuments = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch("/api/v1/documents")
      const data = await res.json()
      setDocuments(data.documents ?? [])

      // Obtener conteo de chunks por documento
      if (data.documents?.length > 0) {
        const docsWithCounts = await Promise.all(
          data.documents.map(async (doc: Document) => {
            const chunkRes = await fetch(`/api/v1/chunks?documentId=${doc.id}&limit=1`)
            const chunkData = await chunkRes.json()
            return { ...doc, _count: { chunks: chunkData.total ?? 0 } }
          })
        )
        setDocuments(docsWithCounts)
      }
    } catch (err) {
      console.error("Error loading documents:", err)
    } finally {
      setLoading(false)
    }
  }, [])

  // Cargar chunks de un documento
  const loadChunks = useCallback(async (docId: string) => {
    setSelectedDoc(docId)
    setLoading(true)
    try {
      const res = await fetch(`/api/v1/chunks?documentId=${docId}&limit=100`)
      const data = await res.json()
      setChunks(data.chunks ?? [])
    } catch (err) {
      console.error("Error loading chunks:", err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadDocuments()
  }, [loadDocuments])

  // Guardar edición de chunk
  const saveChunk = async () => {
    if (!editingChunk) return
    setSaving(true)
    try {
      const res = await fetch(`/api/v1/chunks/${editingChunk.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: editContent }),
      })

      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.error ?? "Error al guardar")
      }

      toast.success("Fragmento actualizado correctamente")
      setEditingChunk(null)

      // Recargar chunks
      if (selectedDoc) loadChunks(selectedDoc)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al guardar")
    } finally {
      setSaving(false)
    }
  }

  // Re-indexar documento
  const reindexDocument = async (docId: string) => {
    if (!confirm("¿Re-indexar este documento? Esto regenerará todos los fragmentos.")) return

    try {
      const res = await fetch("/api/v1/chunks", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ documentId: docId }),
      })

      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.error ?? "Error al re-indexar")
      }

      toast.success("Documento re-indexado exitosamente")
      if (selectedDoc === docId) loadChunks(docId)
      loadDocuments()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al re-indexar")
    }
  }

  return (
    <div className="h-full flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-display-lg font-bold text-on-surface tracking-tight">Gestión de Fragmentos</h1>
          <p className="text-body-lg text-detail-brushed-silver mt-1">
            Administra y corrige los fragmentos (chunks) indexados por el motor RAG
          </p>
        </div>
        <Button
          onClick={loadDocuments}
          variant="outline"
          className="border-border-muted text-on-surface-variant"
        >
          ↻ Recargar
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 flex-1 min-h-0">
        {/* Panel izquierdo: lista de documentos */}
        <div className="card-charcoal border border-border-muted rounded-xl overflow-hidden flex flex-col">
          <div className="px-4 py-3 border-b border-border-muted bg-surface-container-lowest/50">
            <h2 className="font-label-caps text-detail-brushed-silver text-xs tracking-wider">
              DOCUMENTOS ({documents.length})
            </h2>
          </div>
          <div className="flex-1 overflow-y-auto p-2 space-y-1">
            {loading && !selectedDoc ? (
              <div className="text-center text-on-surface-variant text-body-sm py-8">Cargando...</div>
            ) : documents.length === 0 ? (
              <div className="text-center text-on-surface-variant text-body-sm py-8">
                No hay documentos indexados
              </div>
            ) : (
              documents.map((doc) => (
                <button
                  key={doc.id}
                  onClick={() => loadChunks(doc.id)}
                  className={`w-full text-left px-3 py-2.5 rounded-lg transition-colors ${
                    selectedDoc === doc.id
                      ? "bg-primary-royal/10 border border-primary-royal/30"
                      : "hover:bg-surface-charcoal border border-transparent"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`text-body-sm font-medium truncate flex-1 ${
                        selectedDoc === doc.id ? "text-primary-royal" : "text-on-surface"
                      }`}
                    >
                      {doc.title}
                    </span>
                    <Badge
                      variant="outline"
                      className="ml-2 text-[10px] bg-surface-charcoal text-on-surface-variant border-border-muted"
                    >
                      {doc._count?.chunks ?? 0}
                    </Badge>
                  </div>
                  {doc.category && (
                    <span className="text-[10px] text-on-surface-variant/60 mt-0.5 block">{doc.category}</span>
                  )}
                </button>
              ))
            )}
          </div>
        </div>

        {/* Panel derecho: lista de chunks */}
        <div className="lg:col-span-2 card-charcoal border border-border-muted rounded-xl overflow-hidden flex flex-col">
          <div className="px-4 py-3 border-b border-border-muted bg-surface-container-lowest/50 flex items-center justify-between">
            <h2 className="font-label-caps text-detail-brushed-silver text-xs tracking-wider">
              {selectedDoc
                ? `FRAGMENTOS (${chunks.length})`
                : "SELECCIONA UN DOCUMENTO"}
            </h2>
            {selectedDoc && (
              <button
                onClick={() => reindexDocument(selectedDoc)}
                className="text-xs px-3 py-1 rounded border border-border-muted text-on-surface-variant hover:text-accent-tech-blue hover:border-accent-tech-blue/50 transition-colors"
              >
                ↻ Re-indexar
              </button>
            )}
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {!selectedDoc ? (
              <div className="text-center text-on-surface-variant text-body-sm py-12">
                Selecciona un documento del panel izquierdo para ver sus fragmentos
              </div>
            ) : loading ? (
              <div className="text-center text-on-surface-variant text-body-sm py-8">Cargando fragmentos...</div>
            ) : chunks.length === 0 ? (
              <div className="text-center text-on-surface-variant text-body-sm py-8">
                Este documento no tiene fragmentos indexados
              </div>
            ) : (
              chunks.map((chunk) => (
                <div
                  key={chunk.id}
                  className="bg-background-carbon border border-border-muted rounded-lg p-4 hover:border-accent-tech-blue/30 transition-colors group"
                >
                  <div className="flex items-center justify-between mb-2">
                    <Badge
                      variant="outline"
                      className="text-[10px] bg-primary-royal/10 text-primary-royal border-primary-royal/30"
                    >
                      #{chunk.chunkIndex + 1}
                    </Badge>
                    <button
                      onClick={() => {
                        setEditingChunk(chunk)
                        setEditContent(chunk.content)
                      }}
                      className="text-[10px] text-on-surface-variant opacity-0 group-hover:opacity-100 hover:text-accent-tech-blue transition-all px-2 py-1 rounded border border-transparent hover:border-accent-tech-blue/30"
                    >
                      ✏️ Editar
                    </button>
                  </div>
                  <p className="text-body-sm text-on-surface-variant leading-relaxed line-clamp-4 whitespace-pre-wrap">
                    {chunk.content}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Modal de edición */}
      {editingChunk && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="bg-surface-container-high border border-border-muted rounded-xl w-full max-w-2xl mx-4 max-h-[80vh] flex flex-col shadow-2xl">
            <div className="px-6 py-4 border-b border-border-muted flex items-center justify-between">
              <div>
                <h3 className="text-headline-md text-on-surface">Editar Fragmento</h3>
                <p className="text-body-sm text-on-surface-variant">
                  #{editingChunk.chunkIndex + 1} · {editingChunk.document.title}
                </p>
              </div>
              <button
                onClick={() => setEditingChunk(null)}
                className="text-on-surface-variant hover:text-on-surface text-xl"
              >
                ✕
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6">
              <label className="font-label-caps text-detail-brushed-silver text-xs tracking-wider mb-2 block">
                CONTENIDO DEL FRAGMENTO
              </label>
              <Textarea
                value={editContent}
                onChange={(e) => setEditContent(e.target.value)}
                className="w-full bg-background-carbon border border-border-muted rounded-lg p-4 text-body-sm text-on-surface resize-y min-h-[200px] focus:outline-none focus:border-accent-tech-blue"
                placeholder="Editar contenido del fragmento..."
              />
            </div>

            <div className="px-6 py-4 border-t border-border-muted flex items-center justify-end gap-3">
              <button
                onClick={() => setEditingChunk(null)}
                className="px-4 py-2 rounded-lg border border-border-muted text-on-surface-variant hover:text-on-surface transition-colors"
              >
                Cancelar
              </button>
              <button
                onClick={saveChunk}
                disabled={saving || !editContent.trim()}
                className="px-6 py-2 rounded-lg bg-primary-royal text-white hover:brightness-110 transition-all font-medium disabled:opacity-50"
              >
                {saving ? "Guardando..." : "Guardar Cambios"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
