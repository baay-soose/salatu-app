import { apiClient } from './client'
import type {
  Community,
  CommunityDetail,
  CommunityMember,
  CreateCommunityRequest,
  JoinCommunityRequest,
  LeaveImpactResponse,
  UpdateCommunityRequest,
} from './types'

export const communitiesApi = {
  list: () =>
    apiClient.get<Community[]>('/communities').then((r) => r.data),

  get: (id: string) =>
    apiClient.get<CommunityDetail>(`/communities/${id}`).then((r) => r.data),

  create: (data: CreateCommunityRequest) =>
    apiClient.post<Community>('/communities', data).then((r) => r.data),

  update: (id: string, data: UpdateCommunityRequest) =>
    apiClient.patch<Community>(`/communities/${id}`, data).then((r) => r.data),

  join: (data: JoinCommunityRequest) =>
    apiClient.post<Community>('/communities/join', data).then((r) => r.data),

  leaveImpact: (communityId: string) =>
    apiClient.get<LeaveImpactResponse>(`/communities/${communityId}/leave-impact`).then((r) => r.data),

  leave: (communityId: string) =>
    apiClient.post<LeaveImpactResponse>(`/communities/${communityId}/leave`).then((r) => r.data),

  delete: (communityId: string) =>
    apiClient.delete<void>(`/communities/${communityId}`),

  removeMember: (communityId: string, userId: string) =>
    apiClient.delete<void>(`/communities/${communityId}/members/${userId}`),

  promoteMember: (communityId: string, userId: string) =>
    apiClient.post<CommunityMember>(`/communities/${communityId}/members/${userId}/promote`).then((r) => r.data),

  demoteMember: (communityId: string, userId: string) =>
    apiClient.post<CommunityMember>(`/communities/${communityId}/members/${userId}/demote`).then((r) => r.data),
}

export function extractErrorMessage(err: unknown, fallback: string): string {
  const e = err as { response?: { data?: { detail?: string } } }
  return e?.response?.data?.detail ?? fallback
}
