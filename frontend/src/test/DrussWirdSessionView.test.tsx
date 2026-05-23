import { render, screen } from '@testing-library/react'
import { vi, describe, it, expect, beforeEach } from 'vitest'
import { DrussWirdSessionView } from '@/components/sessions/druss-wird/DrussWirdSessionView'
import type { PrayerSessionDetail } from '@/api/types'

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

const mockPledge = vi.fn()
const mockUpdateProgress = vi.fn()

vi.mock('@/hooks/useSessions', () => ({
  usePledge: vi.fn(() => ({ mutateAsync: mockPledge, isPending: false })),
  useUpdateProgress: vi.fn(() => ({ mutateAsync: mockUpdateProgress, isPending: false })),
  useLeaveSession: vi.fn(() => ({ mutateAsync: vi.fn(), isPending: false })),
}))

const BASE_SESSION: PrayerSessionDetail = {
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
  contributions: [
    { user_id: 'u2', full_name: 'Fatou Diallo', reserved_count: 200, completed_count: 80 },
    { user_id: 'u3', full_name: 'Ibrahima Ndiaye', reserved_count: 200, completed_count: 70 },
  ],
  juz_total: null,
  juz_reserved: null,
  juz_completed: null,
  juz_assignments: [],
  my_contribution: {
    id: 'c1',
    session_id: 'sess-1',
    user_id: 'u1',
    reserved_count: 300,
    completed_count: 100,
    updated_at: new Date().toISOString(),
  },
  my_juz_count: null,
}

describe('DrussWirdSessionView', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockPledge.mockResolvedValue({})
    mockUpdateProgress.mockResolvedValue({})
  })

  it('affiche le header avec le content_name pour Wird', () => {
    render(<DrussWirdSessionView session={BASE_SESSION} />)
    expect(screen.getByText('La ilaha illa Llah')).toBeInTheDocument()
    expect(screen.getByText('Dhikr')).toBeInTheDocument()
  })

  it('affiche le grand texte arabe pour Wird avec preset connu', () => {
    render(<DrussWirdSessionView session={BASE_SESSION} />)
    expect(document.querySelector('[lang="ar"]')).toBeTruthy()
    expect(screen.getByText('لا إله إلا الله')).toBeInTheDocument()
  })

  it("n'affiche pas de texte arabe pour Wird custom", () => {
    render(<DrussWirdSessionView session={{ ...BASE_SESSION, content_name: 'Ya Rabb' }} />)
    expect(document.querySelector('[lang="ar"]')).toBeNull()
  })

  it('affiche le vocabulaire adapté pour Wird ("récitations")', () => {
    render(<DrussWirdSessionView session={BASE_SESSION} />)
    expect(screen.getAllByText(/récitations/i).length).toBeGreaterThan(0)
  })

  it('affiche le header avec le content_name pour Druss', () => {
    const session: PrayerSessionDetail = {
      ...BASE_SESSION,
      session_type: 'druss',
      content_name: 'Tuhfatu',
    }
    render(<DrussWirdSessionView session={session} />)
    expect(screen.getByText('Tuhfatu')).toBeInTheDocument()
    expect(screen.getByText('Khassida')).toBeInTheDocument()
  })

  it('affiche le vocabulaire adapté pour Druss ("lectures")', () => {
    const session: PrayerSessionDetail = {
      ...BASE_SESSION,
      session_type: 'druss',
      content_name: 'Tuhfatu',
    }
    render(<DrussWirdSessionView session={session} />)
    expect(screen.getAllByText(/lectures/i).length).toBeGreaterThan(0)
  })

  it("n'affiche pas de texte arabe pour Druss", () => {
    const session: PrayerSessionDetail = {
      ...BASE_SESSION,
      session_type: 'druss',
      content_name: 'Tuhfatu',
    }
    render(<DrussWirdSessionView session={session} />)
    expect(document.querySelector('[lang="ar"]')).toBeNull()
  })

  it('affiche la progression collective', () => {
    render(<DrussWirdSessionView session={BASE_SESSION} />)
    expect(screen.getByText(/progression collective/i)).toBeInTheDocument()
  })

  it('affiche le déclencheur participants avec le bon compte', () => {
    render(<DrussWirdSessionView session={BASE_SESSION} />)
    expect(screen.getByText('Participants')).toBeInTheDocument()
    expect(screen.getByText('2 participants')).toBeInTheDocument()
  })

  it('affiche MyContributionCard avec les stats de ma contribution', () => {
    render(<DrussWirdSessionView session={BASE_SESSION} />)
    expect(screen.getByText(/100/)).toBeInTheDocument()
    expect(screen.getByText(/300/)).toBeInTheDocument()
  })

  it('affiche le CTA "M\'engager" quand pas de contribution', () => {
    render(<DrussWirdSessionView session={{ ...BASE_SESSION, my_contribution: null }} />)
    expect(screen.getByRole('button', { name: /m'engager/i })).toBeInTheDocument()
  })

  it('affiche "0 participant" dans le déclencheur quand aucun contributeur', () => {
    render(
      <DrussWirdSessionView
        session={{ ...BASE_SESSION, contributions: [], my_contribution: null }}
      />,
    )
    expect(screen.getByText('0 participant')).toBeInTheDocument()
  })
})
