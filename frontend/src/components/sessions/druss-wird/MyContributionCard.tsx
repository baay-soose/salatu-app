import { useState } from 'react'
import { Check, Edit, Heart, Plus } from 'lucide-react'
import { usePledge, useUpdateProgress } from '@/hooks/useSessions'
import type { PrayerSessionDetail } from '@/api/types'
import type { SessionVocab } from '@/lib/sessionPresets'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { PledgeDialog } from '@/components/sessions/PledgeDialog'
import { ProgressDialog } from '@/components/sessions/ProgressDialog'
import { ContinueContributingDialog } from './ContinueContributingDialog'

interface MyContributionCardProps {
  session: PrayerSessionDetail
  vocab: SessionVocab
}

export function MyContributionCard({ session, vocab }: MyContributionCardProps) {
  const [pledgeOpen, setPledgeOpen] = useState(false)
  const [progressOpen, setProgressOpen] = useState(false)
  const [continueOpen, setContinueOpen] = useState(false)

  const { mutateAsync: pledge, isPending: isPledging } = usePledge(session.id)
  const { mutateAsync: updateProgress, isPending: isUpdating } = useUpdateProgress(session.id)

  const myContribution = session.my_contribution
  const isActive = session.status === 'active'
  const available =
    (session.target_count ?? 0) -
    (session.total_pledged ?? 0) +
    (myContribution?.reserved_count ?? 0)

  if (!myContribution) {
    return (
      <>
        <Card className="border-primary/20 bg-primary/5">
          <CardContent className="flex flex-col items-center gap-4 py-8 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
              <Heart className="h-6 w-6 text-primary" />
            </div>
            <div>
              <p className="font-medium">{vocab.myContributionTitle}</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Chaque {vocab.unitSingular} compte pour atteindre l'objectif collectif.
              </p>
            </div>
            {isActive && (
              <Button onClick={() => setPledgeOpen(true)} className="gap-2">
                <Plus className="h-4 w-4" />
                {vocab.actionPledge}
              </Button>
            )}
          </CardContent>
        </Card>

        <PledgeDialog
          open={pledgeOpen}
          onOpenChange={setPledgeOpen}
          available={available}
          isPending={isPledging}
          unitPlural={vocab.unitPlural}
          onSubmit={async (count) => {
            await pledge(count)
          }}
        />
      </>
    )
  }

  const { reserved_count, completed_count } = myContribution
  const isComplete = completed_count >= reserved_count && reserved_count > 0
  const progressPct = reserved_count > 0 ? Math.round((completed_count / reserved_count) * 100) : 0
  const communityHasRoom = (session.target_count ?? 0) - (session.total_pledged ?? 0) > 0

  if (isComplete) {
    return (
      <>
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
            <p className="text-sm font-medium text-emerald-700">
              {completed_count.toLocaleString()} / {reserved_count.toLocaleString()}{' '}
              {vocab.completeLabel}
            </p>
            <div className="rounded-lg border border-emerald-200 bg-emerald-100 p-3 text-center">
              <p className="text-sm font-medium text-emerald-900">
                Mashallah, vous avez complété votre engagement
              </p>
            </div>
            {isActive && (
              <Button
                onClick={() => setContinueOpen(true)}
                className="w-full"
                disabled={!communityHasRoom}
                title={!communityHasRoom ? "L'objectif communautaire est atteint" : undefined}
              >
                Continuer à contribuer
              </Button>
            )}
          </CardContent>
        </Card>
        <ContinueContributingDialog
          open={continueOpen}
          onOpenChange={setContinueOpen}
          session={session}
          vocab={vocab}
        />
      </>
    )
  }

  return (
    <>
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm font-medium">{vocab.myContributionTitle}</CardTitle>
            {isActive && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setPledgeOpen(true)}
                className="h-7 gap-1 text-xs"
              >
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
              aria-label={`${progressPct}% ${vocab.completeLabel}`}
            >
              <div
                className="h-full rounded-full bg-primary transition-all duration-500"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <p className="text-sm text-muted-foreground">
              <span className="font-semibold text-foreground">
                {completed_count.toLocaleString()}
              </span>
              {' / '}
              {reserved_count.toLocaleString()}
              {' '}
              {vocab.completeLabel}
              <span className="ml-2 font-medium text-primary">({progressPct}%)</span>
            </p>
          </div>

          {isActive && (
            <Button onClick={() => setProgressOpen(true)} className="w-full gap-2">
              <Check className="h-4 w-4" />
              {vocab.actionComplete}
            </Button>
          )}
        </CardContent>
      </Card>

      <PledgeDialog
        open={pledgeOpen}
        onOpenChange={setPledgeOpen}
        available={available}
        currentPledge={reserved_count}
        isPending={isPledging}
        unitPlural={vocab.unitPlural}
        onSubmit={async (count) => {
          await pledge(count)
        }}
      />

      <ProgressDialog
        open={progressOpen}
        onOpenChange={setProgressOpen}
        pledged={reserved_count}
        currentCompleted={completed_count}
        isPending={isUpdating}
        unitPlural={vocab.unitPlural}
        completeLabel={vocab.completeLabel}
        onSubmit={async (count) => {
          await updateProgress(count)
        }}
      />
    </>
  )
}
