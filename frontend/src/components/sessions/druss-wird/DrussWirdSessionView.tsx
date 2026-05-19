import { useState } from 'react'
import { LogOut, Users } from 'lucide-react'
import { getSessionVocabulary } from '@/lib/sessionPresets'
import type { PrayerSessionDetail } from '@/api/types'
import { Button } from '@/components/ui/button'
import { CountTrigger } from '@/components/shared/CountTrigger'
import { LeaveSessionDialog } from '@/components/sessions/LeaveSessionDialog'
import { DrussWirdHeader } from './DrussWirdHeader'
import { DrussWirdStatsBlock } from './DrussWirdStatsBlock'
import { MyContributionCard } from './MyContributionCard'
import { ParticipantsSheet } from './ParticipantsSheet'

interface DrussWirdSessionViewProps {
  session: PrayerSessionDetail
}

export function DrussWirdSessionView({ session }: DrussWirdSessionViewProps) {
  const [participantsOpen, setParticipantsOpen] = useState(false)
  const [leaveOpen, setLeaveOpen] = useState(false)

  const vocab = getSessionVocabulary(session.session_type)
  const activeParticipantCount = session.contributions.filter(c => !c.session_left_at).length

  const myContrib = session.my_contribution
  const showLeaveButton = session.status === 'active' && myContrib != null

  return (
    <div className="space-y-6">
      <DrussWirdHeader session={session} />
      <DrussWirdStatsBlock session={session} vocab={vocab} />
      <MyContributionCard session={session} vocab={vocab} />

      {showLeaveButton && (
        <div className="flex justify-center">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setLeaveOpen(true)}
            className="gap-1.5 text-muted-foreground hover:text-foreground"
          >
            <LogOut className="h-4 w-4" />
            Quitter cette session
          </Button>
        </div>
      )}

      <CountTrigger
        icon={Users}
        label="Participants"
        count={activeParticipantCount}
        description={`${activeParticipantCount} ${activeParticipantCount > 1 ? 'participants' : 'participant'}`}
        onClick={() => setParticipantsOpen(true)}
      />

      <ParticipantsSheet
        open={participantsOpen}
        onOpenChange={setParticipantsOpen}
        sessionName={session.content_name ?? ''}
        contributions={session.contributions}
        pledgeLabel={vocab.pledgeLabel}
        completeLabel={vocab.completeLabel}
      />

      {myContrib && (
        <LeaveSessionDialog
          open={leaveOpen}
          onOpenChange={setLeaveOpen}
          communityId={session.community_id}
          sessionId={session.id}
          sessionTitle={session.content_name ?? session.title}
          sessionType={session.session_type}
          reservedCount={myContrib.reserved_count - myContrib.completed_count}
          completedCount={myContrib.completed_count}
        />
      )}
    </div>
  )
}
