import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { vi, describe, it, expect, beforeEach } from 'vitest'
import { QuranSessionView } from '@/components/sessions/quran/QuranSessionView'
import type { PrayerSessionDetail } from '@/api/types'

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

vi.mock('@/hooks/useAuth', () => ({
  useAuth: vi.fn(() => ({ user: { id: 'u1', email: 'a@b.com', full_name: 'Admin', created_at: '' } })),
}))

const mockReserve = vi.fn()
const mockRelease = vi.fn()
const mockComplete = vi.fn()
const mockUncomplete = vi.fn()

vi.mock('@/hooks/useSessions', () => ({
  useReserveJuz: vi.fn(() => ({ mutateAsync: mockReserve, isPending: false })),
  useReleaseJuz: vi.fn(() => ({ mutateAsync: mockRelease, isPending: false })),
  useCompleteJuz: vi.fn(() => ({ mutateAsync: mockComplete, isPending: false })),
  useUncompleteJuz: vi.fn(() => ({ mutateAsync: mockUncomplete, isPending: false })),
  useLeaveSession: vi.fn(() => ({ mutateAsync: vi.fn(), isPending: false })),
}))

function makeAssignments(count = 30, repIndex = 1) {
  return Array.from({ length: count }, (_, i) => ({
    id: `juz-${repIndex}-${i + 1}`,
    juz_number: i + 1,
    repetition_index: repIndex,
    user_id: null as string | null,
    user_full_name: null as string | null,
    completed: false,
    reserved_at: null,
    completed_at: null,
  }))
}

const BASE_SESSION: PrayerSessionDetail = {
  id: 'sess-1',
  community_id: 'comm-1',
  session_type: 'quran',
  title: 'Khatm Ramadan',
  content_name: null,
  target_count: null,
  khatm_repetitions: 1,
  deadline: null,
  status: 'active',
  created_by: 'u1',
  created_at: new Date().toISOString(),
  creator: null,
  total_pledged: null,
  total_completed: null,
  completion_percentage: 0,
  contributions: [],
  juz_total: 30,
  juz_reserved: 0,
  juz_completed: 0,
  juz_assignments: makeAssignments(30),
  my_contribution: null,
  my_juz_count: null,
}

describe('QuranSessionView', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockReserve.mockResolvedValue([])
    mockRelease.mockResolvedValue(undefined)
    mockComplete.mockResolvedValue([])
  })

  it('affiche le bloc de stats', () => {
    render(<QuranSessionView session={BASE_SESSION} />)
    expect(screen.getByText('complétés')).toBeInTheDocument()
    expect(screen.getByText('réservés')).toBeInTheDocument()
    expect(screen.getByText('libres')).toBeInTheDocument()
  })

  it('affiche les 30 cellules', () => {
    render(<QuranSessionView session={BASE_SESSION} />)
    expect(screen.getAllByRole('button', { name: /juz \d+/i })).toHaveLength(30)
  })

  it('la barre de réservation est masquée par défaut', () => {
    render(<QuranSessionView session={BASE_SESSION} />)
    expect(screen.queryByText(/réserver \d+ juz/i)).not.toBeInTheDocument()
  })

  it('sélectionner un juz fait apparaître la barre de réservation', async () => {
    render(<QuranSessionView session={BASE_SESSION} />)
    await userEvent.click(screen.getByLabelText('Juz 1'))
    expect(await screen.findByText(/réserver 1 juz/i)).toBeInTheDocument()
  })

  it('annuler masque la barre de réservation', async () => {
    render(<QuranSessionView session={BASE_SESSION} />)
    await userEvent.click(screen.getByLabelText('Juz 1'))
    await screen.findByText(/réserver 1 juz/i)
    await userEvent.click(screen.getByRole('button', { name: /annuler/i }))
    await waitFor(() => {
      expect(screen.queryByText(/réserver \d+ juz/i)).not.toBeInTheDocument()
    })
  })

  it('confirmer la réservation appelle useReserveJuz', async () => {
    render(<QuranSessionView session={BASE_SESSION} />)
    await userEvent.click(screen.getByLabelText('Juz 3'))
    await screen.findByText(/réserver 1 juz/i)
    await userEvent.click(screen.getByRole('button', { name: /réserver 1 juz/i }))
    await waitFor(() => {
      expect(mockReserve).toHaveBeenCalledWith(['juz-1-3'])
    })
  })

  it('sélectionner plusieurs juz met à jour le compteur', async () => {
    render(<QuranSessionView session={BASE_SESSION} />)
    await userEvent.click(screen.getByLabelText('Juz 1'))
    await userEvent.click(screen.getByLabelText('Juz 2'))
    await userEvent.click(screen.getByLabelText('Juz 3'))
    expect(await screen.findByText(/3 juz sélectionnés/i)).toBeInTheDocument()
  })

  it("cliquer sur un juz 'mine' ouvre le menu puis 'Marquer complété' appelle completeJuz", async () => {
    const assignments = makeAssignments(30)
    assignments[0] = { ...assignments[0], user_id: 'u1', completed: false }
    render(<QuranSessionView session={{ ...BASE_SESSION, juz_assignments: assignments }} />)
    await userEvent.click(screen.getByLabelText('Juz 1, pris, options'))
    await userEvent.click(await screen.findByText('Marquer complété'))
    await waitFor(() => {
      expect(mockComplete).toHaveBeenCalledWith(['juz-1-1'])
    })
  })

  it("cliquer sur un juz 'mine-completed' ouvre le menu avec 2 options", async () => {
    const assignments = makeAssignments(30)
    assignments[0] = { ...assignments[0], user_id: 'u1', completed: true }
    render(<QuranSessionView session={{ ...BASE_SESSION, juz_assignments: assignments }} />)
    await userEvent.click(screen.getByLabelText('Juz 1 complété, options'))
    expect(await screen.findByText('Annuler la complétion')).toBeInTheDocument()
    expect(screen.getByText('Libérer le juz')).toBeInTheDocument()
  })

  it('affiche les onglets de khatm pour khatm_repetitions > 1', () => {
    const session = {
      ...BASE_SESSION,
      khatm_repetitions: 2,
      juz_total: 60,
      juz_assignments: [...makeAssignments(30, 1), ...makeAssignments(30, 2)],
    }
    render(<QuranSessionView session={session} />)
    expect(screen.getByText(/khatm 1/i)).toBeInTheDocument()
    expect(screen.getByText(/khatm 2/i)).toBeInTheDocument()
  })

  it("changer d'onglet de khatm efface la sélection", async () => {
    const session = {
      ...BASE_SESSION,
      khatm_repetitions: 2,
      juz_total: 60,
      juz_assignments: [...makeAssignments(30, 1), ...makeAssignments(30, 2)],
    }
    render(<QuranSessionView session={session} />)
    await userEvent.click(screen.getByLabelText('Juz 1'))
    await screen.findByText(/réserver 1 juz/i)
    await userEvent.click(screen.getByRole('button', { name: /khatm 2/i }))
    await waitFor(() => {
      expect(screen.queryByText(/réserver \d+ juz/i)).not.toBeInTheDocument()
    })
  })

  it('ne montre pas les onglets pour 1 seul khatm', () => {
    render(<QuranSessionView session={BASE_SESSION} />)
    expect(screen.queryByText(/khatm 1/i)).not.toBeInTheDocument()
  })
})
