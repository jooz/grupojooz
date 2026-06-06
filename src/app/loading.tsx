export default function Loading() {
  return (
    <div className="min-h-screen bg-surface flex items-center justify-center">
      <div className="flex flex-col items-center gap-4">
        <div className="w-10 h-10 rounded-lg bg-primary-container flex items-center justify-center animate-pulse-glow">
          <span className="text-on-primary-container font-bold">GJ</span>
        </div>
        <p className="text-body-sm text-neutral-variant">Cargando...</p>
      </div>
    </div>
  )
}
