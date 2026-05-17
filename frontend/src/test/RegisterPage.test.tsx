import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { vi, describe, it, expect, beforeEach } from 'vitest'
import RegisterPage from '@/pages/RegisterPage'

vi.mock('sonner', () => ({
  toast: { error: vi.fn(), success: vi.fn() },
  Toaster: () => null,
}))

vi.mock('@/api/auth', () => ({
  authApi: {
    login: vi.fn(),
    register: vi.fn(),
    me: vi.fn().mockRejectedValue(new Error('Not authenticated')),
  },
}))

vi.mock('@/api/client', () => ({
  apiClient: {},
  saveTokens: vi.fn(),
  clearTokens: vi.fn(),
}))

function renderRegister() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={['/register']}>
        <Routes>
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/check-email" element={<div>CheckEmail</div>} />
          <Route path="/" element={<div>Dashboard</div>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

async function fillAndSubmit(password: string, confirm?: string) {
  await userEvent.type(screen.getByLabelText(/nom complet/i), 'Fatou Diallo')
  await userEvent.type(screen.getByLabelText(/email/i), 'fatou@test.com')
  await userEvent.type(screen.getByLabelText(/^mot de passe/i), password)
  await userEvent.type(screen.getByLabelText(/confirmer/i), confirm ?? password)
  await userEvent.click(screen.getByRole('button', { name: /s'inscrire/i }))
}

describe('RegisterPage — validation formulaire', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.clearAllMocks()
  })

  it('affiche une erreur si le mot de passe est trop court', async () => {
    renderRegister()
    await fillAndSubmit('abc1')
    await waitFor(() => {
      expect(screen.getByText(/au moins 8 caractères/i)).toBeInTheDocument()
    })
  })

  it('affiche une erreur si le mot de passe ne contient pas de lettre', async () => {
    renderRegister()
    await fillAndSubmit('12345678')
    await waitFor(() => {
      expect(screen.getByText(/au moins une lettre/i)).toBeInTheDocument()
    })
  })

  it('affiche une erreur si le mot de passe ne contient pas de chiffre', async () => {
    renderRegister()
    await fillAndSubmit('motdepasse')
    await waitFor(() => {
      expect(screen.getByText(/au moins un chiffre/i)).toBeInTheDocument()
    })
  })

  it("affiche une erreur si les mots de passe ne correspondent pas", async () => {
    renderRegister()
    await fillAndSubmit('motdepasse1', 'motdepasse2')
    await waitFor(() => {
      expect(screen.getByText(/ne correspondent pas/i)).toBeInTheDocument()
    })
  })

  it('redirige vers /check-email après inscription réussie', async () => {
    const { authApi } = await import('@/api/auth')
    vi.mocked(authApi.register).mockResolvedValueOnce({
      id: '1',
      email: 'fatou@test.com',
      full_name: 'Fatou Diallo',
      email_verified: false,
      created_at: new Date().toISOString(),
    })

    renderRegister()
    await fillAndSubmit('motdepasse1')

    await waitFor(() => {
      expect(screen.getByText('CheckEmail')).toBeInTheDocument()
    })
  })
})
