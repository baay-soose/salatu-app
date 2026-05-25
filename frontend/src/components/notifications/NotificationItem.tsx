import type { Notification } from '@/api/types'
import { formatRelativeTime } from '@/lib/format'
import { getNotificationIcon } from './notificationIcons'

type Props = {
  notification: Notification
  onClick: () => void
}

export function NotificationItem({ notification, onClick }: Props) {
  const isUnread = notification.read_at === null
  const Icon = getNotificationIcon(notification.type)

  return (
    <button
      onClick={onClick}
      className={`w-full text-left px-4 py-3 border-b border-slate-100 dark:border-slate-700/50 last:border-0 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors ${
        isUnread ? 'bg-emerald-50/40 dark:bg-slate-800/30' : ''
      }`}
    >
      <div className="flex items-start gap-3">
        <div className="shrink-0 mt-0.5 w-8 h-8 rounded-full bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center">
          <Icon className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
            {notification.title}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-2">
            {notification.body}
          </p>
          <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
            {formatRelativeTime(notification.created_at)}
          </p>
        </div>
        {isUnread && (
          <div className="shrink-0 w-2 h-2 bg-emerald-500 rounded-full mt-1.5" />
        )}
      </div>
    </button>
  )
}
