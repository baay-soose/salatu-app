import { Target } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { CollectiveProgressBar } from '@/components/sessions/CollectiveProgressBar'
import type { PrayerSessionDetail } from '@/api/types'
import type { SessionVocab } from '@/lib/sessionPresets'

interface DrussWirdStatsBlockProps {
  session: PrayerSessionDetail
  vocab: SessionVocab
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
      <CardContent className="space-y-3">
        <CollectiveProgressBar
          targetCount={target}
          totalReserved={pledged}
          totalCompleted={completed}
          completionPercentage={session.completion_percentage}
          completeLabel={vocab.completeLabel}
          pledgedLabel={vocab.pledgeLabel}
        />
        <p className="text-center text-xs text-muted-foreground">
          {pledged.toLocaleString()} {vocab.pledgeLabel} · {completed.toLocaleString()}{' '}
          {vocab.completeLabel} sur {target.toLocaleString()}
        </p>
      </CardContent>
    </Card>
  )
}
