import { useState } from 'react'
import { MoreHorizontal, ShieldCheck, ShieldMinus, Trash2 } from 'lucide-react'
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useDemoteMember, usePromoteMember, useRemoveMember } from '@/hooks/useCommunities'
import { avatarColorClass, initials } from '@/lib/avatarUtils'
import type { CommunityMember } from '@/api/types'

interface Props {
  member: CommunityMember
  communityId: string
  currentUserId: string
  isCurrentUserAdmin: boolean
  adminCount: number
}

export function MemberRow({
  member,
  communityId,
  currentUserId,
  isCurrentUserAdmin,
  adminCount,
}: Props) {
  const [removeOpen, setRemoveOpen] = useState(false)
  const { mutateAsync: remove, isPending: isRemoving } = useRemoveMember()
  const { mutateAsync: promote, isPending: isPromoting } = usePromoteMember(communityId)
  const { mutateAsync: demote, isPending: isDemoting } = useDemoteMember(communityId)

  const isSelf = member.user_id === currentUserId
  const isAdmin = member.role === 'admin'

  const canPromote = isCurrentUserAdmin && !isSelf && !isAdmin
  const canDemote = isCurrentUserAdmin && !isSelf && isAdmin && adminCount > 1
  const canRemove = isCurrentUserAdmin && !isSelf

  const showActions = canPromote || canDemote || canRemove

  const handleConfirmRemove = async () => {
    await remove({ communityId, userId: member.user_id })
    setRemoveOpen(false)
  }

  return (
    <>
      <div className="flex items-center justify-between py-2.5 px-1">
        <div className="flex items-center gap-3">
          <Avatar className="h-9 w-9">
            <AvatarFallback className={`text-xs font-medium ${avatarColorClass(member.user_id)}`}>
              {initials(member.full_name)}
            </AvatarFallback>
          </Avatar>

          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium leading-none">{member.full_name}</span>
              {isSelf && <span className="text-xs text-muted-foreground">(vous)</span>}
            </div>
            {isAdmin && (
              <Badge variant="secondary" className="mt-1 text-xs px-1.5 py-0">
                Admin
              </Badge>
            )}
          </div>
        </div>

        {showActions && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground">
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-44">
              {canPromote && (
                <DropdownMenuItem
                  disabled={isPromoting}
                  onClick={() => promote(member.user_id)}
                  className="gap-2"
                >
                  <ShieldCheck className="h-4 w-4" />
                  Promouvoir admin
                </DropdownMenuItem>
              )}
              {canDemote && (
                <DropdownMenuItem
                  disabled={isDemoting}
                  onClick={() => demote(member.user_id)}
                  className="gap-2"
                >
                  <ShieldMinus className="h-4 w-4" />
                  Rétrograder membre
                </DropdownMenuItem>
              )}
              {(canPromote || canDemote) && canRemove && <DropdownMenuSeparator />}
              {canRemove && (
                <DropdownMenuItem
                  className="gap-2 text-destructive focus:text-destructive"
                  onClick={() => setRemoveOpen(true)}
                >
                  <Trash2 className="h-4 w-4" />
                  Retirer
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>

      <Dialog open={removeOpen} onOpenChange={setRemoveOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Retirer ce membre ?</DialogTitle>
            <DialogDescription>
              <strong>{member.full_name}</strong> n'aura plus accès à cette communauté.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setRemoveOpen(false)}
              disabled={isRemoving}
            >
              Annuler
            </Button>
            <Button
              variant="destructive"
              onClick={handleConfirmRemove}
              disabled={isRemoving}
            >
              {isRemoving ? 'Retrait…' : 'Retirer'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
