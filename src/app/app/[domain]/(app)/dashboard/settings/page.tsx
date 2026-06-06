"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card } from "@/components/ui/card"
import { toast } from "sonner"
import { Save, Shield, Palette } from "lucide-react"

export default function SettingsPage({
  params,
}: {
  params: Promise<{ domain: string }>
}) {
  const [domain, setDomain] = useState("")
  const [primaryColor, setPrimaryColor] = useState("#7e22ce")
  const [saving, setSaving] = useState(false)

  useState(() => {
    params.then((p) => setDomain(p.domain))
  })

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    try {
      const res = await fetch(`/api/v1/tenants/${domain}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ primaryColor }),
      })
      if (res.ok) {
        toast("Configuración guardada")
      } else {
        toast.error("Error al guardar")
      }
    } catch {
      toast.error("Error de conexión")
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="max-w-2xl space-y-8">
      <div>
        <h1 className="text-display-lg font-bold text-on-surface tracking-tight">Configuración</h1>
        <p className="text-body-lg text-detail-brushed-silver mt-1">Personaliza la apariencia de tu institución</p>
      </div>

      <Card className="card-charcoal p-8">
        <form onSubmit={handleSave} className="space-y-6">
          <div className="flex items-center gap-3 mb-6">
            <Palette className="w-5 h-5 text-primary-royal" />
            <h3 className="text-headline-md font-bold text-on-surface">Personalización Visual</h3>
          </div>

          <div className="space-y-2">
            <Label htmlFor="primaryColor">Color Primario</Label>
            <div className="flex gap-3 items-center">
              <Input
                id="primaryColor"
                value={primaryColor}
                onChange={(e) => setPrimaryColor(e.target.value)}
                placeholder="#7e22ce"
                className="font-mono max-w-[200px]"
              />
              <div
                className="w-10 h-10 rounded-lg border border-outline-variant shadow-sm"
                style={{ background: primaryColor }}
              />
            </div>
            <p className="text-xs text-outline">Color principal de la marca institucional</p>
          </div>

          <div className="pt-4 border-t border-outline-variant/20">
            <Button type="submit" disabled={saving}>
              {saving ? (
                <span className="flex items-center gap-2">
                  <span className="w-4 h-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                  Guardando...
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  <Save className="w-4 h-4" />
                  Guardar Cambios
                </span>
              )}
            </Button>
          </div>
        </form>
      </Card>

      <Card className="card-charcoal p-8">
        <div className="flex items-center gap-3 mb-6">
          <Shield className="w-5 h-5 text-accent-tech-blue" />
          <h3 className="text-headline-md font-bold text-on-surface">Seguridad</h3>
        </div>
        <div className="space-y-4">
          <div className="flex items-center justify-between py-3 border-b border-outline-variant/10">
            <div>
              <p className="text-body-md text-on-surface font-medium">Autenticación de Dos Factores</p>
              <p className="text-xs text-outline">Añade una capa extra de seguridad</p>
            </div>
            <span className="text-xs px-2 py-1 rounded bg-surface-container-highest text-outline">Próximamente</span>
          </div>
          <div className="flex items-center justify-between py-3 border-b border-outline-variant/10">
            <div>
              <p className="text-body-md text-on-surface font-medium">Sesiones Activas</p>
              <p className="text-xs text-outline">Gestiona dispositivos conectados</p>
            </div>
            <span className="text-xs px-2 py-1 rounded bg-surface-container-highest text-outline">Próximamente</span>
          </div>
        </div>
      </Card>
    </div>
  )
}
