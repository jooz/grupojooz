"use client"

import { useState, useRef } from "react"

export function KnowledgeDropzone() {
  const [uploading, setUploading] = useState(false)
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null)
  const [dragging, setDragging] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  async function handleFile(file: File) {
    const text = await file.text()
    const title = file.name.replace(/\.[^/.]+$/, "")
    const source = file.name

    setUploading(true)
    setMessage(null)

    try {
      const res = await fetch("/api/v1/documents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          content: text,
          source,
          category: "knowledge_base",
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error?.fieldErrors ? Object.values(data.error.fieldErrors).flat().join(", ") : "Upload failed")
      setMessage({ type: "success", text: `"${title}" indexed successfully` })
    } catch (err) {
      setMessage({ type: "error", text: err instanceof Error ? err.message : "Upload failed" })
    } finally {
      setUploading(false)
    }
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault()
    setDragging(false)
    const file = e.dataTransfer.files[0]
    if (file) handleFile(file)
  }

  function handleClick() {
    fileInputRef.current?.click()
  }

  function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (file) handleFile(file)
  }

  return (
    <div className="card-charcoal p-6 shadow-sm flex-1 flex flex-col hover:border-accent-tech-blue/50 transition-colors duration-300">
      <h3 className="text-headline-md text-on-surface flex items-center gap-2 mb-4">
        <span className="text-accent-tech-blue" aria-hidden="true">📄</span>
        Knowledge Base Ingestion
      </h3>
      <p className="text-body-sm text-on-surface-variant mb-6">Upload PDFs, Gacetas, or text documents to train the RAG model.</p>
      <div
        onDrop={handleDrop}
        onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
        onDragLeave={() => setDragging(false)}
        onClick={handleClick}
        className={`flex-1 border-2 border-dashed rounded-xl flex flex-col items-center justify-center p-8 transition-all cursor-pointer group ${
          dragging ? "border-accent-tech-blue bg-surface-container" : "border-border-muted bg-surface-container/50 hover:border-accent-tech-blue/80 hover:bg-surface-container"
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".txt,.pdf,.docx,.md"
          onChange={handleFileSelect}
          className="hidden"
        />
        <div className={`w-16 h-16 rounded-full bg-surface-charcoal border border-border-muted flex items-center justify-center mb-4 transition-shadow ${
          dragging ? "shadow-[0_0_15px_rgba(59,130,246,0.3)]" : "group-hover:shadow-[0_0_15px_rgba(59,130,246,0.3)]"
        }`}>
          <span className={`text-4xl transition-colors ${dragging ? "text-accent-tech-blue" : "text-detail-brushed-silver group-hover:text-accent-tech-blue"}`} aria-hidden="true">☁</span>
        </div>
        <p className="text-headline-md text-on-surface text-center mb-2">
          {uploading ? "Indexing..." : "Drag & Drop Files Here"}
        </p>
        <p className="text-body-sm text-detail-brushed-silver text-center">or click to browse local files</p>
        <div className="mt-6 flex gap-2">
          <span className="px-2 py-1 bg-background-carbon border border-border-muted rounded font-label-caps text-[10px] text-on-surface-variant">.PDF</span>
          <span className="px-2 py-1 bg-background-carbon border border-border-muted rounded font-label-caps text-[10px] text-on-surface-variant">.TXT</span>
          <span className="px-2 py-1 bg-background-carbon border border-border-muted rounded font-label-caps text-[10px] text-on-surface-variant">.DOCX</span>
        </div>
        {uploading && (
          <div className="mt-4 w-full max-w-xs">
            <div className="h-1 bg-surface-container-highest rounded-full overflow-hidden">
              <div className="h-full bg-gradient-to-r from-primary-royal to-accent-tech-blue rounded-full animate-pulse" style={{ width: "60%" }} />
            </div>
          </div>
        )}
      </div>
      {message && (
        <p className={`mt-4 text-body-sm ${message.type === "success" ? "text-green-400" : "text-error"}`}>
          {message.text}
        </p>
      )}
    </div>
  )
}
