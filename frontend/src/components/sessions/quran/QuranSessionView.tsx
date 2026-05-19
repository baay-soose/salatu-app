import { useMemo, useState } from 'react'
import { LogOut, Users } from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import {
  useCompleteJuz,
  useReleaseJuz,
  useReserveJuz,
  useUncompleteJuz,
} from '@/hooks/useSessions'
import type { PrayerSessionDetail } from '@/api/types'
import { Button } from '@/components/ui/button'
import { CountTrigger } from '@/components/shared/CountTrigger'
import { LeaveSessionDialog } from '@/components/sessions/LeaveSessionDialog'
import { JuzGrid } from './JuzGrid'
import { JuzLegend } from './JuzLegend'
import { KhatmProgressBadge } from './KhatmProgressBadge'
import { QuranParticipantsSheet } from './QuranParticipantsSheet'
import { QuranStatsBlock } from './QuranStatsBlock'
import { ReservationBar } from './ReservationBar'

interface QuranSessionViewProps {
  session: PrayerSessionDetail
}

export function QuranSessionView({ session }: QuranSessionViewProps) {
  const { user } = useAuth()
  const [selectedKhatm, setSelectedKhatm] = useState(1)
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [participantsOpen, setParticipantsOpen] = useState(false)
  const [leaveOpen, setLeaveOpen] = useState(false)

  const uniqueParticipantCount = useMemo(() => {
    const seen = new Set<string>()
    for (const a of session.juz_assignments) {
      if (a.user_id !== null) seen.add(a.user_id)
    }
    return seen.size
  }, [session.juz_assignments])

  const { mutateAsync: reserveJuz, isPending: isReserving } = useReserveJuz(session.id)
  const { mutateAsync: releaseJuz } = useReleaseJuz(session.id)
  const { mutateAsync: completeJuz } = useCompleteJuz(session.id)
  const { mutateAsync: uncompleteJuz } = useUncompleteJuz(session.id)

  const isActive = session.status === 'active'
  const khatmRepetitions = session.khatm_repetitions ?? 1

  const myActiveJuz = useMemo(
    () => session.juz_assignments.filter((j) => j.user_id === user?.id && !j.session_left_at),
    [session.juz_assignments, user?.id],
  )
  const myCompletedJuzCount = myActiveJuz.filter((j) => j.completed).length
  const myUncompletedJuzCount = myActiveJuz.filter((j) => !j.completed).length
  const showLeaveButton = isActive && (session.my_juz_count ?? 0) > 0

  const byKhatm = new Map<number, typeof session.juz_assignments>()
  for (const a of session.juz_assignments) {
    if (!byKhatm.has(a.repetition_index)) byKhatm.set(a.repetition_index, [])
    byKhatm.get(a.repetition_index)!.push(a)
  }

  const currentAssignments = byKhatm.get(selectedKhatm) ?? []

  function handleFreeClick(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  async function handleComplete(id: string) {
    if (!isActive) return
    await completeJuz([id])
  }

  async function handleUncomplete(id: string) {
    if (!isActive) return
    await uncompleteJuz([id])
  }

  async function handleRelease(id: string) {
    if (!isActive) return
    await releaseJuz([id])
  }

  async function handleReserve() {
    await reserveJuz(Array.from(selectedIds))
    setSelectedIds(new Set())
  }

  function handleTabChange(khatm: number) {
    setSelectedKhatm(khatm)
    setSelectedIds(new Set())
  }

  return (
    <div className="space-y-5 pb-20">
      <QuranStatsBlock
        juzTotal={session.juz_total ?? 0}
        juzReserved={session.juz_reserved ?? 0}
        juzCompleted={session.juz_completed ?? 0}
        khatmRepetitions={khatmRepetitions}
      />

      {khatmRepetitions > 1 && (
        <div className="flex flex-wrap gap-1.5">
          {Array.from({ length: khatmRepetitions }, (_, i) => i + 1).map((k) => {
            const kAssignments = byKhatm.get(k) ?? []
            const completed = kAssignments.filter((a) => a.completed).length
            return (
              <button
                key={k}
                type="button"
                onClick={() => handleTabChange(k)}
                className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                  selectedKhatm === k
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-muted text-muted-foreground hover:bg-muted/70'
                }`}
              >
                Khatm {k}{' '}
                <KhatmProgressBadge completed={completed} total={kAssignments.length} />
              </button>
            )
          })}
        </div>
      )}

      <JuzLegend />

      <JuzGrid
        assignments={currentAssignments}
        currentUserId={user?.id ?? ''}
        selectedIds={selectedIds}
        isActive={isActive}
        onFreeClick={handleFreeClick}
        onComplete={handleComplete}
        onUncomplete={handleUncomplete}
        onRelease={handleRelease}
      />

      <CountTrigger
        icon={Users}
        label="Participants"
        count={uniqueParticipantCount}
        description={`${uniqueParticipantCount} ${uniqueParticipantCount > 1 ? 'participants' : 'participant'}`}
        onClick={() => setParticipantsOpen(true)}
      />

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

      <ReservationBar
        count={selectedIds.size}
        isPending={isReserving}
        onConfirm={handleReserve}
        onCancel={() => setSelectedIds(new Set())}
      />

      <QuranParticipantsSheet
        open={participantsOpen}
        onOpenChange={setParticipantsOpen}
        sessionTitle={session.title}
        assignments={session.juz_assignments}
        currentUserId={user?.id ?? ''}
      />

      <LeaveSessionDialog
        open={leaveOpen}
        onOpenChange={setLeaveOpen}
        communityId={session.community_id}
        sessionId={session.id}
        sessionTitle={session.title}
        sessionType={session.session_type}
        reservedCount={myUncompletedJuzCount}
        completedCount={myCompletedJuzCount}
      />
    </div>
  )
}
