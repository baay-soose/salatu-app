// Types TS correspondant aux schémas Pydantic du backend

export interface User {
  id: string
  email: string
  nom_complet: string
  created_at: string
}

export interface Community {
  id: string
  nom: string
  description: string | null
  code_invitation: string
  created_at: string
  member_count: number
  user_role: 'admin' | 'member'
}

export interface CommunityMember {
  user_id: string
  nom_complet: string
  email: string
  role: 'admin' | 'member'
  joined_at: string
}

export type SessionStatus = 'active' | 'complete' | 'archivee'

export interface PrayerSession {
  id: string
  community_id: string
  titre: string
  type_priere: string
  objectif_total: number
  deadline: string | null
  status: SessionStatus
  created_by: string | null
  created_at: string
}

export interface ContributionSummary {
  user_id: string
  nom_complet: string
  montant_reserve: number
  montant_complete: number
}

export interface PrayerSessionDetail extends PrayerSession {
  total_reserve: number
  total_complete: number
  pourcentage: number
  contributions: ContributionSummary[]
}

export interface Contribution {
  id: string
  session_id: string
  user_id: string
  montant_reserve: number
  montant_complete: number
  updated_at: string
}

// Réponses API Auth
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
  nom_complet: string
  email: string
  password: string
}

// Payload des formulaires
export interface ReserveRequest {
  montant: number
}

export interface ProgressRequest {
  montant_complete: number
}

export interface CreateCommunityRequest {
  nom: string
  description?: string
}

export interface JoinCommunityRequest {
  code_invitation: string
}

export interface CreateSessionRequest {
  titre: string
  type_priere: string
  objectif_total: number
  deadline?: string
}
