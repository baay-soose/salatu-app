import { useState } from 'react'
import { Trash2 } from 'lucide-react'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { useRemoveMember } from '@/hooks/useCommunities'
import { avatarColorClass, initials } from '@/lib/avatarUtils'
import type { CommunityMember } from '@/api/types'

interface Props {
  member: CommunityMember
  communityId: string
  currentUserId: string
  isCurrentUserAdmin: boolean
}

export function MemberRow({ member, communityId, currentUserId, isCurrentUserAdmin }: Props) {
  const [confirmOpen, setConfirmOpen] = useState(false)
  const { mutateAsync, isPending } = useRemoveMember()

  const isSelf = member.user_id === currentUserId
  const canRemove = isCurrentUserAdmin && !isSelf

  const handleConfirmRemove = async () => {
    await mutateAsync({ communityId, userId: member.user_id })
    setConfirmOpen(false)
  }

  return (
    <>
      <div className="flex items-center justify-between py-2.5 px-1">
        <div className="flex items-center gap-3">
          <Avatar className="h-9 w-9">
            <AvatarFallback
              className={`text-xs font-medium ${avatarColorClass(member.user_id)}`}
            >
              {initials(member.nom_complet)}
            </AvatarFallback>
          </Avatar>

          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium leading-none">
                {member.nom_complet}
              </span>
              {isSelf && (
                <span className="text-xs text-muted-foreground">(vous)</span>
              )}
            </div>
            {member.role === 'admin' && (
              <Badge variant="secondary" className="mt-1 text-xs px-1.5 py-0">
                Admin
              </Badge>
            )}
          </div>
        </div>

        {canRemove && (
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-muted-foreground hover:text-destructive"
            onClick={() => setConfirmOpen(true)}
            title={`Retirer ${member.nom_complet}`}
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        )}
      </div>

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Retirer ce membre ?</DialogTitle>
            <DialogDescription>
              <strong>{member.nom_complet}</strong> n'aura plus accès à cette communauté.
              Cette action est irréversible.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setConfirmOpen(false)}
              disabled={isPending}
            >
              Annuler
            </Button>
            <Button
              variant="destructive"
              onClick={handleConfirmRemove}
              disabled={isPending}
            >
              {isPending ? 'Retrait…' : 'Retirer'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
