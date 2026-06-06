"use client"

import { useState } from "react"
import { signIn } from "next-auth/react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import { toast } from "sonner"
import { Eye, EyeOff, LogIn } from "lucide-react"

export function LoginForm({ domain }: { domain: string }) {
  const router = useRouter()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [remember, setRemember] = useState(false)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    const result = await signIn("credentials", {
      email: email.toLowerCase(),
      password,
      redirect: false,
    })
    if (result?.error) {
      toast.error("Credenciales inválidas")
      setLoading(false)
    } else {
      router.push(`/app/${domain}/dashboard`)
      router.refresh()
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background-carbon px-4">
      <div className="w-full max-w-md space-y-8">
        <div className="text-center">
          <div className="w-16 h-16 rounded-2xl bg-primary-royal/20 border border-primary-royal/30 flex items-center justify-center mx-auto mb-4">
            <span className="text-3xl">⬡</span>
          </div>
          <h1 className="text-display-lg font-bold text-on-surface">Iniciar Sesión</h1>
          <p className="text-body-md text-outline mt-2">Accede al panel de control de tu institución</p>
        </div>

        <form onSubmit={handleSubmit} className="card-charcoal p-8 space-y-6">
          <div className="space-y-2">
            <Label htmlFor="email">Correo electrónico</Label>
            <Input
              id="email"
              type="email"
              placeholder="correo@institucion.gob.ve"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="password">Contraseña</Label>
            <div className="relative">
              <Input
                id="password"
                type={showPassword ? "text" : "password"}
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete="current-password"
                className="pr-10"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-outline hover:text-on-surface"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Checkbox id="remember" checked={remember} onCheckedChange={(v) => setRemember(!!v)} />
            <Label htmlFor="remember" className="text-body-sm text-outline">Recordar sesión</Label>
          </div>

          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? (
              <span className="flex items-center gap-2">
                <span className="w-4 h-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                Verificando...
              </span>
            ) : (
              <span className="flex items-center gap-2">
                <LogIn className="w-4 h-4" />
                Ingresar
              </span>
            )}
          </Button>

          <p className="text-center text-body-sm text-outline">
            ¿No tienes cuenta?{" "}
            <a href={`/app/${domain}/register`} className="text-primary-royal hover:underline">
              Solicitar acceso
            </a>
          </p>
        </form>
      </div>
    </div>
  )
}
