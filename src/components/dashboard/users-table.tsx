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
import { Search, MoreHorizontal, Edit, Trash2, Plus, ShieldCheck, UserMinus } from "lucide-react"
import type { UserRole } from "@prisma/client"

interface User {
  id: string
  name: string | null
  email: string | null
  role: UserRole
  image: string | null
  createdAt: string
}

export function UsersTable({ initialUsers, total, domain }: { initialUsers: User[]; total: number; domain: string }) {
  const [users, setUsers] = useState(initialUsers)
  const [search, setSearch] = useState("")
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(false)
  const [showCreate, setShowCreate] = useState(false)
  const [editUser, setEditUser] = useState<User | null>(null)
  const [form, setForm] = useState({ name: "", email: "", password: "", role: "EDITOR" as UserRole })
  const router = useRouter()

  async function fetchUsers(p: number, s?: string) {
    setLoading(true)
    const q = s ?? search
    const res = await fetch(`/api/v1/tenants/${domain}/users?page=${p}&limit=20&search=${q}`)
    const data = await res.json()
    setUsers(data.users)
    setPage(p)
    setLoading(false)
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    const res = await fetch(`/api/v1/tenants/${domain}/users`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    })
    if (res.ok) {
      toast("Usuario creado")
      setShowCreate(false)
      setForm({ name: "", email: "", password: "", role: "EDITOR" })
      fetchUsers(1)
    } else {
      const err = await res.json()
      toast.error(err.error ?? "Error")
    }
  }

  async function handleEdit(e: React.FormEvent) {
    e.preventDefault()
    if (!editUser) return
    const res = await fetch(`/api/v1/tenants/${domain}/users/${editUser.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: form.name, role: form.role }),
    })
    if (res.ok) {
      toast("Actualizado")
      setEditUser(null)
      fetchUsers(page)
    } else {
      toast.error("Error al procesar")
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("¿Eliminar este usuario?")) return
    const res = await fetch(`/api/v1/tenants/${domain}/users/${id}`, { method: "DELETE" })
    if (res.ok) {
      toast("Usuario eliminado")
      fetchUsers(page)
    } else {
      toast.error("Error al procesar")
    }
  }

  const roleColors: Record<string, string> = {
    SUPER_ADMIN: "text-purple-400 bg-purple-400/10",
    ADMIN: "text-red-400 bg-red-400/10",
    EDITOR: "text-blue-400 bg-blue-400/10",
    CITIZEN: "text-gray-400 bg-gray-400/10",
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <div>
          <h2 className="text-display-lg font-bold text-on-surface tracking-tight">Usuarios</h2>
          <p className="text-body-lg text-detail-brushed-silver mt-1">{total} miembros en esta institución</p>
        </div>
        <Button onClick={() => setShowCreate(true)}>
          <Plus className="w-4 h-4 mr-2" />
          Agregar Usuario
        </Button>
      </div>

      <div className="card-charcoal p-4 space-y-4">
        <div className="relative max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-outline" />
          <Input
            placeholder="Buscar por nombre o correo..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && fetchUsers(1)}
            className="pl-9"
          />
        </div>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nombre</TableHead>
              <TableHead>Correo</TableHead>
              <TableHead>Rol</TableHead>
              <TableHead>Fecha</TableHead>
              <TableHead className="w-[80px]"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {users.map((u) => (
              <TableRow key={u.id}>
                <TableCell>
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-surface-container-highest flex items-center justify-center text-sm font-bold text-detail-brushed-silver">
                      {u.name?.charAt(0) ?? u.email?.charAt(0) ?? "?"}
                    </div>
                    <span className="font-medium">{u.name ?? "—"}</span>
                  </div>
                </TableCell>
                <TableCell className="text-outline">{u.email}</TableCell>
                <TableCell>
                  <Badge className={roleColors[u.role] ?? ""}>{u.role}</Badge>
                </TableCell>
                <TableCell className="text-outline text-xs">{new Date(u.createdAt).toLocaleDateString("es-VE")}</TableCell>
                <TableCell>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-8 w-8">
                        <MoreHorizontal className="w-4 h-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => { setEditUser(u); setForm({ ...form, name: u.name ?? "", role: u.role }) }}>
                        <Edit className="w-4 h-4 mr-2" />
                        Editar
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => handleDelete(u.id)} className="text-error">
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

        <div className="flex justify-center gap-2">
          <Button variant="outline" size="sm" onClick={() => fetchUsers(page - 1)} disabled={page === 1 || loading}>
            Anterior
          </Button>
          <span className="text-body-sm text-outline flex items-center px-4">Página {page}</span>
          <Button variant="outline" size="sm" onClick={() => fetchUsers(page + 1)} disabled={users.length < 20 || loading}>
            Siguiente
          </Button>
        </div>
      </div>

      <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Nuevo Usuario</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-4">
            <div>
              <label className="text-body-sm text-on-surface-variant mb-1 block">Nombre</label>
              <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Juan Pérez" required />
            </div>
            <div>
              <label className="text-body-sm text-on-surface-variant mb-1 block">Correo electrónico</label>
              <Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
            </div>
            <div>
              <label className="text-body-sm text-on-surface-variant mb-1 block">Contraseña</label>
              <Input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="Min 8 caracteres" />
            </div>
            <div>
              <label className="text-body-sm text-on-surface-variant mb-1 block">Rol</label>
              <select
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value as UserRole })}
              >
                <option value="CITIZEN">Ciudadano</option>
                <option value="EDITOR">Editor</option>
                <option value="ADMIN">Administrador</option>
              </select>
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setShowCreate(false)}>Cancelar</Button>
              <Button type="submit">Crear Usuario</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={!!editUser} onOpenChange={() => setEditUser(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Editar Usuario</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleEdit} className="space-y-4">
            <div>
              <label className="text-body-sm text-on-surface-variant mb-1 block">Nombre</label>
              <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            </div>
            <div>
              <label className="text-body-sm text-on-surface-variant mb-1 block">Rol</label>
              <select
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value as UserRole })}
              >
                <option value="CITIZEN">Ciudadano</option>
                <option value="EDITOR">Editor</option>
                <option value="ADMIN">Administrador</option>
              </select>
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setEditUser(null)}>Cancelar</Button>
              <Button type="submit">Guardar</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}