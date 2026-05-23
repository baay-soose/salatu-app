import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { vi, describe, it, expect, beforeEach } from 'vitest'
import SessionDetailPage from '@/pages/SessionDetailPage'
import type { PrayerSessionDetail } from '@/api/types'

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() }, Toaster: () => null }))

vi.mock('@/hooks/useAuth', () => ({
  useAuth: vi.fn(() => ({ user: { id: 'u1', email: 'a@b.com', full_name: 'Admin', created_at: '' } })),
}))

vi.mock('@/hooks/useCommunities', () => ({
  useCommunity: vi.fn(() => ({ data: { current_user_role: 'admin', name: 'Famille' } })),
}))

vi.mock('@/hooks/useSessions', () => ({
  useSession: vi.fn(),
  usePledge: vi.fn(() => ({ mutateAsync: vi.fn(), isPending: false })),
  useUpdateProgress: vi.fn(() => ({ mutateAsync: vi.fn(), isPending: false })),
  useCloseSession: vi.fn(() => ({ mutateAsync: vi.fn(), isPending: false })),
  useUpdateSession: vi.fn(() => ({ mutateAsync: vi.fn(), isPending: false })),
  useDeleteSession: vi.fn(() => ({ mutateAsync: vi.fn(), isPending: false })),
  useReserveJuz: vi.fn(() => ({ mutateAsync: vi.fn(), isPending: false })),
  useReleaseJuz: vi.fn(() => ({ mutateAsync: vi.fn(), isPending: false })),
  useCompleteJuz: vi.fn(() => ({ mutateAsync: vi.fn(), isPending: false })),
  useUncompleteJuz: vi.fn(() => ({ mutateAsync: vi.fn(), isPending: false })),
  useLeaveSession: vi.fn(() => ({ mutateAsync: vi.fn(), isPending: false })),
}))

const MOCK_SESSION: PrayerSessionDetail = {
  id: 'sess-1',
  community_id: 'comm-1',
  session_type: 'wird',
  title: 'Ramadan 2026',
  content_name: 'Salatu alan-nabi',
  target_count: 10000,
  khatm_repetitions: null,
  deadline: null,
  status: 'active',
  created_by: 'u1',
  created_at: new Date().toISOString(),
  creator: null,
  total_pledged: 6000,
  total_completed: 3200,
  completion_percentage: 32,
  contributions: [
    { user_id: 'u1', full_name: 'Admin', reserved_count: 3000, completed_count: 1500 },
    { user_id: 'u2', full_name: 'Membre', reserved_count: 3000, completed_count: 1700 },
  ],
  juz_total: null,
  juz_reserved: null,
  juz_completed: null,
  juz_assignments: [],
  my_contribution: {
    id: 'c1',
    session_id: 'sess-1',
    user_id: 'u1',
    reserved_count: 3000,
    completed_count: 1500,
    updated_at: new Date().toISOString(),
  },
  my_juz_count: null,
}

function renderPage(sessionId = 'sess-1') {
  return render(
    <MemoryRouter initialEntries={[`/sessions/${sessionId}`]}>
      <Routes>
        <Route path="/sessions/:sessionId" element={<SessionDetailPage />} />
        <Route path="/" element={<div>Dashboard</div>} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('SessionDetailPage', () => {
  beforeEach(() => vi.clearAllMocks())

  it('affiche le squelette de chargement', async () => {
    const { useSession } = await import('@/hooks/useSessions')
    vi.mocked(useSession).mockReturnValue({
      data: undefined,
      isLoading: true,
      isError: false,
      error: null,
    } as never)

    renderPage()
    expect(screen.queryByText('Ramadan 2026')).not.toBeInTheDocument()
  })

  it('affiche un message 404 si la session est introuvable', async () => {
    const { useSession } = await import('@/hooks/useSessions')
    vi.mocked(useSession).mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: true,
      error: { response: { status: 404 } },
    } as never)

    renderPage()
    expect(screen.getByText(/session introuvable/i)).toBeInTheDocument()
  })

  it('affiche le titre, le type et la progression', async () => {
    const { useSession } = await import('@/hooks/useSessions')
    vi.mocked(useSession).mockReturnValue({
      data: MOCK_SESSION,
      isLoading: false,
      isError: false,
      error: null,
    } as never)

    renderPage()
    expect(screen.getByText('Ramadan 2026')).toBeInTheDocument()
    expect(screen.getByText(/Salatu alan-nabi/)).toBeInTheDocument()
    expect(screen.getByText(/progression collective/i)).toBeInTheDocument()
  })

  it('affiche le déclencheur participants avec le bon compte', async () => {
    const { useSession } = await import('@/hooks/useSessions')
    vi.mocked(useSession).mockReturnValue({
      data: MOCK_SESSION,
      isLoading: false,
      isError: false,
      error: null,
    } as never)

    renderPage()
    expect(screen.getByText('Participants')).toBeInTheDocument()
    expect(screen.getByText('2 participants')).toBeInTheDocument()
  })

  it("affiche le bouton Clôturer pour l'admin sur une session active", async () => {
    const { useSession } = await import('@/hooks/useSessions')
    vi.mocked(useSession).mockReturnValue({
      data: MOCK_SESSION,
      isLoading: false,
      isError: false,
      error: null,
    } as never)

    renderPage()
    expect(screen.getByRole('button', { name: /clôturer/i })).toBeInTheDocument()
  })

  it('affiche le bandeau de célébration si objectif atteint', async () => {
    const { useSession } = await import('@/hooks/useSessions')
    vi.mocked(useSession).mockReturnValue({
      data: { ...MOCK_SESSION, completion_percentage: 100 },
      isLoading: false,
      isError: false,
      error: null,
    } as never)

    renderPage()
    expect(screen.getByText(/objectif atteint/i)).toBeInTheDocument()
  })

  it("n'affiche pas le bouton Clôturer si la session est déjà clôturée", async () => {
    const { useSession } = await import('@/hooks/useSessions')
    vi.mocked(useSession).mockReturnValue({
      data: { ...MOCK_SESSION, status: 'complete' },
      isLoading: false,
      isError: false,
      error: null,
    } as never)

    renderPage()
    expect(screen.queryByRole('button', { name: /clôturer/i })).not.toBeInTheDocument()
  })

  it('affiche le type Wird dans le header', async () => {
    const { useSession } = await import('@/hooks/useSessions')
    vi.mocked(useSession).mockReturnValue({
      data: MOCK_SESSION,
      isLoading: false,
      isError: false,
      error: null,
    } as never)

    renderPage()
    expect(screen.getByText(/Wird/)).toBeInTheDocument()
  })

  it('affiche la vue Quran (stats block) pour une session Quran', async () => {
    const { useSession } = await import('@/hooks/useSessions')
    vi.mocked(useSession).mockReturnValue({
      data: {
        ...MOCK_SESSION,
        session_type: 'quran',
        content_name: null,
        target_count: null,
        khatm_repetitions: 1,
        juz_total: 30,
        juz_reserved: 0,
        juz_completed: 0,
        contributions: [],
        my_contribution: null,
      },
      isLoading: false,
      isError: false,
      error: null,
    } as never)

    renderPage()
    expect(screen.getByText('complétés')).toBeInTheDocument()
    expect(screen.getByText('réservés')).toBeInTheDocument()
  })
})
