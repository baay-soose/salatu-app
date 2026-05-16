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
}

export function ParticipantsSheet({
  open,
  onOpenChange,
  sessionName,
  contributions,
  pledgeLabel,
  completeLabel,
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
      </SheetContent>
    </Sheet>
  )
}
