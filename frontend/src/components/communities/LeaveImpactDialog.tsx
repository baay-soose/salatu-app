import { useEffect } from 'react'
import { AlertTriangle, Info } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { useLeaveImpact, useLeaveCommunity } from '@/hooks/useCommunities'
import type { LeaveImpactResponse } from '@/api/types'

interface LeaveImpactDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  communityId: string
  communityName: string
}

function BlockingMessage({ impact }: { impact: LeaveImpactResponse }) {
  if (impact.blocking_reason === 'admin') {
    return (
      <div className="flex gap-2 rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
        <p>
          Vous êtes le seul administrateur. Promouvez un autre membre avant de quitter.
        </p>
      </div>
    )
  }
  if (impact.blocking_reason === 'active_reservations') {
    return (
      <div className="space-y-2">
        <div className="flex gap-2 rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            Vous avez des engagements non complétés dans{' '}
            {impact.active_reservations.length > 1
              ? `${impact.active_reservations.length} sessions`
              : 'une session'}
            . Complétez-les ou retirez votre engagement avant de quitter.
          </p>
        </div>
        <ul className="space-y-1 pl-1 text-sm text-muted-foreground">
          {impact.active_reservations.map((r) => (
            <li key={r.session_id} className="flex items-center justify-between gap-2">
              <span className="truncate">{r.session_title}</span>
              <span className="shrink-0 tabular-nums">{r.reserved_count} restant(s)</span>
            </li>
          ))}
        </ul>
      </div>
    )
  }
  return null
}

function ImpactList({ impact }: { impact: LeaveImpactResponse }) {
  if (impact.session_impacts.length === 0) return null
  return (
    <div className="space-y-2">
      <div className="flex gap-2 rounded-md border bg-muted/40 p-3 text-sm text-muted-foreground">
        <Info className="mt-0.5 h-4 w-4 shrink-0" />
        <p>
          Vos contributions resteront visibles dans l'historique des sessions suivantes :
        </p>
      </div>
      <ul className="space-y-1 pl-1 text-sm text-muted-foreground">
        {impact.session_impacts.map((s) => (
          <li key={s.session_id} className="flex items-center justify-between gap-2">
            <span className="truncate">{s.session_title}</span>
            <span className="shrink-0 tabular-nums">
              {s.completed_count}/{s.reserved_count}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function LeaveImpactDialog({
  open,
  onOpenChange,
  communityId,
  communityName,
}: LeaveImpactDialogProps) {
  const { data: impact, isLoading } = useLeaveImpact(communityId, open)
  const { mutateAsync: leave, isPending: isLeaving } = useLeaveCommunity()

  useEffect(() => {
    if (!open) return
  }, [open])

  const handleLeave = async () => {
    try {
      await leave(communityId)
    } catch {
      // error handled in hook
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Quitter cette communauté ?</DialogTitle>
          <DialogDescription>
            Vous n'aurez plus accès aux sessions de{' '}
            <strong>{communityName}</strong>.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 py-1">
          {isLoading && (
            <p className="text-sm text-muted-foreground">Vérification en cours…</p>
          )}
          {impact && !impact.can_leave && <BlockingMessage impact={impact} />}
          {impact && impact.can_leave && <ImpactList impact={impact} />}
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isLeaving}
          >
            Annuler
          </Button>
          <Button
            variant="destructive"
            onClick={handleLeave}
            disabled={isLeaving || isLoading || (impact != null && !impact.can_leave)}
          >
            {isLeaving ? 'Départ…' : 'Quitter'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
