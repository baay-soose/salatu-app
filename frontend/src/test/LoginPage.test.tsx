import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { vi, describe, it, expect, beforeEach } from 'vitest'
import { toast } from 'sonner'
import LoginPage from '@/pages/LoginPage'

vi.mock('sonner', () => ({
  toast: { error: vi.fn(), success: vi.fn() },
  Toaster: () => null,
}))

vi.mock('@/api/auth', () => ({
  authApi: {
    login: vi.fn(),
    me: vi.fn().mockRejectedValue(new Error('Not authenticated')),
    resendVerification: vi.fn().mockResolvedValue({ message: 'ok' }),
  },
}))

vi.mock('@/api/client', () => ({
  apiClient: {},
  saveTokens: vi.fn(),
  clearTokens: vi.fn(),
}))

function renderLogin() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={['/login']}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/" element={<div>Dashboard</div>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

async function submitLogin(email = 'test@test.com', password = 'wrongpass') {
  await userEvent.type(screen.getByLabelText(/email/i), email)
  await userEvent.type(screen.getByLabelText(/mot de passe/i), password)
  await userEvent.click(screen.getByRole('button', { name: /se connecter/i }))
}

describe('LoginPage', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.clearAllMocks()
  })

  it('affiche les champs email et mot de passe', () => {
    renderLogin()
    expect(screen.getByLabelText(/email/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/mot de passe/i)).toBeInTheDocument()
  })

  it('affiche les erreurs de validation si le formulaire est soumis vide', async () => {
    renderLogin()
    await userEvent.click(screen.getByRole('button', { name: /se connecter/i }))
    await waitFor(() => {
      expect(screen.getByText(/email invalide/i)).toBeInTheDocument()
    })
  })

  it('affiche le message du backend si credentials incorrects', async () => {
    const { authApi } = await import('@/api/auth')
    vi.mocked(authApi.login).mockRejectedValueOnce({
      response: { status: 401, data: { detail: 'Email ou mot de passe incorrect' } },
    })

    renderLogin()
    await submitLogin()

    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith('Email ou mot de passe incorrect')
    })
  })

  it("affiche 'impossible de contacter le serveur' sur erreur réseau", async () => {
    const { authApi } = await import('@/api/auth')
    vi.mocked(authApi.login).mockRejectedValueOnce({
      request: new XMLHttpRequest(),
      response: undefined,
      message: 'Network Error',
    })

    renderLogin()
    await submitLogin()

    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith(
        'Impossible de contacter le serveur, vérifiez votre connexion',
      )
    })
  })

  it('redirige vers / après connexion réussie', async () => {
    const { authApi } = await import('@/api/auth')
    vi.mocked(authApi.login).mockResolvedValueOnce({
      access_token: 'tok',
      refresh_token: 'ref',
      token_type: 'bearer',
    })
    vi.mocked(authApi.me).mockResolvedValueOnce({
      id: '1',
      email: 'test@test.com',
      full_name: 'Test User',
      email_verified: true,
      created_at: new Date().toISOString(),
    })

    renderLogin()
    await submitLogin('test@test.com', 'password123')

    await waitFor(() => {
      expect(screen.getByText('Dashboard')).toBeInTheDocument()
    })
  })

  it('affiche la bannière amber si email non vérifié (403 EMAIL_NOT_VERIFIED)', async () => {
    const { authApi } = await import('@/api/auth')
    vi.mocked(authApi.login).mockRejectedValueOnce({
      response: {
        status: 403,
        data: {
          detail: {
            code: 'EMAIL_NOT_VERIFIED',
            message: 'Vérifiez votre email',
            email: 'unverified@test.com',
          },
        },
      },
    })

    renderLogin()
    await submitLogin('unverified@test.com', 'Password1')

    await waitFor(() => {
      expect(screen.getByText(/email non vérifié/i)).toBeInTheDocument()
      expect(screen.getByText(/unverified@test\.com/)).toBeInTheDocument()
    })
    expect(toast.error).not.toHaveBeenCalled()
  })

  it('le bouton "Renvoyer le lien" appelle resendVerification', async () => {
    const { authApi } = await import('@/api/auth')
    vi.mocked(authApi.login).mockRejectedValueOnce({
      response: {
        status: 403,
        data: {
          detail: {
            code: 'EMAIL_NOT_VERIFIED',
            message: 'Vérifiez votre email',
            email: 'unverified@test.com',
          },
        },
      },
    })

    renderLogin()
    await submitLogin('unverified@test.com', 'Password1')

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /renvoyer le lien/i })).toBeInTheDocument()
    })

    await userEvent.click(screen.getByRole('button', { name: /renvoyer le lien/i }))

    await waitFor(() => {
      expect(authApi.resendVerification).toHaveBeenCalledWith('unverified@test.com')
    })
  })
})
