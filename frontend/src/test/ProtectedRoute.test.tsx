import { render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { vi, describe, it, expect, beforeEach } from 'vitest'
import { ProtectedRoute } from '@/components/layout/ProtectedRoute'

vi.mock('@/api/auth', () => ({
  authApi: {
    me: vi.fn(),
  },
}))

vi.mock('@/api/client', () => ({
  apiClient: {},
  saveTokens: vi.fn(),
  clearTokens: vi.fn(),
}))

function renderWithRoute(authenticated: boolean) {
  if (authenticated) {
    localStorage.setItem('access_token', 'fake-token')
  } else {
    localStorage.removeItem('access_token')
  }

  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route path="/login" element={<div>Page de connexion</div>} />
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <div>Contenu protégé</div>
              </ProtectedRoute>
            }
          />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('ProtectedRoute', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.clearAllMocks()
  })

  it('redirige vers /login si pas de token', async () => {
    renderWithRoute(false)
    await waitFor(() => {
      expect(screen.getByText('Page de connexion')).toBeInTheDocument()
    })
  })

  it("affiche le contenu si un token est présent (en attente de l'API)", async () => {
    const { authApi } = await import('@/api/auth')
    vi.mocked(authApi.me).mockResolvedValueOnce({
      id: '1',
      email: 'a@b.com',
      nom_complet: 'Alice',
      created_at: new Date().toISOString(),
    })

    renderWithRoute(true)
    await waitFor(() => {
      expect(screen.getByText('Contenu protégé')).toBeInTheDocument()
    })
  })
})
