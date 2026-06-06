"use client"

import { useState, useEffect } from "react"
import Link from "next/link"

/**
 * OnboardingChecklist: Checklist de configuración inicial
 * para nuevos tenants. Muestra pasos con progreso visual.
 */

interface OnboardingStep {
  id: string
  label: string
  description: string
  icon: string
  href: string
  isComplete: boolean
  accent?: "purple" | "blue" | "green"
}

interface OnboardingChecklistProps {
  tenantSlug: string
  steps: OnboardingStep[]
  onComplete?: () => void
}

const stepAccents = {
  purple: {
    dot: "bg-primary-royal",
    border: "border-primary-royal/30",
    glow: "shadow-primary-royal/20",
  },
  blue: {
    dot: "bg-accent-tech-blue",
    border: "border-accent-tech-blue/30",
    glow: "shadow-accent-tech-blue/20",
  },
  green: {
    dot: "bg-emerald-500",
    border: "border-emerald-500/30",
    glow: "shadow-emerald-500/20",
  },
}

export function OnboardingChecklist({ tenantSlug, steps, onComplete }: OnboardingChecklistProps) {
  const completedCount = steps.filter((s) => s.isComplete).length
  const totalSteps = steps.length
  const progress = totalSteps > 0 ? (completedCount / totalSteps) * 100 : 0
  const isAllComplete = completedCount === totalSteps

  return (
    <div className="card-glass p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-headline-md text-on-surface font-semibold">
            {isAllComplete ? "🚀 ¡Todo Listo!" : "🎯 Configuración Inicial"}
          </h2>
          <p className="text-body-sm text-on-surface-variant mt-1">
            {isAllComplete
              ? "Tu espacio está completamente configurado. ¡Empieza a usar Grupo Jooz!"
              : `Completa ${totalSteps - completedCount} pasos más para activar todas las funciones`}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="text-right">
            <p className="text-headline-md font-bold text-on-surface">{completedCount}</p>
            <p className="font-label-caps text-[10px] text-on-surface-variant">de {totalSteps}</p>
          </div>
          <div className="w-12 h-12 rounded-full bg-surface-container-high border border-border-muted flex items-center justify-center">
            <span className={`text-lg ${isAllComplete ? "text-emerald-400" : "text-primary-royal"}`}>
              {isAllComplete ? "✓" : `${Math.round(progress)}%`}
            </span>
          </div>
        </div>
      </div>

      {/* Progress bar */}
      <div className="h-1.5 bg-surface-container-highest rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-700 ease-out ${
            isAllComplete ? "bg-emerald-500" : "bg-gradient-to-r from-primary-royal to-accent-tech-blue"
          }`}
          style={{ width: `${progress}%` }}
        />
      </div>

      {/* Steps */}
      <div className="space-y-2">
        {steps.map((step) => {
          const colors = stepAccents[step.accent ?? "purple"]
          const isComplete = step.isComplete
          const isActive = !isComplete && steps.findIndex((s) => !s.isComplete) === steps.indexOf(step)

          return (
            <Link
              key={step.id}
              href={isComplete ? "#" : `${step.href}`}
              className={`onboarding-step block ${
                isComplete
                  ? "completed"
                  : isActive
                    ? "active"
                    : "pending"
              }`}
              style={isComplete ? { pointerEvents: "none" as const } : undefined}
            >
              {/* Status indicator */}
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 border transition-all ${
                  isComplete
                    ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400"
                    : isActive
                      ? `bg-primary-royal/10 ${colors.border} text-primary-royal ${colors.glow}`
                      : "bg-surface-container-highest border-border-muted text-on-surface-variant"
                }`}
              >
                <span className="text-lg">{isComplete ? "✓" : step.icon}</span>
              </div>

              {/* Content */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <h3
                    className={`text-body-sm font-medium ${
                      isComplete ? "text-on-surface-variant line-through" : "text-on-surface"
                    }`}
                  >
                    {step.label}
                  </h3>
                  {isComplete && (
                    <span className="text-[10px] text-emerald-400 font-medium">Completado</span>
                  )}
                </div>
                <p className="text-body-sm text-on-surface-variant/70 mt-0.5">{step.description}</p>
              </div>

              {/* Arrow */}
              {!isComplete && (
                <span className="text-on-surface-variant/40 group-hover:text-primary-royal transition-colors">
                  →
                </span>
              )}
            </Link>
          )
        })}
      </div>
    </div>
  )
}

/**
 * EmptyState: Estado vacío para páginas sin contenido.
 * Muestra un mensaje motivador con acción clara.
 */
interface EmptyStateProps {
  icon: string
  title: string
  description: string
  actionLabel?: string
  actionHref?: string
  onAction?: () => void
  secondaryAction?: {
    label: string
    href?: string
    onClick?: () => void
  }
}

export function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  actionHref,
  onAction,
  secondaryAction,
}: EmptyStateProps) {
  return (
    <div className="card-elevated p-12 text-center max-w-lg mx-auto animate-fade-in">
      <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-primary-royal/20 to-purple-900/10 border border-primary-royal/20 flex items-center justify-center mx-auto mb-6">
        <span className="text-4xl">{icon}</span>
      </div>
      <h3 className="text-headline-lg text-on-surface font-semibold mb-3">{title}</h3>
      <p className="text-body-md text-on-surface-variant mb-8 max-w-sm mx-auto leading-relaxed">{description}</p>

      <div className="flex flex-col sm:flex-row gap-3 justify-center">
        {actionLabel && (actionHref ? (
          <Link
            href={actionHref}
            className="btn-primary-metallic px-6 py-3 rounded-xl text-body-sm font-medium inline-block"
          >
            {actionLabel}
          </Link>
        ) : onAction ? (
          <button onClick={onAction} className="btn-primary-metallic px-6 py-3 rounded-xl text-body-sm font-medium">
            {actionLabel}
          </button>
        ) : null)}

        {secondaryAction && (
          secondaryAction.href ? (
            <Link
              href={secondaryAction.href}
              className="btn-ghost-chrome px-6 py-3 rounded-xl text-body-sm font-medium inline-block"
            >
              {secondaryAction.label}
            </Link>
          ) : secondaryAction.onClick ? (
            <button
              onClick={secondaryAction.onClick}
              className="btn-ghost-chrome px-6 py-3 rounded-xl text-body-sm font-medium"
            >
              {secondaryAction.label}
            </button>
          ) : null
        )}
      </div>
    </div>
  )
}
