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
  const hasLeft = c.left_at != null

  return (
    <div className={`flex items-center gap-3 py-3 ${hasLeft ? 'opacity-60' : ''}`}>
      <Avatar className="h-8 w-8 shrink-0">
        <AvatarFallback className={`text-xs ${hasLeft ? 'bg-muted text-muted-foreground' : ''}`}>
          {getInitials(c.full_name)}
        </AvatarFallback>
      </Avatar>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <p className="truncate text-sm font-medium">{c.full_name}</p>
          {hasLeft && (
            <span className="shrink-0 rounded-sm bg-muted px-1 py-0.5 text-[10px] text-muted-foreground">
              — parti
            </span>
          )}
        </div>
        <div className="mt-1 flex items-center gap-2">
          <div
            className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted"
            role="progressbar"
            aria-valuenow={pct}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className={`h-full rounded-full transition-all duration-500 ${hasLeft ? 'bg-muted-foreground/50' : 'bg-primary'}`}
              style={{ width: `${pct}%` }}
            />
          </div>
          <span className="text-xs tabular-nums text-muted-foreground">
            {c.completed_count.toLocaleString()}/{c.reserved_count.toLocaleString()}
          </span>
        </div>
      </div>
      <span
        className={`text-xs font-medium tabular-nums ${hasLeft ? 'text-muted-foreground' : pct >= 100 ? 'text-emerald-600' : 'text-primary'}`}
      >
        {pct}%
      </span>
    </div>
  )
}
