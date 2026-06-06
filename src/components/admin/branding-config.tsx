"use client"

import { useState, useRef } from "react"

interface BrandingConfigProps {
  tenantSlug: string
  initialLogoUrl: string | null
  initialPrimaryColor: string
}

export function BrandingConfig({ tenantSlug, initialLogoUrl, initialPrimaryColor }: BrandingConfigProps) {
  const [logoUrl, setLogoUrl] = useState(initialLogoUrl)
  const [primaryColor, setPrimaryColor] = useState(initialPrimaryColor)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  async function handleLogoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return

    const formData = new FormData()
    formData.append("file", file)

    try {
      const res = await fetch(`/api/v1/tenants/${tenantSlug}/upload`, {
        method: "POST",
        body: formData,
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      setLogoUrl(data.logoUrl)
      setMessage({ type: "success", text: "Logo updated successfully" })
    } catch (err) {
      setMessage({ type: "error", text: err instanceof Error ? err.message : "Upload failed" })
    }
  }

  async function handleSave() {
    setSaving(true)
    setMessage(null)
    try {
      const res = await fetch(`/api/v1/tenants/${tenantSlug}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ primaryColor, logoUrl }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error?.fieldErrors ? Object.values(data.error.fieldErrors).flat().join(", ") : "Save failed")
      setMessage({ type: "success", text: "Configuration applied successfully" })
    } catch (err) {
      setMessage({ type: "error", text: err instanceof Error ? err.message : "Save failed" })
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="card-charcoal p-6 shadow-sm hover:border-accent-tech-blue/50 transition-colors duration-300 relative overflow-hidden group">
      <div className="absolute inset-0 bg-gradient-to-br from-primary-royal/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
      <h3 className="text-headline-md text-on-surface flex items-center gap-2 mb-6">
        <span className="text-primary-royal" aria-hidden="true">🎨</span>
        Tenant Branding
      </h3>
      <div className="space-y-5">
        <div>
          <label className="font-label-caps text-label-caps text-detail-brushed-silver block mb-2">Platform Logo</label>
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-lg border border-border-muted bg-background-carbon flex items-center justify-center overflow-hidden">
              {logoUrl ? (
                <img src={logoUrl} alt="Logo" className="w-full h-full object-contain" />
              ) : (
                <span className="text-on-surface-variant text-3xl" aria-hidden="true">🖼</span>
              )}
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/svg+xml"
              onChange={handleLogoUpload}
              className="hidden"
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              className="px-4 py-2 bg-transparent border border-detail-brushed-silver text-detail-brushed-silver rounded hover:bg-surface-container-high transition-colors font-label-caps text-label-caps"
            >
              Upload New
            </button>
          </div>
        </div>
        <div>
          <label className="font-label-caps text-label-caps text-detail-brushed-silver block mb-2">Primary Accent Color</label>
          <div className="flex items-center gap-3">
            <input
              type="color"
              value={primaryColor}
              onChange={(e) => setPrimaryColor(e.target.value)}
              className="w-10 h-10 rounded border border-border-muted bg-background-carbon cursor-pointer"
            />
            <input
              type="text"
              value={primaryColor}
              onChange={(e) => setPrimaryColor(e.target.value)}
              className="bg-background-carbon border border-border-muted rounded px-3 py-2 font-label-caps text-label-caps text-on-surface w-full focus:outline-none focus:border-accent-tech-blue focus:ring-1 focus:ring-accent-tech-blue"
            />
          </div>
        </div>
        {message && (
          <p className={`text-body-sm ${message.type === "success" ? "text-green-400" : "text-error"}`}>
            {message.text}
          </p>
        )}
        <button
          onClick={handleSave}
          disabled={saving}
          className="w-full py-3 mt-2 text-white font-label-caps text-label-caps rounded flex justify-center items-center gap-2 transition-colors disabled:opacity-50"
          style={{
            background: "linear-gradient(180deg, #7E22CE 0%, #6800b4 100%)",
            boxShadow: "inset 0 1px 0 rgba(255,255,255,0.2)",
          }}
        >
          <span aria-hidden="true">💾</span>
          {saving ? "Saving..." : "Apply Configuration"}
        </button>
      </div>
    </div>
  )
}
