import {
  BookOpenCheck,
  Clock,
  ShieldCheck,
  Target,
  TrendingUp,
  UserMinus,
  UserPlus,
  type LucideIcon,
} from 'lucide-react'
import type { NotificationType } from '@/api/types'

export function getNotificationIcon(type: NotificationType): LucideIcon {
  switch (type) {
    case 'member_promoted':
    case 'new_admin':
      return ShieldCheck
    case 'session_created':
      return BookOpenCheck
    case 'objective_reached':
      return Target
    case 'milestone_50':
    case 'milestone_75':
      return TrendingUp
    case 'new_member':
      return UserPlus
    case 'member_removed':
      return UserMinus
    case 'session_closed':
      return Clock
    default:
      return BookOpenCheck
  }
}
