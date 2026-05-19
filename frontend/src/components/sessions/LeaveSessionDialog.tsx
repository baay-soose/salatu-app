import { Check, Undo2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { useLeaveSession } from '@/hooks/useSessions'
import { getSessionVocabulary } from '@/lib/sessionPresets'
import type { SessionType } from '@/api/types'

interface LeaveSessionDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  communityId: string
  sessionId: string
  sessionTitle: string
  sessionType: SessionType
  reservedCount: number    // pending (unreserved) amount or total reserved for quran
  completedCount: number
}

export function LeaveSessionDialog({
  open,
  onOpenChange,
  communityId,
  sessionId,
  sessionTitle,
  sessionType,
  reservedCount,
  completedCount,
}: LeaveSessionDialogProps) {
  const { mutateAsync: leave, isPending } = useLeaveSession(communityId, sessionId)
  const vocab = getSessionVocabulary(sessionType)

  const preserved = completedCount
  const released = reservedCount   // pending = reserved - completed (already computed by caller)

  const handleConfirm = async () => {
    try {
      await leave()
      onOpenChange(false)
    } catch {
      // error handled in hook
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Quitter « {sessionTitle} » ?</DialogTitle>
          <DialogDescription>
            Vous allez quitter cette session. Voici ce qui se passera :
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 py-2">
          {preserved > 0 && (
            <div className="flex items-start gap-3 rounded-md border bg-emerald-50/60 p-3 dark:bg-emerald-950/20">
              <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              <div className="text-sm">
                <p className="font-medium text-emerald-800 dark:text-emerald-300">
                  {preserved.toLocaleString()} {preserved > 1 ? vocab.unitPlural : vocab.unitSingular}{' '}
                  {vocab.completeLabel} → <strong>préservé{preserved > 1 ? 's' : ''}</strong>
                </p>
                <p className="mt-0.5 text-emerald-700/80 dark:text-emerald-400/80 text-xs">
                  Votre nom restera visible dans l'historique.
                </p>
              </div>
            </div>
          )}

          {released > 0 && (
            <div className="flex items-start gap-3 rounded-md border bg-amber-50/60 p-3 dark:bg-amber-950/20">
              <Undo2 className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <div className="text-sm">
                <p className="font-medium text-amber-800 dark:text-amber-300">
                  {released.toLocaleString()} {released > 1 ? vocab.unitPlural : vocab.unitSingular}{' '}
                  restant{released > 1 ? 's' : ''} → <strong>libéré{released > 1 ? 's' : ''}</strong>
                </p>
                <p className="mt-0.5 text-amber-700/80 dark:text-amber-400/80 text-xs">
                  Disponibles pour les autres membres.
                </p>
              </div>
            </div>
          )}

          <p className="text-xs text-muted-foreground">
            Vous pourrez rejoindre à nouveau cette session plus tard si vous le souhaitez.
          </p>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isPending}>
            Annuler
          </Button>
          <Button variant="destructive" onClick={handleConfirm} disabled={isPending}>
            {isPending ? 'Départ…' : 'Confirmer le départ'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
