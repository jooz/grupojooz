"use client"

import { Button } from "@/components/ui/button"

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return (
    <div className="min-h-[400px] flex items-center justify-center">
      <div className="text-center space-y-4">
        <div className="w-16 h-16 rounded-2xl bg-error/10 border border-error/30 flex items-center justify-center mx-auto">
          <span className="text-3xl">⚠</span>
        </div>
        <h2 className="text-headline-lg font-bold text-on-surface">Error en el Dashboard</h2>
        <p className="text-body-md text-outline max-w-md">
          {error.message ?? "Ocurrió un error al cargar el panel de control"}
        </p>
        <Button onClick={reset}>Reintentar</Button>
      </div>
    </div>
  )
}
