// Types TS correspondant aux schémas Pydantic du backend

export interface User {
  id: string
  email: string
  full_name: string
  created_at: string
}

export type MemberRole = 'admin' | 'membre'

export interface Community {
  id: string
  name: string
  description: string | null
  admin_id: string
  invitation_code: string
  created_at: string
  current_user_role: MemberRole
  member_count: number
}

export interface CommunityMember {
  user_id: string
  full_name: string
  role: MemberRole
  joined_at: string
}

export interface CommunityDetail extends Community {
  members: CommunityMember[]
}

export type SessionStatus = 'active' | 'complete' | 'archived'

export interface PrayerSession {
  id: string
  community_id: string
  title: string
  prayer_type: string
  target_count: number
  deadline: string | null
  status: SessionStatus
  created_by: string | null
  created_at: string
}

export interface ContributionSummary {
  user_id: string
  full_name: string
  reserved_count: number
  completed_count: number
}

export interface PrayerSessionDetail extends PrayerSession {
  total_reserved: number
  total_completed: number
  completion_percentage: number
  contributions: ContributionSummary[]
}

// Auth
export interface TokenPair {
  access_token: string
  refresh_token: string
  token_type: string
}

export interface LoginRequest {
  email: string
  password: string
}

export interface RegisterRequest {
  full_name: string
  email: string
  password: string
}

// Request payloads
export interface CreateCommunityRequest {
  name: string
  description?: string
}

export interface JoinCommunityRequest {
  invitation_code: string
}

export interface ReserveRequest {
  count: number
}

export interface ProgressRequest {
  completed_count: number
}

export interface CreateSessionRequest {
  title: string
  prayer_type: string
  target_count: number
  deadline?: string
}

export interface UpdateCommunityRequest {
  name?: string
  description?: string
}

export interface UpdateSessionRequest {
  title?: string
  prayer_type?: string
  target_count?: number
  deadline?: string | null
}
