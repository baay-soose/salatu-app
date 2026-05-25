import { apiClient } from './client'
import type { NotificationListResponse } from './types'

export const notificationsApi = {
  getMyNotifications: (limit = 20, offset = 0): Promise<NotificationListResponse> =>
    apiClient.get(`/notifications/me`, { params: { limit, offset } }).then((r) => r.data),

  getUnreadCount: (): Promise<{ unread_count: number }> =>
    apiClient.get(`/notifications/me/unread-count`).then((r) => r.data),

  markAsRead: (notificationId: string): Promise<{ message: string }> =>
    apiClient.post(`/notifications/${notificationId}/read`).then((r) => r.data),

  markAllAsRead: (): Promise<{ marked_count: number }> =>
    apiClient.post(`/notifications/mark-all-read`).then((r) => r.data),
}
