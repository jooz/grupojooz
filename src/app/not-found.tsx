import Link from "next/link"

export default function NotFound() {
  return (
    <div className="min-h-screen bg-surface flex items-center justify-center">
      <div className="text-center max-w-md">
        <div className="w-16 h-16 mx-auto mb-6 rounded-2xl bg-outline/10 flex items-center justify-center">
          <span className="text-3xl">🔍</span>
        </div>
        <h1 className="text-headline-md text-neutral mb-2">Página no encontrada</h1>
        <p className="text-body-md text-neutral-variant mb-8">
          La página que buscas no existe o ha sido movida.
        </p>
        <Link href="/" className="btn-primary">
          Volver al inicio
        </Link>
      </div>
    </div>
  )
}
