import type {
  ContributionRead,
  ContributionSummary,
  JuzAssignmentRead,
  LeaveSessionResponse,
  PrayerSession,
  PrayerSessionCreate,
  PrayerSessionDetail,
  UpdateSessionRequest,
} from './types'
import { apiClient } from './client'
export { parseApiError } from './errors'

export const sessionsApi = {
  list: (communityId: string): Promise<PrayerSession[]> =>
    apiClient.get(`/communities/${communityId}/sessions`).then((r) => r.data),

  get: (sessionId: string): Promise<PrayerSessionDetail> =>
    apiClient.get(`/sessions/${sessionId}`).then((r) => r.data),

  create: (communityId: string, data: PrayerSessionCreate): Promise<PrayerSession> =>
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

  reserveJuz: (sessionId: string, juzIds: string[]): Promise<JuzAssignmentRead[]> =>
    apiClient.post(`/sessions/${sessionId}/juz/reserve`, { juz_ids: juzIds }).then((r) => r.data),

  releaseJuz: (sessionId: string, juzIds: string[]): Promise<void> =>
    apiClient.post(`/sessions/${sessionId}/juz/release`, { juz_ids: juzIds }).then((r) => r.data),

  completeJuz: (sessionId: string, juzIds: string[]): Promise<JuzAssignmentRead[]> =>
    apiClient.post(`/sessions/${sessionId}/juz/complete`, { juz_ids: juzIds }).then((r) => r.data),

  uncompleteJuz: (sessionId: string, juzIds: string[]): Promise<JuzAssignmentRead[]> =>
    apiClient.post(`/sessions/${sessionId}/juz/uncomplete`, { juz_ids: juzIds }).then((r) => r.data),

  addPledge: (sessionId: string, additionalCount: number): Promise<ContributionRead> =>
    apiClient
      .post(`/sessions/${sessionId}/pledge/add`, { additional_count: additionalCount })
      .then((r) => r.data),

  leaveSession: (sessionId: string): Promise<LeaveSessionResponse> =>
    apiClient.post(`/sessions/${sessionId}/leave`).then((r) => r.data),
}

export type { ContributionRead, ContributionSummary }
