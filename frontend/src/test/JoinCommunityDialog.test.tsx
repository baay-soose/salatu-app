import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { vi, describe, it, expect, beforeEach } from 'vitest'
import { JoinCommunityDialog } from '@/components/communities/JoinCommunityDialog'

vi.mock('sonner', () => ({ toast: { error: vi.fn(), success: vi.fn() } }))
vi.mock('@/api/communities', () => ({
  communitiesApi: { join: vi.fn(), list: vi.fn() },
  extractErrorMessage: vi.fn((_, f) => f),
}))

function renderDialog(open = true) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter>
        <JoinCommunityDialog open={open} onOpenChange={vi.fn()} />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('JoinCommunityDialog', () => {
  beforeEach(() => vi.clearAllMocks())

  it('normalise le code en majuscules et retire les espaces', async () => {
    const { communitiesApi } = await import('@/api/communities')
    vi.mocked(communitiesApi.join).mockResolvedValueOnce({
      id: '1', name: 'Comm', description: null, admin_id: 'u1',
      invitation_code: 'ABCDEFGH', created_at: new Date().toISOString(),
      current_user_role: 'membre', member_count: 2,
    })
    vi.mocked(communitiesApi.list).mockResolvedValue([])

    renderDialog()
    await userEvent.type(screen.getByLabelText(/code/i), 'abcd efgh')
    await userEvent.click(screen.getByRole('button', { name: /rejoindre$/i }))

    await waitFor(() => {
      expect(communitiesApi.join).toHaveBeenCalledWith({
        invitation_code: 'ABCDEFGH',
      })
    })
  })

  it('affiche une erreur si le champ est vide', async () => {
    renderDialog()
    await userEvent.click(screen.getByRole('button', { name: /rejoindre$/i }))
    await waitFor(() => {
      expect(screen.getByText(/requis/i)).toBeInTheDocument()
    })
  })
})
