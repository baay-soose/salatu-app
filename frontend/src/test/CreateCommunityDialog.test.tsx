import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { vi, describe, it, expect, beforeEach } from 'vitest'
import { CreateCommunityDialog } from '@/components/communities/CreateCommunityDialog'

vi.mock('sonner', () => ({ toast: { error: vi.fn(), success: vi.fn() } }))
vi.mock('@/api/communities', () => ({
  communitiesApi: { create: vi.fn(), list: vi.fn() },
  extractErrorMessage: vi.fn((_, f) => f),
}))

function renderDialog(open = true, onOpenChange = vi.fn()) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter>
        <CreateCommunityDialog open={open} onOpenChange={onOpenChange} />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('CreateCommunityDialog', () => {
  beforeEach(() => vi.clearAllMocks())

  it('affiche le champ nom', () => {
    renderDialog()
    expect(screen.getByLabelText(/nom/i)).toBeInTheDocument()
  })

  it('affiche une erreur si le nom est trop court', async () => {
    renderDialog()
    await userEvent.type(screen.getByLabelText(/^nom/i), 'AB')
    await userEvent.click(screen.getByRole('button', { name: /créer$/i }))
    await waitFor(() => {
      expect(screen.getByText(/au moins 3 caractères/i)).toBeInTheDocument()
    })
  })

  it('appelle create avec les bonnes données', async () => {
    const { communitiesApi } = await import('@/api/communities')
    vi.mocked(communitiesApi.create).mockResolvedValueOnce({
      id: '1', name: 'Famille', description: null, admin_id: 'u1',
      invitation_code: 'ABCDEFGH', created_at: new Date().toISOString(),
      current_user_role: 'admin', member_count: 1,
    })
    vi.mocked(communitiesApi.list).mockResolvedValue([])

    const onOpenChange = vi.fn()
    renderDialog(true, onOpenChange)

    await userEvent.type(screen.getByLabelText(/^nom/i), 'Famille Diallo')
    await userEvent.click(screen.getByRole('button', { name: /créer$/i }))

    await waitFor(() => {
      expect(communitiesApi.create).toHaveBeenCalledWith({
        name: 'Famille Diallo',
        description: undefined,
      })
    })
  })
})
