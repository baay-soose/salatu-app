import { Loader2 } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import type { Notification } from '@/api/types'
import { useMarkAllAsRead, useMarkAsRead, useNotifications } from '@/hooks/useNotifications'
import { NotificationItem } from './NotificationItem'

type Props = {
  isOpen: boolean
  onClose: () => void
}

export function NotificationsDropdown({ isOpen, onClose }: Props) {
  const navigate = useNavigate()
  const { data, isLoading } = useNotifications(isOpen)
  const markAsRead = useMarkAsRead()
  const markAllAsRead = useMarkAllAsRead()

  const handleNotificationClick = async (notif: Notification) => {
    if (!notif.read_at) {
      await markAsRead.mutateAsync(notif.id)
    }
    if (notif.link) {
      navigate(notif.link)
    }
    onClose()
  }

  return (
    <div>
      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 dark:border-slate-700">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Notifications</h3>
        {data && data.unread_count > 0 && (
          <button
            onClick={() => markAllAsRead.mutate()}
            className="text-xs text-emerald-600 dark:text-emerald-400 hover:underline"
          >
            Tout marquer comme lu
          </button>
        )}
      </div>

      {isLoading && (
        <div className="flex justify-center py-10">
          <Loader2 className="w-5 h-5 animate-spin text-slate-400" />
        </div>
      )}

      {!isLoading && (!data || data.notifications.length === 0) && (
        <p className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
          Aucune notification pour le moment
        </p>
      )}

      {!isLoading && data && data.notifications.length > 0 && (
        <div>
          {data.notifications.map((notif) => (
            <NotificationItem
              key={notif.id}
              notification={notif}
              onClick={() => handleNotificationClick(notif)}
            />
          ))}
        </div>
      )}
    </div>
  )
}
