import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { vi, describe, it, expect, beforeEach } from 'vitest'
import CommunityDetailPage from '@/pages/CommunityDetailPage'
import type { CommunityDetail } from '@/api/types'

vi.mock('sonner', () => ({ toast: { error: vi.fn(), success: vi.fn() }, Toaster: () => null }))

vi.mock('@/api/auth', () => ({
  authApi: {
    me: vi.fn().mockResolvedValue({
      id: 'u1', email: 'a@b.com', full_name: 'Fatou Diallo', created_at: new Date().toISOString(),
    }),
  },
}))

vi.mock('@/api/client', () => ({
  apiClient: {}, saveTokens: vi.fn(), clearTokens: vi.fn(),
}))

vi.mock('@/api/communities', () => ({
  communitiesApi: { get: vi.fn(), leave: vi.fn(), removeMember: vi.fn() },
  extractErrorMessage: vi.fn((_, f) => f),
}))

const MOCK_DETAIL: CommunityDetail = {
  id: 'comm-1',
  name: 'Famille Diallo',
  description: 'Description de la communauté',
  admin_id: 'u1',
  invitation_code: 'ABCDEFGH',
  created_at: new Date().toISOString(),
  current_user_role: 'admin',
  member_count: 2,
  members: [
    { user_id: 'u1', full_name: 'Fatou Diallo', role: 'admin', joined_at: new Date().toISOString() },
    { user_id: 'u2', full_name: 'Moussa Diallo', role: 'membre', joined_at: new Date().toISOString() },
  ],
}

function renderDetail(communityId = 'comm-1') {
  localStorage.setItem('access_token', 'tok')
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter initialEntries={[`/communities/${communityId}`]}>
        <Routes>
          <Route path="/communities/:id" element={<CommunityDetailPage />} />
          <Route path="/" element={<div>Dashboard</div>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('CommunityDetailPage', () => {
  beforeEach(() => {
    localStorage.setItem('access_token', 'tok')
    vi.clearAllMocks()
  })

  it('affiche le nom de la communauté et la carte membres compacte', async () => {
    const { communitiesApi } = await import('@/api/communities')
    vi.mocked(communitiesApi.get).mockResolvedValueOnce(MOCK_DETAIL)

    renderDetail()
    await waitFor(() => {
      expect(screen.getByText('Famille Diallo')).toBeInTheDocument()
      expect(screen.getByText('2 personnes')).toBeInTheDocument()
    })
  })

  it('affiche les membres dans le sheet après clic sur la carte', async () => {
    const { communitiesApi } = await import('@/api/communities')
    vi.mocked(communitiesApi.get).mockResolvedValueOnce(MOCK_DETAIL)

    renderDetail()
    await waitFor(() => screen.getByText('2 personnes'))
    await userEvent.click(screen.getByRole('button', { name: /membres/i }))
    await waitFor(() => {
      expect(screen.getByText('Fatou Diallo')).toBeInTheDocument()
      expect(screen.getByText('Moussa Diallo')).toBeInTheDocument()
    })
  })

  it('affiche le code d\'invitation pour un admin', async () => {
    const { communitiesApi } = await import('@/api/communities')
    vi.mocked(communitiesApi.get).mockResolvedValueOnce(MOCK_DETAIL)

    renderDetail()
    await waitFor(() => {
      expect(screen.getByText('ABCD EFGH')).toBeInTheDocument()
    })
  })

  it('affiche une page 404 si la communauté n\'existe pas', async () => {
    const { communitiesApi } = await import('@/api/communities')
    vi.mocked(communitiesApi.get).mockRejectedValueOnce({
      response: { status: 404, data: { detail: 'Not found' } },
    })

    renderDetail('inexistant')
    await waitFor(() => {
      expect(screen.getByText(/introuvable/i)).toBeInTheDocument()
    })
  })

  it('le bouton Quitter la communauté est dans le sheet membres, pas sur la page', async () => {
    const { communitiesApi } = await import('@/api/communities')
    vi.mocked(communitiesApi.get).mockResolvedValueOnce(MOCK_DETAIL)

    renderDetail()
    await waitFor(() => screen.getByText('2 personnes'))

    // Not on page body
    expect(screen.queryByRole('button', { name: /quitter la communauté/i })).not.toBeInTheDocument()

    // Open members sheet → button appears
    await userEvent.click(screen.getByRole('button', { name: /membres/i }))
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /quitter la communauté/i })).toBeInTheDocument()
    })
  })
})
