import type { Metadata } from "next"
import { ThemeProvider } from "@/components/providers/theme-provider"
import { Toaster } from "@/components/ui/toaster"
import "./globals.css"

export const metadata: Metadata = {
  title: "Grupo Jooz | Soluciones SaaS | Tecnología | Innovación",
  description:
    "Plataforma SaaS B2G y B2B para la modernización administrativa gubernamental e institucional. Nube Híbrida, Motor RAG, Marca Blanca.",
  keywords: ["SaaS", "B2G", "gobierno", "administración pública", "RAG", "IA"],
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className="dark" suppressHydrationWarning>
      <head>
        <link rel="icon" href="/favicon.ico" />
      </head>
      <body className="antialiased min-h-screen bg-background text-foreground">
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          enableSystem={false}
          disableTransitionOnChange
        >
          {children}
        </ThemeProvider>
        <Toaster position="bottom-right" richColors closeButton />
      </body>
    </html>
  )
}
