import { render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { vi, describe, it, expect, beforeEach } from 'vitest'
import DashboardPage from '@/pages/DashboardPage'
import type { Community } from '@/api/types'

vi.mock('sonner', () => ({ toast: { error: vi.fn(), success: vi.fn() }, Toaster: () => null }))

vi.mock('@/api/auth', () => ({
  authApi: {
    me: vi.fn().mockResolvedValue({
      id: 'u1', email: 'a@b.com', nom_complet: 'Fatou Diallo', created_at: new Date().toISOString(),
    }),
  },
}))

vi.mock('@/api/client', () => ({
  apiClient: {}, saveTokens: vi.fn(), clearTokens: vi.fn(),
}))

vi.mock('@/api/communities', () => ({
  communitiesApi: { list: vi.fn(), create: vi.fn(), join: vi.fn() },
  extractErrorMessage: vi.fn((_, f) => f),
}))

const MOCK_COMM: Community = {
  id: 'comm-1', nom: 'Famille Diallo', description: 'Une famille unie',
  admin_id: 'u1', code_invitation: 'ABCDEFGH', created_at: new Date().toISOString(),
  current_user_role: 'admin', member_count: 3,
}

function renderDashboard() {
  localStorage.setItem('access_token', 'tok')
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route path="/" element={<DashboardPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('DashboardPage', () => {
  beforeEach(() => {
    localStorage.setItem('access_token', 'tok')
    vi.clearAllMocks()
  })

  it('affiche les communautés mockées', async () => {
    const { communitiesApi } = await import('@/api/communities')
    vi.mocked(communitiesApi.list).mockResolvedValueOnce([MOCK_COMM])

    renderDashboard()
    await waitFor(() => {
      expect(screen.getByText('Famille Diallo')).toBeInTheDocument()
    })
  })

  it('affiche l\'état vide si aucune communauté', async () => {
    const { communitiesApi } = await import('@/api/communities')
    vi.mocked(communitiesApi.list).mockResolvedValueOnce([])

    renderDashboard()
    await waitFor(() => {
      expect(screen.getByText(/aucune communauté/i)).toBeInTheDocument()
    })
  })
})
