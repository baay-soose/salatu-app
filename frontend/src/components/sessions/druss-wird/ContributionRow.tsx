import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import type { ContributionSummary } from '@/api/types'

function getInitials(name: string): string {
  return name
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('')
}

interface ContributionRowProps {
  contribution: ContributionSummary
}

export function ContributionRow({ contribution: c }: ContributionRowProps) {
  const pct =
    c.reserved_count > 0 ? Math.round((c.completed_count / c.reserved_count) * 100) : 0

  return (
    <div className="flex items-center gap-3 py-3">
      <Avatar className="h-8 w-8 shrink-0">
        <AvatarFallback className="text-xs">{getInitials(c.full_name)}</AvatarFallback>
      </Avatar>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{c.full_name}</p>
        <div className="mt-1 flex items-center gap-2">
          <div
            className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted"
            role="progressbar"
            aria-valuenow={pct}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className="h-full rounded-full bg-primary transition-all duration-500"
              style={{ width: `${pct}%` }}
            />
          </div>
          <span className="text-xs tabular-nums text-muted-foreground">
            {c.completed_count.toLocaleString()}/{c.reserved_count.toLocaleString()}
          </span>
        </div>
      </div>
      <span
        className={`text-xs font-medium tabular-nums ${pct >= 100 ? 'text-emerald-600' : 'text-primary'}`}
      >
        {pct}%
      </span>
    </div>
  )
}
