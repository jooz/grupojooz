"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { toast } from "sonner"
import { Search, MoreHorizontal, FileText, Trash2, Upload, Eye } from "lucide-react"

interface Doc {
  id: string
  title: string
  content: string
  source: string | null
  category: string | null
  fileUrl: string | null
  createdAt: string
}

export function DocumentsTable({ initialDocs, total, domain }: { initialDocs: Doc[]; total: number; domain: string }) {
  const [docs, setDocs] = useState(initialDocs)
  const [search, setSearch] = useState("")
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(false)
  const [preview, setPreview] = useState<Doc | null>(null)
  const router = useRouter()

  async function fetchDocs(p: number, s?: string) {
    setLoading(true)
    const q = s ?? search
    const res = await fetch(`/api/v1/documents?page=${p}&limit=20&search=${q}`)
    const data = await res.json()
    setDocs(data.documents)
    setPage(p)
    setLoading(false)
  }

  async function handleDelete(id: string) {
    if (!confirm("¿Eliminar este documento?")) return
    const res = await fetch(`/api/v1/documents/${id}`, { method: "DELETE" })
    if (res.ok) {
      toast("Documento eliminado")
      fetchDocs(page)
    } else {
      toast.error("Error al eliminar")
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <div>
          <h2 className="text-display-lg font-bold text-on-surface tracking-tight">Documentos</h2>
          <p className="text-body-lg text-detail-brushed-silver mt-1">{total} documentos indexados en el motor RAG</p>
        </div>
        <Button>
          <Upload className="w-4 h-4 mr-2" />
          Subir Documento
        </Button>
      </div>

      <div className="card-charcoal p-4 space-y-4">
        <div className="relative max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-outline" />
          <Input
            placeholder="Buscar por título o categoría..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && fetchDocs(1)}
            className="pl-9"
          />
        </div>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Título</TableHead>
              <TableHead>Categoría</TableHead>
              <TableHead>Fuente</TableHead>
              <TableHead>Fecha</TableHead>
              <TableHead className="w-[80px]"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {docs.map((d) => (
              <TableRow key={d.id}>
                <TableCell>
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded bg-surface-container-highest flex items-center justify-center">
                      <FileText className="w-4 h-4 text-outline" />
                    </div>
                    <span className="font-medium text-on-surface">{d.title}</span>
                  </div>
                </TableCell>
                <TableCell>
                  {d.category ? (
                    <Badge variant="secondary">{d.category}</Badge>
                  ) : (
                    <span className="text-outline">—</span>
                  )}
                </TableCell>
                <TableCell className="text-outline text-xs">{d.source ?? "—"}</TableCell>
                <TableCell className="text-outline text-xs">{new Date(d.createdAt).toLocaleDateString("es-VE")}</TableCell>
                <TableCell>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-8 w-8">
                        <MoreHorizontal className="w-4 h-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => setPreview(d)}>
                        <Eye className="w-4 h-4 mr-2" />
                        Ver Contenido
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => handleDelete(d.id)} className="text-error">
                        <Trash2 className="w-4 h-4 mr-2" />
                        Eliminar
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>

        {docs.length === 0 && (
          <div className="text-center py-12">
            <FileText className="w-12 h-12 text-outline mx-auto mb-4" />
            <p className="text-on-surface-variant">No hay documentos todavía</p>
            <p className="text-body-sm text-outline mt-1">Sube PDFs o documentos para indexarlos en el motor RAG</p>
          </div>
        )}

        <div className="flex justify-center gap-2">
          <Button variant="outline" size="sm" onClick={() => fetchDocs(page - 1)} disabled={page === 1 || loading}>
            Anterior
          </Button>
          <span className="text-body-sm text-outline flex items-center px-4">Página {page}</span>
          <Button variant="outline" size="sm" onClick={() => fetchDocs(page + 1)} disabled={docs.length < 20 || loading}>
            Siguiente
          </Button>
        </div>
      </div>

      <Dialog open={!!preview} onOpenChange={() => setPreview(null)}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{preview?.title}</DialogTitle>
          </DialogHeader>
          <div className="text-body-sm text-on-surface-variant whitespace-pre-wrap">
            {preview?.content.slice(0, 2000)}
            {preview && preview.content.length > 2000 && "..."}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}