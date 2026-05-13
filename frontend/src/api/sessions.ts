import type {
  ContributionSummary,
  CreateSessionRequest,
  PrayerSession,
  PrayerSessionDetail,
  UpdateSessionRequest,
} from './types'
import { apiClient } from './client'
export { parseApiError } from './errors'

interface ContributionRead {
  reserved_count: number
  completed_count: number
}

export const sessionsApi = {
  list: (communityId: string): Promise<PrayerSession[]> =>
    apiClient.get(`/communities/${communityId}/sessions`).then((r) => r.data),

  get: (sessionId: string): Promise<PrayerSessionDetail> =>
    apiClient.get(`/sessions/${sessionId}`).then((r) => r.data),

  create: (communityId: string, data: CreateSessionRequest): Promise<PrayerSession> =>
    apiClient.post(`/communities/${communityId}/sessions`, data).then((r) => r.data),

  update: (sessionId: string, data: UpdateSessionRequest): Promise<PrayerSession> =>
    apiClient.patch(`/sessions/${sessionId}`, data).then((r) => r.data),

  delete: (sessionId: string): Promise<void> =>
    apiClient.delete(`/sessions/${sessionId}`).then((r) => r.data),

  close: (sessionId: string): Promise<PrayerSession> =>
    apiClient.post(`/sessions/${sessionId}/close`).then((r) => r.data),

  reserve: (sessionId: string, count: number): Promise<ContributionRead> =>
    apiClient.post(`/sessions/${sessionId}/reserve`, { count }).then((r) => r.data),

  updateProgress: (sessionId: string, completedCount: number): Promise<ContributionRead> =>
    apiClient
      .patch(`/sessions/${sessionId}/progress`, { completed_count: completedCount })
      .then((r) => r.data),
}

export type { ContributionRead, ContributionSummary }
