import type {
  ContributionSummary,
  CreateSessionRequest,
  PrayerSession,
  PrayerSessionDetail,
} from './types'
import { apiClient } from './client'
export { parseApiError } from './errors'

interface ContributionRead {
  reserved_count: number
  completed_count: number
}

export const sessionsApi = {
  list: (communityId: string): Promise<PrayerSession[]> =>
    apiClient.get(`/api/v1/communities/${communityId}/sessions`).then((r) => r.data),

  get: (sessionId: string): Promise<PrayerSessionDetail> =>
    apiClient.get(`/api/v1/sessions/${sessionId}`).then((r) => r.data),

  create: (communityId: string, data: CreateSessionRequest): Promise<PrayerSession> =>
    apiClient.post(`/api/v1/communities/${communityId}/sessions`, data).then((r) => r.data),

  close: (sessionId: string): Promise<PrayerSession> =>
    apiClient.post(`/api/v1/sessions/${sessionId}/close`).then((r) => r.data),

  reserve: (sessionId: string, count: number): Promise<ContributionRead> =>
    apiClient.post(`/api/v1/sessions/${sessionId}/reserve`, { count }).then((r) => r.data),

  updateProgress: (sessionId: string, completedCount: number): Promise<ContributionRead> =>
    apiClient
      .patch(`/api/v1/sessions/${sessionId}/progress`, { completed_count: completedCount })
      .then((r) => r.data),
}

export type { ContributionRead, ContributionSummary }
