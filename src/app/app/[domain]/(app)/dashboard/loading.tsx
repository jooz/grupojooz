export default function DashboardLoading() {
  return (
    <div className="space-y-bento-gap animate-pulse">
      <div className="space-y-2">
        <div className="h-8 w-64 bg-surface-container-highest rounded" />
        <div className="h-4 w-48 bg-surface-container-highest rounded" />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-bento-gap">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="card-charcoal p-6 space-y-3">
            <div className="h-8 w-24 bg-surface-container-highest rounded" />
            <div className="h-4 w-32 bg-surface-container-highest rounded" />
          </div>
        ))}
      </div>
      <div className="card-charcoal p-6">
        <div className="h-[300px] bg-surface-container-highest rounded" />
      </div>
    </div>
  )
}
