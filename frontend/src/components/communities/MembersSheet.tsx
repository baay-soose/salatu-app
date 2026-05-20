import { LogOut } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import type { CommunityDetail } from '@/api/types'
import { MemberRow } from './MemberRow'

interface MembersSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  community: CommunityDetail
  currentUserId: string
  isCurrentUserAdmin: boolean
  currentUserIsMember?: boolean
  onLeaveCommunity?: () => void
}

export function MembersSheet({
  open,
  onOpenChange,
  community,
  currentUserId,
  isCurrentUserAdmin,
  onLeaveCommunity,
}: MembersSheetProps) {
  const sorted = [...community.members].sort((a, b) => {
    if (a.role === 'admin' && b.role !== 'admin') return -1
    if (b.role === 'admin' && a.role !== 'admin') return 1
    return a.full_name.localeCompare(b.full_name, 'fr')
  })
  const count = sorted.length
  const adminCount = community.members.filter((m) => m.role === 'admin').length

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-md">
        <SheetHeader>
          <SheetTitle>Membres de {community.name}</SheetTitle>
          <SheetDescription>
            {count} {count > 1 ? 'personnes participent' : 'personne participe'} à cette
            communauté.
          </SheetDescription>
        </SheetHeader>

        <div className="mt-6 divide-y">
          {sorted.map((member) => (
            <MemberRow
              key={member.user_id}
              member={member}
              communityId={community.id}
              currentUserId={currentUserId}
              isCurrentUserAdmin={isCurrentUserAdmin}
              adminCount={adminCount}
            />
          ))}
        </div>

        {onLeaveCommunity && (
          <div className="mt-6 border-t pt-4">
            <Button
              variant="ghost"
              className="w-full gap-1.5 text-muted-foreground hover:bg-destructive/5 hover:text-destructive"
              onClick={onLeaveCommunity}
            >
              <LogOut className="h-4 w-4" />
              Quitter la communauté
            </Button>
            <p className="mt-1.5 text-center text-xs text-muted-foreground">
              Vos contributions resteront visibles dans les sessions où vous avez participé.
            </p>
          </div>
        )}
      </SheetContent>
    </Sheet>
  )
}
