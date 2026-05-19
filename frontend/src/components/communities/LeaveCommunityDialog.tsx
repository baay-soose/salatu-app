import { AlertTriangle, Info, UserCheck } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { useLeaveImpact, useLeaveCommunity, usePromoteMember } from '@/hooks/useCommunities'
import type { LeaveImpactResponse, PromotableMember } from '@/api/types'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  communityId: string
  communityName: string
}

function ReservationsBlock({ impact }: { impact: LeaveImpactResponse }) {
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

function PromotableMemberItem({
  member,
  communityId,
}: {
  member: PromotableMember
  communityId: string
}) {
  const { mutateAsync: promote, isPending } = usePromoteMember(communityId)

  return (
    <li className="flex items-center justify-between gap-3 rounded-md border px-3 py-2">
      <span className="text-sm font-medium truncate">{member.full_name}</span>
      <Button
        size="sm"
        variant="secondary"
        className="shrink-0 gap-1.5"
        disabled={isPending}
        onClick={() => promote(member.user_id)}
      >
        <UserCheck className="h-3.5 w-3.5" />
        {isPending ? 'Promotion…' : 'Promouvoir'}
      </Button>
    </li>
  )
}

function LastAdminBlock({
  impact,
  communityId,
}: {
  impact: LeaveImpactResponse
  communityId: string
}) {
  return (
    <div className="space-y-3">
      <div className="flex gap-2 rounded-md border border-amber-500/30 bg-amber-50/60 p-3 text-sm text-amber-800 dark:bg-amber-950/30 dark:text-amber-300">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
        <p>
          Vous êtes le seul administrateur. Promouvez un membre avant de quitter.
        </p>
      </div>
      {impact.promotable_members.length > 0 && (
        <ul className="space-y-2">
          {impact.promotable_members.map((m) => (
            <PromotableMemberItem key={m.user_id} member={m} communityId={communityId} />
          ))}
        </ul>
      )}
    </div>
  )
}

function SessionImpactsBlock({ impact }: { impact: LeaveImpactResponse }) {
  if (impact.session_impacts.length === 0) return null
  return (
    <div className="space-y-2">
      <div className="flex gap-2 rounded-md border bg-muted/40 p-3 text-sm text-muted-foreground">
        <Info className="mt-0.5 h-4 w-4 shrink-0" />
        <p>Vos contributions resteront visibles dans l'historique des sessions suivantes :</p>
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

function LastMemberBlock() {
  return (
    <div className="flex gap-2 rounded-md border border-amber-500/30 bg-amber-50/60 p-3 text-sm text-amber-800 dark:bg-amber-950/30 dark:text-amber-300">
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
      <p>
        Vous êtes le seul membre. Quitter rendra cette communauté inactive.
      </p>
    </div>
  )
}

export function LeaveCommunityDialog({ open, onOpenChange, communityId, communityName }: Props) {
  const { data: impact, isLoading } = useLeaveImpact(communityId, open)
  const { mutateAsync: leave, isPending: isLeaving } = useLeaveCommunity()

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
            Vous n'aurez plus accès aux sessions de <strong>{communityName}</strong>.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 py-1">
          {isLoading && (
            <p className="text-sm text-muted-foreground">Vérification en cours…</p>
          )}

          {impact && impact.blocking_reason === 'active_reservations' && (
            <ReservationsBlock impact={impact} />
          )}

          {impact && impact.blocking_reason === 'admin' && (
            <LastAdminBlock impact={impact} communityId={communityId} />
          )}

          {impact && impact.can_leave && impact.community_becomes_inactive && (
            <LastMemberBlock />
          )}

          {impact && impact.can_leave && <SessionImpactsBlock impact={impact} />}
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
