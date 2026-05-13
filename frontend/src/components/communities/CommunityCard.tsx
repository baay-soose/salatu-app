import { Users } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import type { Community } from '@/api/types'

interface Props {
  community: Community
}

export function CommunityCard({ community }: Props) {
  const isAdmin = community.current_user_role === 'admin'

  return (
    <Link to={`/communities/${community.id}`} className="block group">
      <Card className="h-full transition-shadow hover:shadow-md cursor-pointer">
        <CardHeader className="pb-2">
          <div className="flex items-start justify-between gap-2">
            <CardTitle className="text-base leading-snug line-clamp-2">
              {community.name}
            </CardTitle>
            {isAdmin && (
              <Badge variant="secondary" className="shrink-0 text-xs">
                Admin
              </Badge>
            )}
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {community.description && (
            <p className="text-sm text-muted-foreground line-clamp-2">
              {community.description}
            </p>
          )}
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Users className="h-3.5 w-3.5" />
            <span>
              {community.member_count}{' '}
              {community.member_count === 1 ? 'membre' : 'membres'}
            </span>
          </div>
        </CardContent>
      </Card>
    </Link>
  )
}
