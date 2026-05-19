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
}

export function MembersSheet({
  open,
  onOpenChange,
  community,
  currentUserId,
  isCurrentUserAdmin,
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
      </SheetContent>
    </Sheet>
  )
}
