"use client"

import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts"

interface ChartData {
  date: string
  tokens: number
}

interface ModuleData {
  name: string
  tokens: number
  color: string
}

interface SuperAdminChartsProps {
  chartData: ChartData[]
  moduleData: ModuleData[]
  totalTokens: number
  totalCost: number
  totalTenants: number
  activeTenants: number
}

export function SuperAdminCharts({
  chartData,
  moduleData,
  totalTokens,
  totalCost,
  totalTenants,
  activeTenants,
}: SuperAdminChartsProps) {
  return (
    <>
      {/* Chart Area */}
      <div className="card-charcoal p-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4">
          <div>
            <h3 className="text-headline-md font-bold text-on-surface">AI Infrastructure Load</h3>
            <p className="text-body-sm text-detail-brushed-silver mt-1">Token consumption vs API request volume over time.</p>
          </div>
          <div className="flex bg-surface-container-highest rounded-lg p-1 border border-outline-variant/30">
            <button className="px-3 py-1 text-body-sm rounded-md text-on-surface-variant hover:text-on-surface transition-colors">24h</button>
            <button className="px-3 py-1 text-body-sm rounded-md bg-surface-charcoal text-on-surface shadow-sm border border-outline-variant/50">7d</button>
            <button className="px-3 py-1 text-body-sm rounded-md text-on-surface-variant hover:text-on-surface transition-colors">30d</button>
          </div>
        </div>
        {chartData.length === 0 ? (
          <div className="w-full h-[300px] flex items-center justify-center text-on-surface-variant">
            <div className="text-center">
              <p className="text-body-lg mb-2">Sin datos de uso aún</p>
              <p className="text-body-sm text-outline">Los gráficos aparecerán cuando se registren consultas de IA</p>
            </div>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={300}>
            <AreaChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="colorTokens" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#7E22CE" stopOpacity={0.8} />
                  <stop offset="95%" stopColor="#7E22CE" stopOpacity={0.1} />
                </linearGradient>
                <linearGradient id="colorSecondary" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.6} />
                  <stop offset="95%" stopColor="#3B82F6" stopOpacity={0.05} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#4c4354" strokeOpacity={0.3} />
              <XAxis
                dataKey="date"
                stroke="#988d9f"
                tick={{ fill: "#988d9f", fontSize: 11 }}
                tickLine={false}
                axisLine={{ stroke: "#4c4354" }}
              />
              <YAxis
                stroke="#988d9f"
                tick={{ fill: "#988d9f", fontSize: 11 }}
                tickLine={false}
                axisLine={{ stroke: "#4c4354" }}
                tickFormatter={(v) => v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#1F2937",
                  border: "1px solid #4B5563",
                  borderRadius: "8px",
                  color: "#eadfed",
                  fontSize: "12px",
                }}
                labelStyle={{ color: "#CBD5E1", fontWeight: 600 }}
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
              formatter={(value: any) => [`${Number(value).toLocaleString()} tokens`, "Consumo"]}
              />
              <Area
                type="monotone"
                dataKey="tokens"
                stroke="#7E22CE"
                strokeWidth={2}
                fill="url(#colorTokens)"
                dot={false}
                activeDot={{ r: 4, fill: "#7E22CE", stroke: "#1F2937", strokeWidth: 2 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Module Breakdown + Tenants Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-bento-gap">
        <div className="card-charcoal p-6 lg:col-span-2">
          <h3 className="text-headline-md font-bold text-on-surface mb-4">Consumo por Módulo</h3>
          {moduleData.length === 0 ? (
            <div className="h-[200px] flex items-center justify-center text-on-surface-variant">
              <p className="text-body-sm">Sin datos de módulos</p>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={moduleData} margin={{ top: 0, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#4c4354" strokeOpacity={0.3} />
                <XAxis dataKey="name" stroke="#988d9f" tick={{ fill: "#988d9f", fontSize: 10 }} tickLine={false} />
                <YAxis stroke="#988d9f" tick={{ fill: "#988d9f", fontSize: 10 }} tickLine={false} />
                <Tooltip
                  contentStyle={{ backgroundColor: "#1F2937", border: "1px solid #4B5563", borderRadius: "8px", color: "#eadfed", fontSize: "12px" }}
                  // eslint-disable-next-line @typescript-eslint/no-explicit-any
                  formatter={(value: any) => [`${Number(value).toLocaleString()} tokens`, "Total"]}
                />
                <Area type="monotone" dataKey="tokens" stroke="#3B82F6" strokeWidth={2} fill="url(#colorSecondary)" />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="card-charcoal p-6">
          <h3 className="text-headline-md font-bold text-on-surface mb-4">Resumen Global</h3>
          <div className="space-y-6">
            <div className="text-center">
              <p className="text-headline-lg text-primary-royal font-bold">{totalTokens.toLocaleString()}</p>
              <p className="text-body-sm text-outline">Total Tokens</p>
            </div>
            <div className="text-center">
              <p className="text-headline-lg text-accent-tech-blue font-bold">${totalCost.toFixed(2)}</p>
              <p className="text-body-sm text-outline">Costo Estimado</p>
            </div>
            <div className="grid grid-cols-2 gap-4 text-center">
              <div>
                <p className="text-headline-md text-on-surface font-bold">{totalTenants}</p>
                <p className="text-xs text-outline">Total Inquilinos</p>
              </div>
              <div>
                <p className="text-headline-md text-green-400 font-bold">{activeTenants}</p>
                <p className="text-xs text-outline">Activos</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}