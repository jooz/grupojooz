"use client"

import { useState } from "react"

/**
 * ActionCard: Componente de tarjeta de acción con
 * ícono, gradiente y hover elevado.
 */
interface ActionCardProps {
  title: string
  description: string
  icon: string
  onClick: () => void
  accent?: "purple" | "blue" | "amber"
  disabled?: boolean
}

const accentBorders = {
  purple: "border-primary-royal/20 hover:border-primary-royal/40",
  blue: "border-accent-tech-blue/20 hover:border-accent-tech-blue/40",
  amber: "border-amber-600/20 hover:border-amber-600/40",
}

export function ActionCard({ title, description, icon, onClick, accent = "purple", disabled }: ActionCardProps) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`card-elevated p-5 text-left w-full transition-all duration-200 ${
        accentBorders[accent]
      } ${disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer hover:translate-y-[-2px]"}`}
    >
      <div className="flex items-start gap-4">
        <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary-royal/20 to-purple-900/10 border border-primary-royal/20 flex items-center justify-center text-xl flex-shrink-0">
          {icon}
        </div>
        <div>
          <h3 className="text-headline-sm text-on-surface font-semibold mb-1">{title}</h3>
          <p className="text-body-sm text-on-surface-variant leading-relaxed">{description}</p>
        </div>
      </div>
    </button>
  )
}

/**
 * DataTable: Tabla de datos responsive con glassmorphism.
 */
interface Column<T> {
  key: keyof T
  header: string
  render?: (value: T[keyof T], row: T) => React.ReactNode
  className?: string
}

interface DataTableProps<T> {
  columns: Column<T>[]
  data: T[]
  onRowClick?: (row: T) => void
  emptyMessage?: string
}

export function DataTable<T extends Record<string, unknown>>({
  columns,
  data,
  onRowClick,
  emptyMessage = "No hay datos disponibles",
}: DataTableProps<T>) {
  if (data.length === 0) {
    return (
      <div className="card-charcoal p-8 text-center">
        <p className="text-body-md text-on-surface-variant">{emptyMessage}</p>
      </div>
    )
  }

  return (
    <div className="card-charcoal overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-border-muted/40">
              {columns.map((col) => (
                <th
                  key={String(col.key)}
                  className={`px-4 py-3 text-left font-label-caps text-[10px] text-on-surface-variant tracking-wider ${col.className ?? ""}`}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border-muted/20">
            {data.map((row, i) => (
              <tr
                key={i}
                onClick={() => onRowClick?.(row)}
                className={`transition-colors ${
                  onRowClick ? "cursor-pointer hover:bg-surface-container-high/40" : ""
                }`}
              >
                {columns.map((col) => (
                  <td key={String(col.key)} className={`px-4 py-3 text-body-sm text-on-surface ${col.className ?? ""}`}>
                    {col.render
                      ? col.render(row[col.key], row)
                      : String(row[col.key] ?? "")}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

/**
 * GenerativeResponse: Componente de respuesta dinámica
 * para el chat de IA. Soporta diferentes tipos de contenido.
 */
type ResponseType = "text" | "table" | "metric" | "action"

interface ResponseSection {
  type: ResponseType
  title?: string
  content?: string
  data?: Record<string, unknown>[]
  columns?: Column<Record<string, unknown>>[]
  metrics?: Array<{
    label: string
    value: string
    icon: string
    accent?: "purple" | "blue" | "amber" | "green"
  }>
  actions?: Array<{
    label: string
    icon: string
    onClick: () => void
  }>
}

interface GenerativeResponseProps {
  sections: ResponseSection[]
  animate?: boolean
}

export function GenerativeResponse({ sections, animate = true }: GenerativeResponseProps) {
  return (
    <div className={`space-y-4 ${animate ? "animate-slide-up" : ""}`}>
      {sections.map((section, i) => (
        <div key={i} className={animate ? "animate-fade-in" : ""} style={{ animationDelay: `${i * 100}ms` }}>
          {section.type === "text" && section.content && (
            <div className="card-glass p-5">
              {section.title && (
                <h4 className="text-headline-sm text-on-surface font-semibold mb-3">{section.title}</h4>
              )}
              <p className="text-body-md text-on-surface-variant leading-relaxed whitespace-pre-wrap">
                {section.content}
              </p>
            </div>
          )}

          {section.type === "metric" && section.metrics && (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              {section.metrics.map((m, j) => (
                <div
                  key={j}
                  className="card-glass p-4 flex items-center gap-3"
                >
                  <span className="text-2xl">{m.icon}</span>
                  <div>
                    <p className="font-label-caps text-[10px] text-on-surface-variant">{m.label}</p>
                    <p className="text-headline-md font-bold text-on-surface">{m.value}</p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {section.type === "table" && section.data && section.columns && (
            <div className="card-charcoal overflow-hidden">
              {section.title && (
                <div className="px-4 py-3 border-b border-border-muted/40">
                  <h4 className="text-headline-sm text-on-surface font-semibold">{section.title}</h4>
                </div>
              )}
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-border-muted/40">
                      {section.columns.map((col) => (
                        <th
                          key={String(col.key)}
                          className={`px-4 py-3 text-left font-label-caps text-[10px] text-on-surface-variant tracking-wider ${col.className ?? ""}`}
                        >
                          {col.header}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-muted/20">
                    {section.data.map((row, ri) => (
                      <tr key={ri} className="hover:bg-surface-container-high/40 transition-colors">
                        {section.columns!.map((col) => (
                          <td key={String(col.key)} className={`px-4 py-3 text-body-sm text-on-surface ${col.className ?? ""}`}>
                            {col.render
                              ? col.render(row[col.key], row)
                              : String(row[col.key] ?? "")}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {section.type === "action" && section.actions && (
            <div className="flex flex-wrap gap-3">
              {section.actions.map((a, j) => (
                <button
                  key={j}
                  onClick={a.onClick}
                  className="btn-ghost-chrome px-4 py-2.5 rounded-lg flex items-center gap-2 text-body-sm"
                >
                  <span>{a.icon}</span>
                  <span>{a.label}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  )
}
