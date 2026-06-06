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
import { Search, MoreHorizontal, Edit, Trash2, Eye, Plus } from "lucide-react"

interface Tenant {
  id: string
  name: string
  slug: string
  domain: string | null
  primaryColor: string
  modulesEnabled: string
  createdAt: string
  _count: { users: number }
  subscriptions: { plan: string; status: string; tokensUsed: number; monthlyTokenLimit: number }[]
}

interface TenantsTableProps {
  initialTenants: Tenant[]
  total: number
}

export function TenantsTable({ initialTenants, total }: TenantsTableProps) {
  const [tenants, setTenants] = useState(initialTenants)
  const [search, setSearch] = useState("")
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(false)
  const [editTenant, setEditTenant] = useState<Tenant | null>(null)
  const [editName, setEditName] = useState("")
  const [editColor, setEditColor] = useState("")
  const router = useRouter()

  async function fetchTenants(p: number, s?: string) {
    setLoading(true)
    const q = s ?? search
    const res = await fetch(`/api/v1/tenants/grupojooz?page=${p}&limit=20&search=${q}`)
    const data = await res.json()
    setTenants(data.tenants)
    setPage(p)
    setLoading(false)
  }

  async function handleDelete(id: string) {
    if (!confirm("¿Eliminar este inquilino?")) return
    const res = await fetch(`/api/v1/tenants/${id}`, { method: "DELETE" })
    if (res.ok) {
      toast("Inquilino eliminado")
      fetchTenants(page)
    } else {
      toast.error("Error al eliminar")
    }
  }

  async function handleEdit(e: React.FormEvent) {
    e.preventDefault()
    if (!editTenant) return
    const res = await fetch(`/api/v1/tenants/${editTenant.slug}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: editName, primaryColor: editColor }),
    })
    if (res.ok) {
      toast("Guardado")
      setEditTenant(null)
      fetchTenants(page)
    } else {
      toast.error("Error al guardar")
    }
  }

  function openEdit(t: Tenant) {
    setEditTenant(t)
    setEditName(t.name)
    setEditColor(t.primaryColor)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <div>
          <h2 className="text-display-lg font-bold text-on-surface tracking-tight">Inquilinos</h2>
          <p className="text-body-lg text-detail-brushed-silver mt-1">{total} instituciones registradas</p>
        </div>
        <Button onClick={() => router.push(`/app/root/dashboard/tenants/new`)}>
          <Plus className="w-4 h-4 mr-2" />
          Nuevo Inquilino
        </Button>
      </div>

      <div className="card-charcoal p-4">
        <div className="flex gap-4 mb-6">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-outline" />
            <Input
              placeholder="Buscar por nombre o slug..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && fetchTenants(1)}
              className="pl-9"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nombre</TableHead>
                <TableHead>Slug</TableHead>
                <TableHead>Usuarios</TableHead>
                <TableHead>Plan</TableHead>
                <TableHead>Tokens</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead>Fecha</TableHead>
                <TableHead className="w-[80px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {tenants.map((t) => (
                <TableRow key={t.id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <div
                        className="w-8 h-8 rounded flex items-center justify-center text-xs font-bold"
                        style={{ background: t.primaryColor + "20", color: t.primaryColor }}
                      >
                        {t.name.slice(0, 2).toUpperCase()}
                      </div>
                      <span className="font-medium text-on-surface">{t.name}</span>
                    </div>
                  </TableCell>
                  <TableCell className="font-mono text-xs text-outline">{t.slug}</TableCell>
                  <TableCell>{t._count.users}</TableCell>
                  <TableCell>
                    <Badge variant="secondary" className="font-mono text-xs">
                      {t.subscriptions[0]?.plan ?? "FREE"}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col gap-1">
                      <div className="w-24 h-1.5 rounded-full bg-surface-container-highest overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${Math.min(((t.subscriptions[0]?.tokensUsed ?? 0) / (t.subscriptions[0]?.monthlyTokenLimit ?? 100000)) * 100, 100)}%`,
                            background: t.primaryColor,
                          }}
                        />
                      </div>
                      <span className="text-xs text-outline font-mono">
                        {(t.subscriptions[0]?.tokensUsed ?? 0).toLocaleString()} / {(t.subscriptions[0]?.monthlyTokenLimit ?? 100000).toLocaleString()}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={t.subscriptions[0]?.status ?? "TRIAL"} />
                  </TableCell>
                  <TableCell className="text-outline text-xs">
                    {new Date(t.createdAt).toLocaleDateString("es-VE")}
                  </TableCell>
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-8 w-8">
                          <MoreHorizontal className="w-4 h-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => openEdit(t)}>
                          <Edit className="w-4 h-4 mr-2" />
                          Editar
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => router.push(`/app/${t.slug}`)}>
                          <Eye className="w-4 h-4 mr-2" />
                          Ver Instancia
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleDelete(t.slug)} className="text-error">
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
        </div>

        <div className="flex justify-center mt-6 gap-2">
          <Button variant="outline" size="sm" onClick={() => fetchTenants(page - 1)} disabled={page === 1 || loading}>
            Anterior
          </Button>
          <span className="text-body-sm text-outline flex items-center px-4">Página {page}</span>
          <Button variant="outline" size="sm" onClick={() => fetchTenants(page + 1)} disabled={tenants.length < 20 || loading}>
            Siguiente
          </Button>
        </div>
      </div>

      <Dialog open={!!editTenant} onOpenChange={() => setEditTenant(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Editar Inquilino: {editTenant?.name}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleEdit} className="space-y-4">
            <div>
              <label className="text-body-sm text-on-surface-variant mb-1 block">Nombre</label>
              <Input value={editName} onChange={(e) => setEditName(e.target.value)} required />
            </div>
            <div>
              <label className="text-body-sm text-on-surface-variant mb-1 block">Color primario</label>
              <div className="flex gap-2">
                <Input value={editColor} onChange={(e) => setEditColor(e.target.value)} placeholder="#7e22ce" />
                <div
                  className="w-10 h-10 rounded border border-outline-variant"
                  style={{ background: editColor }}
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setEditTenant(null)}>
                Cancelar
              </Button>
              <Button type="submit">Guardar</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { color: string; dot: string }> = {
    ACTIVE: { color: "border-green-500/30 text-green-400 bg-green-500/10", dot: "bg-green-500" },
    TRIAL: { color: "border-blue-500/30 text-blue-400 bg-blue-500/10", dot: "bg-blue-500" },
    PAST_DUE: { color: "border-yellow-500/30 text-yellow-400 bg-yellow-500/10", dot: "bg-yellow-500" },
    CANCELED: { color: "border-red-500/30 text-red-400 bg-red-500/10", dot: "bg-red-500" },
    EXPIRED: { color: "border-gray-500/30 text-gray-400 bg-gray-500/10", dot: "bg-gray-500" },
  }
  const c = map[status] ?? map.TRIAL
  return (
    <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium border ${c.color}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${c.dot}`} />
      {status.replace("_", " ")}
    </span>
  )
}