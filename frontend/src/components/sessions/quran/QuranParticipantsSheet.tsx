import { Check, LogOut } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import type { JuzAssignmentRead } from '@/api/types'

interface ParticipantStat {
  userId: string
  fullName: string
  reservedCount: number
  completedCount: number
  memberLeftAt: string | null
  sessionLeftAt: string | null
}

function aggregateParticipants(assignments: JuzAssignmentRead[]): ParticipantStat[] {
  const map = new Map<string, ParticipantStat>()
  for (const a of assignments) {
    if (a.user_id === null) continue
    if (!map.has(a.user_id)) {
      map.set(a.user_id, {
        userId: a.user_id,
        fullName: a.user_full_name ?? a.user_id,
        reservedCount: 0,
        completedCount: 0,
        memberLeftAt: a.user_left_at ?? null,
        sessionLeftAt: a.session_left_at ?? null,
      })
    }
    const stat = map.get(a.user_id)!
    stat.reservedCount++
    if (a.completed) stat.completedCount++
  }
  return Array.from(map.values()).sort(
    (a, b) => b.completedCount - a.completedCount || b.reservedCount - a.reservedCount,
  )
}

interface QuranParticipantsSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  sessionTitle: string
  assignments: JuzAssignmentRead[]
  currentUserId: string
  onLeaveSession?: () => void
}

export function QuranParticipantsSheet({
  open,
  onOpenChange,
  sessionTitle,
  assignments,
  currentUserId,
  onLeaveSession,
}: QuranParticipantsSheetProps) {
  const participants = aggregateParticipants(assignments)
  const count = participants.length
  const totalReserved = participants.reduce((s, p) => s + p.reservedCount, 0)
  const totalCompleted = participants.reduce((s, p) => s + p.completedCount, 0)

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-md">
        <SheetHeader>
          <SheetTitle>Participants · {sessionTitle}</SheetTitle>
          <SheetDescription>
            {count} {count > 1 ? 'participants' : 'participant'} dans cette session.
          </SheetDescription>
        </SheetHeader>

        {count === 0 ? (
          <p className="mt-8 text-center text-sm text-muted-foreground">
            Personne ne s'est encore engagé. Soyez le premier !
          </p>
        ) : (
          <div className="mt-6 divide-y">
            {participants.map((p) => {
              const isMe = p.userId === currentUserId
              const allDone = p.completedCount > 0 && p.completedCount === p.reservedCount
              const leftCommunity = p.memberLeftAt != null
              const leftSession = !leftCommunity && p.sessionLeftAt != null
              const dimmed = leftCommunity || leftSession
              return (
                <div
                  key={p.userId}
                  className={`flex items-center justify-between py-3 ${dimmed ? 'opacity-60' : ''}`}
                >
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium">
                      {p.fullName}
                      {isMe && (
                        <span className="ml-1 text-xs text-muted-foreground">(vous)</span>
                      )}
                    </span>
                    {leftCommunity ? (
                      <span className="rounded-sm bg-muted px-1 py-0.5 text-[10px] text-muted-foreground">
                        — parti
                      </span>
                    ) : leftSession ? (
                      <span className="rounded-sm bg-muted px-1 py-0.5 text-[10px] text-muted-foreground">
                        — a quitté la session
                      </span>
                    ) : (
                      allDone && <Check className="h-4 w-4 text-primary" />
                    )}
                  </div>
                  <span className="text-xs text-muted-foreground">
                    {p.completedCount}/{p.reservedCount} juz
                  </span>
                </div>
              )
            })}
          </div>
        )}

        {count > 0 && (
          <div className="mt-4 rounded-lg border bg-muted/30 p-3 text-xs text-muted-foreground">
            {totalReserved} juz réservés · {totalCompleted} complétés
          </div>
        )}

        {onLeaveSession && (
          <div className="mt-6 border-t pt-4">
            <Button
              variant="ghost"
              className="w-full gap-1.5 text-muted-foreground hover:bg-destructive/5 hover:text-destructive"
              onClick={onLeaveSession}
            >
              <LogOut className="h-4 w-4" />
              Quitter cette session
            </Button>
            <p className="mt-1.5 text-center text-xs text-muted-foreground">
              Votre nom restera visible dans l'historique des participants.
            </p>
          </div>
        )}
      </SheetContent>
    </Sheet>
  )
}
