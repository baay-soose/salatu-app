import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { vi, describe, it, expect, beforeEach } from 'vitest'
import { LeaveSessionDialog } from '@/components/sessions/LeaveSessionDialog'

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

const mockLeave = vi.fn()

vi.mock('@/hooks/useSessions', () => ({
  useLeaveSession: vi.fn(() => ({ mutateAsync: mockLeave, isPending: false })),
}))

const DEFAULT_PROPS = {
  open: true,
  onOpenChange: vi.fn(),
  communityId: 'comm-1',
  sessionId: 'sess-1',
  sessionTitle: 'Wird du jeudi',
  sessionType: 'wird' as const,
  reservedCount: 50,
  completedCount: 100,
}

describe('LeaveSessionDialog', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockLeave.mockResolvedValue({})
  })

  it('affiche le titre de la session', () => {
    render(<LeaveSessionDialog {...DEFAULT_PROPS} />)
    expect(screen.getByText(/Wird du jeudi/)).toBeInTheDocument()
  })

  it('affiche le bloc "préservé" quand completedCount > 0', () => {
    render(<LeaveSessionDialog {...DEFAULT_PROPS} />)
    expect(screen.getByText(/préservé/i)).toBeInTheDocument()
    expect(screen.getByText(/100/)).toBeInTheDocument()
  })

  it('affiche le bloc "libéré" quand reservedCount > 0', () => {
    render(<LeaveSessionDialog {...DEFAULT_PROPS} />)
    expect(screen.getByText(/libéré/i)).toBeInTheDocument()
    expect(screen.getByText(/50/)).toBeInTheDocument()
  })

  it("n'affiche pas le bloc préservé quand completedCount = 0", () => {
    render(<LeaveSessionDialog {...DEFAULT_PROPS} completedCount={0} />)
    expect(screen.queryByText(/préservé/i)).not.toBeInTheDocument()
  })

  it("n'affiche pas le bloc libéré quand reservedCount = 0", () => {
    render(<LeaveSessionDialog {...DEFAULT_PROPS} reservedCount={0} />)
    expect(screen.queryByText(/libéré/i)).not.toBeInTheDocument()
  })

  it('appelle leave et ferme la dialog au confirm', async () => {
    const onOpenChange = vi.fn()
    render(<LeaveSessionDialog {...DEFAULT_PROPS} onOpenChange={onOpenChange} />)
    await userEvent.click(screen.getByRole('button', { name: /confirmer le départ/i }))
    await waitFor(() => {
      expect(mockLeave).toHaveBeenCalledOnce()
      expect(onOpenChange).toHaveBeenCalledWith(false)
    })
  })

  it('ferme la dialog sans appeler leave au clic Annuler', async () => {
    const onOpenChange = vi.fn()
    render(<LeaveSessionDialog {...DEFAULT_PROPS} onOpenChange={onOpenChange} />)
    await userEvent.click(screen.getByRole('button', { name: /annuler/i }))
    expect(mockLeave).not.toHaveBeenCalled()
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })

  it('utilise le vocabulaire Druss ("lectures")', () => {
    render(<LeaveSessionDialog {...DEFAULT_PROPS} sessionType="druss" />)
    expect(screen.getByRole('dialog')).toHaveTextContent(/lectures/i)
  })
})
