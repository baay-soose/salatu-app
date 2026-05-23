import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { vi, describe, it, expect, beforeEach } from 'vitest'
import { ContinueContributingDialog } from '@/components/sessions/druss-wird/ContinueContributingDialog'
import { getSessionVocabulary } from '@/lib/sessionPresets'
import type { PrayerSessionDetail } from '@/api/types'

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

const mockAddPledge = vi.fn()

vi.mock('@/hooks/useSessions', () => ({
  useAddPledge: vi.fn(() => ({ mutateAsync: mockAddPledge, isPending: false })),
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
  total_pledged: 200,
  total_completed: 100,
  completion_percentage: 10,
  contributions: [],
  juz_total: null,
  juz_reserved: null,
  juz_completed: null,
  juz_assignments: [],
  my_contribution: null,
  my_juz_count: null,
}

const vocab = getSessionVocabulary('wird')

const defaultProps = {
  open: true,
  onOpenChange: vi.fn(),
  session: BASE_SESSION,
  vocab,
}

describe('ContinueContributingDialog', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockAddPledge.mockResolvedValue({})
  })

  it('affiche le nombre de récitations disponibles', () => {
    // available = target(1000) - total_pledged(200) = 800
    render(<ContinueContributingDialog {...defaultProps} />)
    expect(screen.getByText(/800/)).toBeInTheDocument()
    expect(screen.getByText(/disponibles/i)).toBeInTheDocument()
  })

  it("affiche le message d'avertissement si 0 disponible", () => {
    const session = { ...BASE_SESSION, target_count: 200, total_pledged: 200 }
    render(<ContinueContributingDialog {...defaultProps} session={session} />)
    expect(screen.getByText(/entièrement engagé/i)).toBeInTheDocument()
  })

  it('désactive Confirmer si le champ est vide', () => {
    render(<ContinueContributingDialog {...defaultProps} />)
    expect(screen.getByRole('button', { name: /confirmer/i })).toBeDisabled()
  })

  it('désactive Confirmer si la valeur dépasse le disponible', async () => {
    render(<ContinueContributingDialog {...defaultProps} />)
    await userEvent.type(screen.getByRole('spinbutton'), '900') // > 800
    expect(screen.getByRole('button', { name: /confirmer/i })).toBeDisabled()
  })

  it('active Confirmer pour une valeur valide', async () => {
    render(<ContinueContributingDialog {...defaultProps} />)
    await userEvent.type(screen.getByRole('spinbutton'), '50')
    expect(screen.getByRole('button', { name: /confirmer/i })).toBeEnabled()
  })

  it('appelle useAddPledge avec le bon montant au submit', async () => {
    render(<ContinueContributingDialog {...defaultProps} />)
    await userEvent.type(screen.getByRole('spinbutton'), '50')
    await userEvent.click(screen.getByRole('button', { name: /confirmer/i }))
    await waitFor(() => expect(mockAddPledge).toHaveBeenCalledWith(50))
  })

  it('ferme le dialog après submit réussi', async () => {
    const onOpenChange = vi.fn()
    render(<ContinueContributingDialog {...defaultProps} onOpenChange={onOpenChange} />)
    await userEvent.type(screen.getByRole('spinbutton'), '50')
    await userEvent.click(screen.getByRole('button', { name: /confirmer/i }))
    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false))
  })

  it('ferme le dialog au clic sur Annuler', async () => {
    const onOpenChange = vi.fn()
    render(<ContinueContributingDialog {...defaultProps} onOpenChange={onOpenChange} />)
    await userEvent.click(screen.getByRole('button', { name: /annuler/i }))
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })
})
