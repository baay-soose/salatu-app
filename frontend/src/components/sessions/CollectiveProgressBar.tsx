interface Props {
  targetCount: number
  totalReserved: number
  totalCompleted: number
  completionPercentage: number
  completeLabel?: string
  pledgedLabel?: string
}

export function CollectiveProgressBar({
  targetCount,
  totalReserved,
  totalCompleted,
  completionPercentage,
  completeLabel = 'complétées',
  pledgedLabel = 'promises',
}: Props) {
  const reservedPct = Math.min(100, Math.round((totalReserved / targetCount) * 100))
  const completedPct = Math.min(100, completionPercentage)

  return (
    <div className="space-y-3">
      <div
        role="progressbar"
        aria-valuenow={completedPct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`${completedPct}% complétées`}
        className="relative h-5 w-full overflow-hidden rounded-full bg-muted"
      >
        {/* Reserved layer */}
        <div
          className="absolute inset-y-0 left-0 rounded-full bg-primary/25 transition-all duration-700 ease-out"
          style={{ width: `${reservedPct}%` }}
        />
        {/* Completed layer */}
        <div
          className="absolute inset-y-0 left-0 rounded-full bg-primary transition-all duration-700 ease-out"
          style={{ width: `${completedPct}%` }}
        />
      </div>

      <div className="flex items-baseline justify-between text-sm">
        <span className="text-muted-foreground">
          <span className="font-semibold text-foreground">{totalCompleted.toLocaleString()}</span>
          {' / '}
          <span>{targetCount.toLocaleString()}</span>
          {' '}
          {completeLabel}
        </span>
        <span className="text-muted-foreground">
          <span className="font-medium text-primary">{totalReserved.toLocaleString()}</span>
          {' '}
          {pledgedLabel}
          {' · '}
          <span className="font-semibold">{completedPct}%</span>
        </span>
      </div>
    </div>
  )
}
