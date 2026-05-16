import { Target } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { CollectiveProgressBar } from '@/components/sessions/CollectiveProgressBar'
import type { PrayerSessionDetail } from '@/api/types'
import type { SessionVocab } from '@/lib/sessionPresets'

interface DrussWirdStatsBlockProps {
  session: PrayerSessionDetail
  vocab: SessionVocab
}

interface StatProps {
  label: string
  value: string
  highlight?: boolean
  className?: string
}

function Stat({ label, value, highlight, className }: StatProps) {
  return (
    <div className={className}>
      <p className="text-xs uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className={`mt-1 text-2xl font-semibold ${highlight ? 'text-emerald-700' : 'text-foreground'}`}>
        {value}
      </p>
    </div>
  )
}

export function DrussWirdStatsBlock({ session, vocab }: DrussWirdStatsBlockProps) {
  const target = session.target_count ?? 0
  const pledged = session.total_pledged ?? 0
  const completed = session.total_completed ?? 0

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Target className="h-5 w-5 text-primary" />
          Progression collective
          {target > 0 && (
            <span className="ml-auto text-sm font-normal text-muted-foreground">
              objectif {target.toLocaleString()} {vocab.unitPlural}
            </span>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-3 gap-4">
          <Stat label={`Total ${vocab.actionLabel}`} value={target.toLocaleString()} />
          <Stat label={vocab.pledgeLabel} value={pledged.toLocaleString()} />
          <Stat label={vocab.completeLabel} value={completed.toLocaleString()} highlight />
        </div>

        <CollectiveProgressBar
          targetCount={target}
          totalReserved={pledged}
          totalCompleted={completed}
          completionPercentage={session.completion_percentage}
          completeLabel={vocab.completeLabel}
          pledgedLabel={vocab.pledgeLabel}
        />
      </CardContent>
    </Card>
  )
}
