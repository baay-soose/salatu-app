import { useState } from 'react'
import { Users } from 'lucide-react'
import { getSessionVocabulary } from '@/lib/sessionPresets'
import type { PrayerSessionDetail } from '@/api/types'
import { CountTrigger } from '@/components/shared/CountTrigger'
import { DrussWirdHeader } from './DrussWirdHeader'
import { DrussWirdStatsBlock } from './DrussWirdStatsBlock'
import { MyContributionCard } from './MyContributionCard'
import { ParticipantsSheet } from './ParticipantsSheet'

interface DrussWirdSessionViewProps {
  session: PrayerSessionDetail
}

export function DrussWirdSessionView({ session }: DrussWirdSessionViewProps) {
  const [participantsOpen, setParticipantsOpen] = useState(false)

  const vocab = getSessionVocabulary(session.session_type)
  const participantCount = session.contributions.length

  return (
    <div className="space-y-6">
      <DrussWirdHeader session={session} />
      <DrussWirdStatsBlock session={session} vocab={vocab} />
      <MyContributionCard session={session} vocab={vocab} />

      <CountTrigger
        icon={Users}
        label="Participants"
        count={participantCount}
        description={`${participantCount} ${participantCount > 1 ? 'participants' : 'participant'}`}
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
    </div>
  )
}
