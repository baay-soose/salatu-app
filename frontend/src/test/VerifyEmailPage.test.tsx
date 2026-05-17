import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { vi, describe, it, expect, beforeEach } from 'vitest'
import VerifyEmailPage from '@/pages/VerifyEmailPage'

vi.mock('sonner', () => ({
  toast: { error: vi.fn(), success: vi.fn() },
  Toaster: () => null,
}))

vi.mock('@/api/auth', () => ({
  authApi: {
    verifyEmail: vi.fn(),
    me: vi.fn().mockRejectedValue(new Error('Not authenticated')),
  },
}))

vi.mock('@/api/client', () => ({
  apiClient: {},
  saveTokens: vi.fn(),
  clearTokens: vi.fn(),
}))

function renderVerify(token?: string) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const path = token ? `/verify-email?token=${token}` : '/verify-email'
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/verify-email" element={<VerifyEmailPage />} />
          <Route path="/" element={<div>Dashboard</div>} />
          <Route path="/login" element={<div>Login</div>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('VerifyEmailPage', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.clearAllMocks()
  })

  it('affiche l\'état de chargement puis succès', async () => {
    const { authApi } = await import('@/api/auth')
    vi.mocked(authApi.verifyEmail).mockResolvedValueOnce({
      access_token: 'tok',
      refresh_token: 'ref',
      token_type: 'bearer',
    })

    renderVerify('valid-token')

    expect(screen.getByText(/vérification en cours/i)).toBeInTheDocument()

    await waitFor(() => {
      expect(screen.getByText(/email vérifié/i)).toBeInTheDocument()
    })
  })

  it('affiche une erreur si le token est invalide', async () => {
    const { authApi } = await import('@/api/auth')
    vi.mocked(authApi.verifyEmail).mockRejectedValueOnce({
      response: { status: 400, data: { detail: 'Lien invalide' } },
    })

    renderVerify('bad-token')

    await waitFor(() => {
      expect(screen.getByText(/invalide ou expiré/i)).toBeInTheDocument()
    })
  })

  it('affiche une erreur si aucun token dans l\'URL', async () => {
    renderVerify()

    await waitFor(() => {
      expect(screen.getByText(/invalide ou expiré/i)).toBeInTheDocument()
    })
  })

  it('appelle saveTokens après vérification réussie', async () => {
    const { authApi } = await import('@/api/auth')
    const { saveTokens } = await import('@/api/client')
    vi.mocked(authApi.verifyEmail).mockResolvedValueOnce({
      access_token: 'tok',
      refresh_token: 'ref',
      token_type: 'bearer',
    })

    renderVerify('valid-token')

    await waitFor(() => {
      expect(saveTokens).toHaveBeenCalledWith({
        access_token: 'tok',
        refresh_token: 'ref',
        token_type: 'bearer',
      })
    })
  })

  it('affiche le bouton "Accéder à mon compte" après succès', async () => {
    const { authApi } = await import('@/api/auth')
    vi.mocked(authApi.verifyEmail).mockResolvedValueOnce({
      access_token: 'tok',
      refresh_token: 'ref',
      token_type: 'bearer',
    })

    renderVerify('valid-token')

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /accéder à mon compte/i })).toBeInTheDocument()
    })
  })

  it('affiche un lien vers /login en cas d\'erreur', async () => {
    const { authApi } = await import('@/api/auth')
    vi.mocked(authApi.verifyEmail).mockRejectedValueOnce(new Error('invalid'))

    renderVerify('bad-token')

    await waitFor(() => {
      expect(screen.getByRole('link', { name: /se connecter/i })).toBeInTheDocument()
    })
  })
})
