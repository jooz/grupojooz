import Link from "next/link"

export default function LandingPage() {
  return (
    <div className="min-h-screen flex flex-col relative overflow-x-hidden bg-background-carbon text-on-surface">
      <div className="absolute inset-0 z-0 pointer-events-none cinematic-glow h-[800px]" />

      <header className="bg-surface-container-lowest border-b border-outline-variant/30 backdrop-blur-md w-full sticky top-0 z-50">
        <div className="flex justify-between items-center h-16 px-gutter max-w-[1440px] mx-auto w-full">
          <div className="flex items-center gap-3">
            <img
              alt="Grupo Jooz Logo"
              className="h-8 w-auto"
              src="https://lh3.googleusercontent.com/aida-public/AB6AXuCKS0fR-PnYwuSQhjEAyOYwD-UbYrgubqLf7jEpNurKSBZXarRtiFc7fuKnEZ13gMNMN3BH25v7lXwqAjnFmj1A1PCvDn8XlleEdHvl7MEgkqQkxWBZ6OPSiSOqfoo6VFiyyEjLs8pFBc3zkL32UZoEK6dIKlwIXCpqclQtHBypX9jZOTTPd24Uuh4iBq5Oqmr2b89d14ebOAbJD_bDRNDBpLUceTh1UBpt1vD2nHSwMyt010HMYkAE2R5JMhajStuDu7m0yiOV_7g"
            />
            <span className="font-bold text-headline-md text-detail-brushed-silver tracking-tight">Grupo Jooz</span>
          </div>
          <nav className="hidden md:flex items-center gap-6">
            <a className="text-primary font-semibold border-b-2 border-primary-royal pb-1 px-2" href="#">Platform</a>
            <a className="text-on-surface-variant font-medium hover:text-on-surface px-2 py-1 transition-colors" href="#">Solutions</a>
            <a className="text-on-surface-variant font-medium hover:text-on-surface px-2 py-1 transition-colors" href="#">Resources</a>
            <a className="text-on-surface-variant font-medium hover:text-on-surface px-2 py-1 transition-colors" href="#">Pricing</a>
          </nav>
          <div className="flex items-center gap-4">
            <Link href="/login" className="text-on-surface-variant hover:text-on-surface transition-colors text-body-sm font-medium">
              Iniciar Sesión
            </Link>
            <Link
              href="/login"
              className="btn-primary-metallic text-white font-label-caps text-label-caps px-6 py-2.5 rounded-xl border border-primary-royal/50"
            >
              Solicitar Demo
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-grow z-10 relative">
        <section className="w-full pt-24 pb-margin-lg px-gutter flex flex-col items-center text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-border-muted bg-surface-charcoal/50 text-detail-brushed-silver font-label-caps text-label-caps mb-8">
            <span className="w-2 h-2 rounded-full bg-accent-tech-blue shadow-[0_0_8px_rgba(59,130,246,0.8)]" />
            Sistemas Administrativos Avanzados
          </div>
          <h1 className="text-display-lg md:text-[64px] leading-tight max-w-4xl tracking-tight mb-6 text-on-surface font-bold">
            Soluciones SaaS para el <br />
            <span className="bg-gradient-to-r from-detail-brushed-silver via-white to-primary-container bg-clip-text text-transparent">
              Futuro Institucional
            </span>
          </h1>
          <p className="text-body-lg text-on-surface-variant max-w-2xl mb-10">
            Plataforma de infraestructura segura, escalable y con grado de autoridad. Despliega ecosistemas de gestión robustos con tecnología de vanguardia y control total.
          </p>
          <div className="flex flex-col sm:flex-row items-center gap-4">
            <Link
              href="/login"
              className="btn-primary-metallic text-white text-body-md font-medium px-8 py-3 rounded-xl border border-primary-royal/50 flex items-center gap-2"
            >
              Iniciar Despliegue
              <span className="text-xl">→</span>
            </Link>
            <Link
              href="#modules"
              className="bg-transparent text-detail-brushed-silver text-body-md font-medium px-8 py-3 rounded-xl border border-border-muted hover:border-detail-brushed-silver hover:bg-surface-charcoal/30 transition-all"
            >
              Explorar Módulos
            </Link>
          </div>
        </section>

        <section id="modules" className="max-w-[1280px] mx-auto px-gutter py-margin-lg">
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-bento-gap auto-rows-[240px]">
            {modules.map((mod, i) => (
              <div
                key={mod.title}
                className={`${mod.span} bg-surface-charcoal border border-border-muted rounded-xl p-margin-md relative overflow-hidden group hover:${mod.hoverBorder} transition-colors duration-300`}
              >
                {mod.glow && (
                  <div className="absolute top-0 right-0 w-32 h-32 bg-ai-glow/10 rounded-full blur-2xl -translate-y-1/2 translate-x-1/2" />
                )}
                <div className="relative z-10 h-full flex flex-col justify-between">
                  <div className={`w-12 h-12 rounded-lg bg-surface-container-high border border-outline-variant flex items-center justify-center ${mod.iconColor} mb-4`}>
                    <span className="text-[28px]">{mod.icon}</span>
                  </div>
                  <div>
                    <h3 className="text-headline-md text-on-surface mb-2">{mod.title}</h3>
                    <p className="text-body-sm text-on-surface-variant">{mod.description}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>

      <footer className="bg-surface-container-lowest border-t border-outline-variant/30 w-full py-12 px-margin-lg mt-auto z-10 relative">
        <div className="max-w-[1440px] mx-auto flex flex-col md:flex-row justify-between items-center gap-margin-sm">
          <div className="flex items-center gap-2">
            <span className="font-bold text-headline-md text-on-surface">Grupo Jooz</span>
            <span className="text-detail-brushed-silver text-body-sm ml-2">
              © 2026 Grupo Jooz. Advanced Administrative Systems.
            </span>
          </div>
          <nav className="flex flex-wrap items-center justify-center gap-6">
            <a className="text-on-surface-variant hover:text-detail-brushed-silver text-body-sm transition-opacity" href="#">Legal Compliance</a>
            <a className="text-on-surface-variant hover:text-detail-brushed-silver text-body-sm transition-opacity" href="#">Data Privacy</a>
            <a className="text-on-surface-variant hover:text-detail-brushed-silver text-body-sm transition-opacity" href="#">API Documentation</a>
            <a className="text-on-surface-variant hover:text-detail-brushed-silver text-body-sm transition-opacity" href="#">Security Whitepaper</a>
          </nav>
        </div>
      </footer>
    </div>
  )
}

const modules = [
  {
    icon: "☁️",
    title: "Arquitectura Híbrida",
    description: "Despliegue flexible on-premise o cloud. Diseñado para entornos de alta seguridad y normativas estrictas de soberanía de datos.",
    span: "col-span-1 md:col-span-2 lg:col-span-2",
    hoverBorder: "border-accent-tech-blue/40",
    iconColor: "text-accent-tech-blue",
  },
  {
    icon: "🧠",
    title: "Motor RAG Legal",
    description: "Inteligencia artificial aplicada a la jurisprudencia y normativa institucional.",
    span: "col-span-1",
    hoverBorder: "border-primary-royal/40",
    iconColor: "text-primary-container",
    glow: true,
  },
  {
    icon: "🎨",
    title: "Marca Blanca",
    description: "Motor de personalización profundo. Inyecta heráldica y paletas de colores corporativas al instante.",
    span: "col-span-1",
    hoverBorder: "border-detail-brushed-silver/40",
    iconColor: "text-detail-brushed-silver",
  },
  {
    icon: "✉️",
    title: "Mensajería Institucional Encriptada",
    description: "Canales de comunicación oficiales auditables y protegidos. Asegura la trazabilidad de la información crítica entre departamentos.",
    span: "col-span-1 md:col-span-3 lg:col-span-4",
    hoverBorder: "border-accent-tech-blue/40",
    iconColor: "text-accent-tech-blue",
    wide: true,
  },
]
