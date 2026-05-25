// Types TS correspondant aux schémas Pydantic du backend

export interface User {
  id: string
  email: string
  full_name: string
  email_verified: boolean
  created_at: string
}

export type MemberRole = 'admin' | 'membre'

export interface Community {
  id: string
  name: string
  description: string | null
  admin_id: string | null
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
  left_at?: string | null
}

export interface CommunityDetail extends Community {
  members: CommunityMember[]
}

export type SessionStatus = 'active' | 'complete' | 'archived'
export type SessionType = 'quran' | 'druss' | 'wird'

// Payloads de création (discriminés par session_type)
export interface QuranSessionCreate {
  session_type: 'quran'
  title: string
  khatm_repetitions: number
  deadline?: string | null
}

export interface DrussSessionCreate {
  session_type: 'druss'
  title: string
  content_name: string
  target_count: number
  deadline?: string | null
}

export interface WirdSessionCreate {
  session_type: 'wird'
  title: string
  content_name: string
  target_count: number
  deadline?: string | null
}

export type PrayerSessionCreate = QuranSessionCreate | DrussSessionCreate | WirdSessionCreate

export interface SessionCreator {
  user_id: string
  full_name: string
}

// Lecture — liste
export interface PrayerSession {
  id: string
  community_id: string
  session_type: SessionType
  title: string
  status: SessionStatus
  deadline: string | null
  created_by: string | null
  created_at: string
  khatm_repetitions: number | null
  content_name: string | null
  target_count: number | null
  creator: SessionCreator | null
}

export interface ContributionRead {
  id: string
  session_id: string
  user_id: string
  reserved_count: number
  completed_count: number
  updated_at: string
}

export interface ContributionSummary {
  user_id: string
  full_name: string
  reserved_count: number
  completed_count: number
  left_at?: string | null          // community-level left_at
  session_left_at?: string | null  // session-level left_at
}

export interface JuzAssignmentRead {
  id: string
  juz_number: number
  repetition_index: number
  user_id: string | null
  user_full_name: string | null
  completed: boolean
  reserved_at: string | null
  completed_at: string | null
  user_left_at?: string | null      // community-level
  session_left_at?: string | null   // session-level
}

// Lecture — détail
export interface PrayerSessionDetail extends PrayerSession {
  // Stats DRUSS/WIRD
  total_pledged: number | null
  total_completed: number | null
  completion_percentage: number
  contributions: ContributionSummary[]
  // Stats QURAN
  juz_total: number | null
  juz_reserved: number | null
  juz_completed: number | null
  juz_assignments: JuzAssignmentRead[]
  // Propre au membre connecté
  my_contribution: ContributionRead | null
  my_juz_count: number | null
}

// Notifications
export type NotificationType =
  | 'member_promoted'
  | 'new_admin'
  | 'session_created'
  | 'objective_reached'
  | 'milestone_50'
  | 'milestone_75'
  | 'new_member'
  | 'member_removed'
  | 'session_closed'

export interface Notification {
  id: string
  type: NotificationType
  title: string
  body: string
  link: string | null
  read_at: string | null
  created_at: string
}

export interface NotificationListResponse {
  notifications: Notification[]
  total: number
  unread_count: number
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

export interface EmailNotVerifiedDetail {
  code: 'EMAIL_NOT_VERIFIED'
  message: string
  email: string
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

export interface UpdateCommunityRequest {
  name?: string
  description?: string
}

export interface UpdateSessionRequest {
  title?: string
  content_name?: string
  target_count?: number
  deadline?: string | null
}

export interface BlockingReservation {
  session_id: string
  session_title: string
  reserved_count: number    // pending (blocking) count
  completed_count: number
  session_type: 'quran' | 'druss' | 'wird'
}

export interface LeaveSessionResponse {
  session_id: string
  session_type: 'quran' | 'druss' | 'wird'
  preserved_count: number
  preserved_label: string
  released_count: number
  released_label: string
}

export interface SessionImpact {
  session_id: string
  session_title: string
  reserved_count: number
  completed_count: number
}

export interface PromotableMember {
  user_id: string
  full_name: string
  joined_at: string
}

export interface LeaveImpactResponse {
  can_leave: boolean
  blocking_reason: 'admin' | 'active_reservations' | null
  active_reservations: BlockingReservation[]
  session_impacts: SessionImpact[]
  is_last_admin: boolean
  is_last_member: boolean
  promotable_members: PromotableMember[]
  community_becomes_inactive: boolean
}
