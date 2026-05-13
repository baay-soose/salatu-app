import { Link } from 'react-router-dom'
import { CheckCircle2, Clock, Target } from 'lucide-react'
import type { PrayerSession } from '@/api/types'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'

const STATUS_LABEL: Record<PrayerSession['status'], string> = {
  active: 'Active',
  complete: 'Clôturée',
  archived: 'Archivée',
}

const STATUS_CLASS: Record<PrayerSession['status'], string> = {
  active: 'bg-emerald-100 text-emerald-700 hover:bg-emerald-100',
  complete: 'bg-blue-100 text-blue-700 hover:bg-blue-100',
  archived: 'bg-gray-100 text-gray-600 hover:bg-gray-100',
}

function formatDeadline(iso: string) {
  return new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' })
}

interface Props {
  session: PrayerSession
}

export function SessionCard({ session }: Props) {
  return (
    <Link to={`/sessions/${session.id}`} className="block group">
      <Card className="transition-shadow group-hover:shadow-md">
        <CardContent className="py-4 px-4 space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="font-medium truncate">{session.title}</p>
              <p className="text-sm text-muted-foreground truncate">{session.prayer_type}</p>
            </div>
            <Badge className={STATUS_CLASS[session.status]}>{STATUS_LABEL[session.status]}</Badge>
          </div>

          <div className="flex items-center gap-4 text-sm text-muted-foreground">
            <span className="flex items-center gap-1">
              <Target className="h-3.5 w-3.5" />
              {session.target_count.toLocaleString()}
            </span>
            {session.deadline && (
              <span className="flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" />
                {formatDeadline(session.deadline)}
              </span>
            )}
            {session.status === 'complete' && (
              <span className="flex items-center gap-1 text-blue-600">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Terminée
              </span>
            )}
          </div>
        </CardContent>
      </Card>
    </Link>
  )
}
