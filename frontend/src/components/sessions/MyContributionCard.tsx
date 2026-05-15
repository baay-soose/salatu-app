import { Check, Edit, Heart, Plus } from 'lucide-react'
import type { SessionStatus } from '@/api/types'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

interface ContributionData {
  reserved_count: number
  completed_count: number
}

interface Props {
  myContribution: ContributionData | undefined
  sessionStatus: SessionStatus
  onPledge: () => void
  onUpdateProgress: () => void
}

export function MyContributionCard({
  myContribution,
  sessionStatus,
  onPledge,
  onUpdateProgress,
}: Props) {
  const isActive = sessionStatus === 'active'

  if (!myContribution) {
    return (
      <Card className="border-primary/20 bg-primary/5">
        <CardContent className="flex flex-col items-center gap-4 py-8 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
            <Heart className="h-6 w-6 text-primary" />
          </div>
          <div>
            <p className="font-medium">Prenez votre part</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Chaque récitation compte pour atteindre l'objectif collectif.
            </p>
          </div>
          {isActive && (
            <Button onClick={onPledge} className="gap-2">
              <Plus className="h-4 w-4" />
              M'engager maintenant
            </Button>
          )}
        </CardContent>
      </Card>
    )
  }

  const { reserved_count, completed_count } = myContribution
  const isComplete = completed_count >= reserved_count && reserved_count > 0
  const progressPct = reserved_count > 0 ? Math.round((completed_count / reserved_count) * 100) : 0

  if (isComplete) {
    return (
      <Card className="border-emerald-200 bg-emerald-50">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-sm font-medium text-emerald-700">
            <Check className="h-4 w-4" />
            Engagement complet !
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div
            className="h-2 w-full overflow-hidden rounded-full bg-emerald-200"
            role="progressbar"
            aria-valuenow={100}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="100% complété"
          >
            <div className="h-full rounded-full bg-emerald-500" style={{ width: '100%' }} />
          </div>
          <p className="text-sm text-emerald-700 font-medium">
            {completed_count.toLocaleString()} / {reserved_count.toLocaleString()} complétées
          </p>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-medium">Mon engagement</CardTitle>
          {isActive && (
            <Button variant="ghost" size="sm" onClick={onPledge} className="gap-1 h-7 text-xs">
              <Edit className="h-3 w-3" />
              Modifier
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <div
            className="h-2 w-full overflow-hidden rounded-full bg-muted"
            role="progressbar"
            aria-valuenow={progressPct}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`${progressPct}% complété`}
          >
            <div
              className="h-full rounded-full bg-primary transition-all duration-500"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <p className="text-sm text-muted-foreground">
            <span className="font-semibold text-foreground">{completed_count.toLocaleString()}</span>
            {' / '}
            {reserved_count.toLocaleString()}
            {' complétées'}
            <span className="ml-2 text-primary font-medium">({progressPct}%)</span>
          </p>
        </div>

        {isActive && (
          <Button onClick={onUpdateProgress} className="w-full gap-2">
            <Check className="h-4 w-4" />
            Déclarer ma progression
          </Button>
        )}
      </CardContent>
    </Card>
  )
}
