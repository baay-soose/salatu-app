import { render, screen } from '@testing-library/react'
import { vi, describe, it, expect, beforeEach } from 'vitest'
import { MyContributionCard } from '@/components/sessions/druss-wird/MyContributionCard'
import { getSessionVocabulary } from '@/lib/sessionPresets'
import type { PrayerSessionDetail } from '@/api/types'

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

vi.mock('@/hooks/useSessions', () => ({
  usePledge: vi.fn(() => ({ mutateAsync: vi.fn(), isPending: false })),
  useUpdateProgress: vi.fn(() => ({ mutateAsync: vi.fn(), isPending: false })),
  useAddPledge: vi.fn(() => ({ mutateAsync: vi.fn(), isPending: false })),
}))

const BASE: PrayerSessionDetail = {
  id: 'sess-1',
  community_id: 'comm-1',
  session_type: 'wird',
  title: 'Wird du jeudi',
  content_name: 'La ilaha illa Llah',
  target_count: 1000,
  khatm_repetitions: null,
  deadline: null,
  status: 'active',
  created_by: 'u1',
  created_at: new Date().toISOString(),
  creator: null,
  total_pledged: 400,
  total_completed: 150,
  completion_percentage: 15,
  contributions: [],
  juz_total: null,
  juz_reserved: null,
  juz_completed: null,
  juz_assignments: [],
  my_contribution: null,
  my_juz_count: null,
}

const vocab = getSessionVocabulary('wird')

describe('druss-wird/MyContributionCard', () => {
  beforeEach(() => vi.clearAllMocks())

  it('affiche le CTA avec actionPledge quand pas de contribution', () => {
    render(<MyContributionCard session={BASE} vocab={vocab} />)
    expect(screen.getByRole('button', { name: /m'engager/i })).toBeInTheDocument()
  })

  it('affiche le titre vocab.myContributionTitle dans le CTA vide', () => {
    render(<MyContributionCard session={BASE} vocab={vocab} />)
    expect(screen.getByText('Mon engagement')).toBeInTheDocument()
  })

  it('affiche les stats quand une contribution existe', () => {
    const session = {
      ...BASE,
      my_contribution: {
        id: 'c1',
        session_id: 'sess-1',
        user_id: 'u1',
        reserved_count: 200,
        completed_count: 80,
        updated_at: new Date().toISOString(),
      },
    }
    render(<MyContributionCard session={session} vocab={vocab} />)
    expect(screen.getByText(/80/)).toBeInTheDocument()
    expect(screen.getByText(/200/)).toBeInTheDocument()
  })

  it("affiche le bouton d'action vocab.actionComplete quand contribué", () => {
    const session = {
      ...BASE,
      my_contribution: {
        id: 'c1',
        session_id: 'sess-1',
        user_id: 'u1',
        reserved_count: 200,
        completed_count: 80,
        updated_at: new Date().toISOString(),
      },
    }
    render(<MyContributionCard session={session} vocab={vocab} />)
    expect(screen.getByRole('button', { name: /déclarer/i })).toBeInTheDocument()
  })

  it('affiche "Engagement complet" quand completed >= reserved', () => {
    const session = {
      ...BASE,
      my_contribution: {
        id: 'c1',
        session_id: 'sess-1',
        user_id: 'u1',
        reserved_count: 100,
        completed_count: 100,
        updated_at: new Date().toISOString(),
      },
    }
    render(<MyContributionCard session={session} vocab={vocab} />)
    expect(screen.getByText(/engagement complet/i)).toBeInTheDocument()
  })

  it('adapte le vocabulaire pour Druss', () => {
    render(<MyContributionCard session={{ ...BASE, session_type: 'druss' }} vocab={getSessionVocabulary('druss')} />)
    expect(screen.getByText(/lecture/i)).toBeInTheDocument()
  })
})
