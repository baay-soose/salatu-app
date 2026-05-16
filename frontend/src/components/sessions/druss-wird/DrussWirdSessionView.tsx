import { useState } from 'react'
import { Target, Users } from 'lucide-react'
import { usePledge, useUpdateProgress } from '@/hooks/useSessions'
import { getArabicForDhikr, getSessionVocabulary } from '@/lib/sessionPresets'
import type { PrayerSessionDetail } from '@/api/types'
import { CollectiveProgressBar } from '@/components/sessions/CollectiveProgressBar'
import { MyContributionCard } from '@/components/sessions/MyContributionCard'
import { PledgeDialog } from '@/components/sessions/PledgeDialog'
import { ProgressDialog } from '@/components/sessions/ProgressDialog'
import { CountTrigger } from '@/components/shared/CountTrigger'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { DrussWirdHeader } from './DrussWirdHeader'
import { ParticipantsSheet } from './ParticipantsSheet'

interface DrussWirdSessionViewProps {
  session: PrayerSessionDetail
}

export function DrussWirdSessionView({ session }: DrussWirdSessionViewProps) {
  const [pledgeOpen, setPledgeOpen] = useState(false)
  const [progressOpen, setProgressOpen] = useState(false)
  const [participantsOpen, setParticipantsOpen] = useState(false)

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

  const participantCount = session.contributions.length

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

      {/* Participants trigger */}
      <CountTrigger
        icon={Users}
        label="Participants"
        count={participantCount}
        description={`${participantCount} ${participantCount > 1 ? 'participants' : 'participant'}`}
        onClick={() => setParticipantsOpen(true)}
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

      <ParticipantsSheet
        open={participantsOpen}
        onOpenChange={setParticipantsOpen}
        sessionName={session.content_name ?? ''}
        contributions={session.contributions}
        pledgeLabel={vocab.pledgeLabel}
        completeLabel={vocab.completeLabel}
      />
    </div>
  )
}
