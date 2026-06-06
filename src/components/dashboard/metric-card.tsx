"use client"

/**
 * Metric Card: Componente de tarjeta de métrica premium
 * con glassmorphism, indicador de tendencia y glow animado.
 */
interface MetricCardProps {
  title: string
  value: string | number
  subtitle?: string
  icon: string
  trend?: "up" | "down" | "neutral"
  trendValue?: string
  accent?: "purple" | "blue" | "amber" | "green"
  onClick?: () => void
}

const accentColors = {
  purple: {
    bg: "from-primary-royal/20 to-purple-900/10",
    border: "border-primary-royal/30",
    text: "text-primary-royal",
    glow: "shadow-primary-royal/20",
  },
  blue: {
    bg: "from-accent-tech-blue/20 to-blue-900/10",
    border: "border-accent-tech-blue/30",
    text: "text-accent-tech-blue",
    glow: "shadow-accent-tech-blue/20",
  },
  amber: {
    bg: "from-amber-600/20 to-amber-900/10",
    border: "border-amber-600/30",
    text: "text-amber-400",
    glow: "shadow-amber-600/20",
  },
  green: {
    bg: "from-emerald-500/20 to-emerald-900/10",
    border: "border-emerald-500/30",
    text: "text-emerald-400",
    glow: "shadow-emerald-500/20",
  },
}

const trendIcons = {
  up: "↑",
  down: "↓",
  neutral: "→",
}

const trendColors = {
  up: "text-emerald-400",
  down: "text-red-400",
  neutral: "text-on-surface-variant",
}

export function MetricCard({
  title,
  value,
  subtitle,
  icon,
  trend,
  trendValue,
  accent = "purple",
  onClick,
}: MetricCardProps) {
  const colors = accentColors[accent]

  return (
    <div
      onClick={onClick}
      className={`card-glass-hover p-5 cursor-pointer relative overflow-hidden group ${colors.border}`}
    >
      {/* Ambient glow */}
      <div
        className={`absolute -top-10 -right-10 w-24 h-24 bg-gradient-to-br ${colors.bg} rounded-full blur-3xl opacity-40 group-hover:opacity-60 transition-opacity ${colors.glow}`}
      />

      <div className="relative z-10 flex items-start justify-between">
        <div className="space-y-3">
          <p className="font-label-caps text-[10px] text-on-surface-variant tracking-wider">{title}</p>
          <div>
            <p className="text-display-md font-bold text-on-surface tracking-tight">{value}</p>
            {subtitle && (
              <p className="text-body-sm text-on-surface-variant mt-1">{subtitle}</p>
            )}
          </div>
          {trend && trendValue && (
            <div className="flex items-center gap-1.5">
              <span className={`text-sm ${trendColors[trend]}`}>
                {trendIcons[trend]}
              </span>
              <span className={`text-body-sm font-medium ${trendColors[trend]}`}>
                {trendValue}
              </span>
            </div>
          )}
        </div>

        <div className={`metric-icon-wrap bg-gradient-to-br ${colors.bg} border ${colors.border}`}>
          <span className={colors.text}>{icon}</span>
        </div>
      </div>
    </div>
  )
}
