import { LogOut } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import type { ContributionSummary } from '@/api/types'
import { ContributionRow } from './ContributionRow'

interface ParticipantsSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  sessionName: string
  contributions: ContributionSummary[]
  pledgeLabel: string
  completeLabel: string
  onLeaveSession?: () => void
}

export function ParticipantsSheet({
  open,
  onOpenChange,
  sessionName,
  contributions,
  pledgeLabel,
  completeLabel,
  onLeaveSession,
}: ParticipantsSheetProps) {
  const sorted = [...contributions].sort((a, b) => b.completed_count - a.completed_count)
  const count = sorted.length

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-md">
        <SheetHeader>
          <SheetTitle>Participants · {sessionName}</SheetTitle>
          <SheetDescription>
            {count} {count > 1 ? 'participants' : 'participant'} dans cette session.
          </SheetDescription>
        </SheetHeader>

        {count === 0 ? (
          <p className="mt-8 text-center text-sm text-muted-foreground">
            Soyez le premier à vous engager dans cette session.
          </p>
        ) : (
          <div className="mt-6 divide-y">
            {sorted.map((c) => (
              <ContributionRow key={c.user_id} contribution={c} />
            ))}
          </div>
        )}

        {count > 0 && (
          <p className="mt-2 text-xs text-muted-foreground">
            {pledgeLabel} / {completeLabel}
          </p>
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
