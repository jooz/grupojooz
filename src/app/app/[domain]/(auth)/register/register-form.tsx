"use client"

import { useState } from "react"
import { signIn } from "next-auth/react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { toast } from "sonner"
import { ArrowRight, ArrowLeft, Building, User, KeyRound, CheckCircle2 } from "lucide-react"

const PASSWORD_REQUIREMENTS = [
  { label: "Mínimo 8 caracteres", test: (s: string) => s.length >= 8 },
  { label: "Una mayúscula", test: (s: string) => /[A-Z]/.test(s) },
  { label: "Un número", test: (s: string) => /\d/.test(s) },
]

function strengthPercent(password: string) {
  const pass = PASSWORD_REQUIREMENTS.filter((r) => r.test(password)).length
  return (pass / PASSWORD_REQUIREMENTS.length) * 100
}

function strengthColor(percent: number) {
  if (percent < 40) return "bg-red-500"
  if (percent < 80) return "bg-yellow-500"
  return "bg-green-500"
}

export function RegisterForm({ domain }: { domain: string }) {
  const router = useRouter()
  const [step, setStep] = useState(1)
  const [loading, setLoading] = useState(false)
  const [form, setForm] = useState({
    institutionName: "",
    institutionSlug: "",
    name: "",
    email: "",
    password: "",
  })

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    const res = await fetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    })
    if (!res.ok) {
      const err = await res.json()
      toast.error(err.error ?? "Error al registrar")
      setLoading(false)
      return
    }
    toast.success("Institución registrada exitosamente")
    const result = await signIn("credentials", {
      email: form.email.toLowerCase(),
      password: form.password,
      redirect: false,
    })
    if (result?.error) {
      toast.error("Error al iniciar sesión automáticamente")
      setLoading(false)
      return
    }
    router.push(`/app/${domain}/dashboard`)
    router.refresh()
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background-carbon px-4 py-12">
      <div className="w-full max-w-lg space-y-8">
        <div className="text-center">
          <div className="w-16 h-16 rounded-2xl bg-primary-royal/20 border border-primary-royal/30 flex items-center justify-center mx-auto mb-4">
            <span className="text-3xl">🚀</span>
          </div>
          <h1 className="text-display-lg font-bold text-on-surface">Registrar Institución</h1>
          <p className="text-body-md text-outline mt-2">
            Paso {step} de 2 — {step === 1 ? "Datos de la institución" : "Administrador"}
          </p>
        </div>

        <form onSubmit={handleRegister} className="card-charcoal p-8 space-y-6">
          {step === 1 && (
            <>
              <div className="space-y-2">
                <Label htmlFor="institutionName">Nombre de la institución</Label>
                <div className="relative">
                  <Building className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-outline" />
                  <Input
                    id="institutionName"
                    value={form.institutionName}
                    onChange={(e) => setForm({ ...form, institutionName: e.target.value })}
                    placeholder="Ej: Alcaldía de Caracas"
                    className="pl-9"
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="institutionSlug">Identificador único (slug)</Label>
                <Input
                  id="institutionSlug"
                  value={form.institutionSlug}
                  onChange={(e) => setForm({ ...form, institutionSlug: e.target.value.toLowerCase().replace(/\s+/g, "-") })}
                  placeholder="alcaldia-caracas"
                  required
                />
                <p className="text-xs text-outline">Usado para la URL de tu institución: /app/{form.institutionSlug || "slug"}</p>
              </div>

              <Button type="button" className="w-full" onClick={() => setStep(2)}>
                <ArrowRight className="w-4 h-4 mr-2" />
                Siguiente
              </Button>
            </>
          )}

          {step === 2 && (
            <>
              <div className="space-y-2">
                <Label htmlFor="name">Nombre del administrador</Label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-outline" />
                  <Input
                    id="name"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Juan Pérez"
                    className="pl-9"
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="email">Correo electrónico</Label>
                <Input
                  id="email"
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="admin@institucion.gob.ve"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="password">Contraseña</Label>
                <div className="relative">
                  <KeyRound className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-outline" />
                  <Input
                    id="password"
                    type="password"
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    placeholder="Mínimo 8 caracteres"
                    className="pl-9"
                    required
                    minLength={8}
                  />
                </div>
                <div className="mt-2 space-y-1">
                  <div className="w-full h-1.5 rounded-full bg-surface-container-highest overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${strengthColor(strengthPercent(form.password))}`}
                      style={{ width: `${strengthPercent(form.password)}%` }}
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {PASSWORD_REQUIREMENTS.map((req) => (
                      <div key={req.label} className="flex items-center gap-1">
                        <div
                          className={`w-1.5 h-1.5 rounded-full ${req.test(form.password) ? "bg-green-500" : "bg-surface-container-highest"}`}
                        />
                        <span className={`text-[10px] ${req.test(form.password) ? "text-green-400" : "text-outline"}`}>
                          {req.label}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex gap-3">
                <Button type="button" variant="outline" className="flex-1" onClick={() => setStep(1)}>
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  Atrás
                </Button>
                <Button type="submit" className="flex-1" disabled={loading}>
                  {loading ? (
                    <span className="flex items-center gap-2">
                      <span className="w-4 h-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                      Registrando...
                    </span>
                  ) : (
                    <span className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4" />
                      Completar Registro
                    </span>
                  )}
                </Button>
              </div>
            </>
          )}
        </form>
      </div>
    </div>
  )
}
