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
  const leftCommunity = c.left_at != null
  const leftSession = !leftCommunity && c.session_left_at != null
  const dimmed = leftCommunity || leftSession

  return (
    <div className={`flex items-center gap-3 py-3 ${dimmed ? 'opacity-60' : ''}`}>
      <Avatar className="h-8 w-8 shrink-0">
        <AvatarFallback className={`text-xs ${dimmed ? 'bg-muted text-muted-foreground' : ''}`}>
          {getInitials(c.full_name)}
        </AvatarFallback>
      </Avatar>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <p className="truncate text-sm font-medium">{c.full_name}</p>
          {leftCommunity && (
            <span className="shrink-0 rounded-sm bg-muted px-1 py-0.5 text-[10px] text-muted-foreground">
              — parti
            </span>
          )}
          {leftSession && (
            <span className="shrink-0 rounded-sm bg-muted px-1 py-0.5 text-[10px] text-muted-foreground">
              — a quitté la session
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
              className={`h-full rounded-full transition-all duration-500 ${dimmed ? 'bg-muted-foreground/50' : 'bg-primary'}`}
              style={{ width: `${pct}%` }}
            />
          </div>
          <span className="text-xs tabular-nums text-muted-foreground">
            {c.completed_count.toLocaleString()}/{c.reserved_count.toLocaleString()}
          </span>
        </div>
      </div>
      <span
        className={`text-xs font-medium tabular-nums ${dimmed ? 'text-muted-foreground' : pct >= 100 ? 'text-emerald-600' : 'text-primary'}`}
      >
        {pct}%
      </span>
    </div>
  )
}
