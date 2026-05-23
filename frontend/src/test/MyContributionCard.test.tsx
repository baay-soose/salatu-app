import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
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
  total_pledged: 200,
  total_completed: 50,
  completion_percentage: 5,
  contributions: [],
  juz_total: null,
  juz_reserved: null,
  juz_completed: null,
  juz_assignments: [],
  my_contribution: null,
  my_juz_count: null,
}

const vocab = getSessionVocabulary('wird')

describe('MyContributionCard', () => {
  beforeEach(() => vi.clearAllMocks())

  it("affiche le bouton M'engager si aucun engagement", () => {
    render(<MyContributionCard session={BASE} vocab={vocab} />)
    expect(screen.getByRole('button', { name: /m'engager/i })).toBeInTheDocument()
  })

  it("n'affiche pas le bouton M'engager si session clôturée", () => {
    render(<MyContributionCard session={{ ...BASE, status: 'complete' }} vocab={vocab} />)
    expect(screen.queryByRole('button', { name: /m'engager/i })).not.toBeInTheDocument()
  })

  it('affiche Modifier + Déclarer si engagement partiel', () => {
    const session = {
      ...BASE,
      my_contribution: {
        id: 'c1',
        session_id: 'sess-1',
        user_id: 'u1',
        reserved_count: 200,
        completed_count: 50,
        updated_at: new Date().toISOString(),
      },
    }
    render(<MyContributionCard session={session} vocab={vocab} />)
    expect(screen.getByRole('button', { name: /modifier/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /déclarer/i })).toBeInTheDocument()
  })

  it('affiche Mashallah + "Continuer à contribuer" si engagement complet', () => {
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
    expect(screen.getByText(/mashallah/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /continuer à contribuer/i })).toBeInTheDocument()
  })

  it('désactive "Continuer" si objectif communautaire plein', () => {
    const session = {
      ...BASE,
      target_count: 100,
      total_pledged: 100,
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
    expect(screen.getByRole('button', { name: /continuer à contribuer/i })).toBeDisabled()
  })

  it('ouvre le dialog au clic sur "Continuer à contribuer"', async () => {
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
    await userEvent.click(screen.getByRole('button', { name: /continuer à contribuer/i }))
    expect(await screen.findByRole('dialog')).toBeInTheDocument()
  })

  it("n'affiche pas les boutons Modifier/Déclarer sur session clôturée", () => {
    const session = {
      ...BASE,
      status: 'complete' as const,
      my_contribution: {
        id: 'c1',
        session_id: 'sess-1',
        user_id: 'u1',
        reserved_count: 200,
        completed_count: 50,
        updated_at: new Date().toISOString(),
      },
    }
    render(<MyContributionCard session={session} vocab={vocab} />)
    expect(screen.queryByRole('button', { name: /modifier/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /déclarer/i })).not.toBeInTheDocument()
  })
})
