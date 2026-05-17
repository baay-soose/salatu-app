import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { vi, describe, it, expect, beforeEach } from 'vitest'
import { toast } from 'sonner'
import CheckEmailPage from '@/pages/CheckEmailPage'

vi.mock('sonner', () => ({
  toast: { error: vi.fn(), success: vi.fn() },
  Toaster: () => null,
}))

vi.mock('@/api/auth', () => ({
  authApi: {
    resendVerification: vi.fn().mockResolvedValue({ message: 'ok' }),
    me: vi.fn().mockRejectedValue(new Error('Not authenticated')),
  },
}))

vi.mock('@/api/client', () => ({
  apiClient: {},
  saveTokens: vi.fn(),
  clearTokens: vi.fn(),
}))

function renderCheckEmail(email?: string) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter
        initialEntries={[{ pathname: '/check-email', state: email ? { email } : undefined }]}
      >
        <Routes>
          <Route path="/check-email" element={<CheckEmailPage />} />
          <Route path="/login" element={<div>Login</div>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('CheckEmailPage', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.clearAllMocks()
  })

  it('affiche le message de vérification', () => {
    renderCheckEmail('test@test.com')
    expect(screen.getByText(/vérifiez votre email/i)).toBeInTheDocument()
  })

  it('affiche l\'email de destination', () => {
    renderCheckEmail('test@test.com')
    expect(screen.getByText(/test@test\.com/)).toBeInTheDocument()
  })

  it('affiche le bouton "Renvoyer le lien" si email présent', () => {
    renderCheckEmail('test@test.com')
    expect(screen.getByRole('button', { name: /renvoyer le lien/i })).toBeInTheDocument()
  })

  it('n\'affiche pas le bouton "Renvoyer le lien" si pas d\'email', () => {
    renderCheckEmail()
    expect(screen.queryByRole('button', { name: /renvoyer le lien/i })).not.toBeInTheDocument()
  })

  it('clique sur "Renvoyer le lien" appelle resendVerification', async () => {
    const { authApi } = await import('@/api/auth')
    renderCheckEmail('test@test.com')

    await userEvent.click(screen.getByRole('button', { name: /renvoyer le lien/i }))

    await waitFor(() => {
      expect(authApi.resendVerification).toHaveBeenCalledWith('test@test.com')
    })
  })

  it('affiche un toast de succès après renvoi', async () => {
    renderCheckEmail('test@test.com')
    await userEvent.click(screen.getByRole('button', { name: /renvoyer le lien/i }))

    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith('Email de vérification renvoyé !')
    })
  })

  it('affiche un lien vers la page de connexion', () => {
    renderCheckEmail('test@test.com')
    expect(screen.getByRole('link', { name: /retour à la connexion/i })).toBeInTheDocument()
  })
})
