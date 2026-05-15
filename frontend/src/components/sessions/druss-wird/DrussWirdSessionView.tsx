import { useState } from 'react'
import { Target } from 'lucide-react'
import { usePledge, useUpdateProgress } from '@/hooks/useSessions'
import { getArabicForDhikr, getSessionVocabulary } from '@/lib/sessionPresets'
import type { ContributionSummary, PrayerSessionDetail } from '@/api/types'
import { CollectiveProgressBar } from '@/components/sessions/CollectiveProgressBar'
import { MyContributionCard } from '@/components/sessions/MyContributionCard'
import { PledgeDialog } from '@/components/sessions/PledgeDialog'
import { ProgressDialog } from '@/components/sessions/ProgressDialog'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { DrussWirdHeader } from './DrussWirdHeader'

function getInitials(name: string): string {
  return name
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('')
}

interface MembersListProps {
  contributions: ContributionSummary[]
  completeLabel: string
  pledgeLabel: string
}

function MembersContributionList({ contributions, completeLabel, pledgeLabel }: MembersListProps) {
  if (contributions.length === 0) {
    return (
      <Card>
        <CardContent className="py-8 text-center text-sm text-muted-foreground">
          Soyez le premier à vous engager dans cette session.
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium">
          Participants · {contributions.length}
        </CardTitle>
      </CardHeader>
      <CardContent className="divide-y px-4">
        {contributions.map((c) => {
          const pct =
            c.reserved_count > 0
              ? Math.round((c.completed_count / c.reserved_count) * 100)
              : 0
          return (
            <div key={c.user_id} className="flex items-center gap-3 py-3">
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
        })}
        <p className="pt-2 text-xs text-muted-foreground">
          {pledgeLabel} / {completeLabel}
        </p>
      </CardContent>
    </Card>
  )
}

interface DrussWirdSessionViewProps {
  session: PrayerSessionDetail
}

export function DrussWirdSessionView({ session }: DrussWirdSessionViewProps) {
  const [pledgeOpen, setPledgeOpen] = useState(false)
  const [progressOpen, setProgressOpen] = useState(false)

  const vocab = getSessionVocabulary(session.session_type as 'druss' | 'wird')
  const arabicText =
    session.session_type === 'wird' ? getArabicForDhikr(session.content_name) : null

  const { mutateAsync: pledge, isPending: isPledging } = usePledge(session.id)
  const { mutateAsync: updateProgress, isPending: isUpdating } = useUpdateProgress(session.id)

  const myContribution = session.my_contribution
  const available =
    (session.target_count ?? 0) -
    (session.total_pledged ?? 0) +
    (myContribution?.reserved_count ?? 0)

  return (
    <div className="space-y-6">
      <DrussWirdHeader session={session} arabicText={arabicText} />

      {/* Collective progress */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <Target className="h-5 w-5 text-primary" />
            Progression collective
            {session.target_count != null && (
              <span className="ml-auto text-sm font-normal text-muted-foreground">
                objectif {session.target_count.toLocaleString()} {vocab.unitPlural}
              </span>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <CollectiveProgressBar
            targetCount={session.target_count ?? 0}
            totalReserved={session.total_pledged ?? 0}
            totalCompleted={session.total_completed ?? 0}
            completionPercentage={session.completion_percentage}
            completeLabel={vocab.completeLabel}
            pledgedLabel={vocab.pledgeLabel}
          />
        </CardContent>
      </Card>

      {/* My contribution */}
      <MyContributionCard
        myContribution={myContribution ?? undefined}
        sessionStatus={session.status}
        onPledge={() => setPledgeOpen(true)}
        onUpdateProgress={() => setProgressOpen(true)}
      />

      {/* Members list */}
      <MembersContributionList
        contributions={session.contributions}
        completeLabel={vocab.completeLabel}
        pledgeLabel={vocab.pledgeLabel}
      />

      <PledgeDialog
        open={pledgeOpen}
        onOpenChange={setPledgeOpen}
        available={available}
        currentPledge={myContribution?.reserved_count}
        isPending={isPledging}
        unitPlural={vocab.unitPlural}
        onSubmit={async (count) => {
          await pledge(count)
        }}
      />

      {myContribution && (
        <ProgressDialog
          open={progressOpen}
          onOpenChange={setProgressOpen}
          pledged={myContribution.reserved_count}
          currentCompleted={myContribution.completed_count}
          isPending={isUpdating}
          unitPlural={vocab.unitPlural}
          completeLabel={vocab.completeLabel}
          onSubmit={async (count) => {
            await updateProgress(count)
          }}
        />
      )}
    </div>
  )
}
