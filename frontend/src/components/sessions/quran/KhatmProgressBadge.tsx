interface KhatmProgressBadgeProps {
  completed: number
  total: number
}

export function KhatmProgressBadge({ completed, total }: KhatmProgressBadgeProps) {
  const pct = total > 0 ? Math.round((completed / total) * 100) : 0
  return (
    <span className="tabular-nums text-xs">
      {completed}/{total}{' '}
      <span className="text-muted-foreground">({pct}%)</span>
    </span>
  )
}
